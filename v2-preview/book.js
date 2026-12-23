/* RealPrint — interactive portfolio booklet. No dependencies or network calls. */
(() => {
  "use strict";
  const labels = ["Обложка", "Печать и подарки", "Текстиль и форматы", "Печать и обработка", "Фотодекор и тиражи"];
  const $ = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value != null) node.textContent = String(value);
    return node;
  };
  const currency=new Intl.NumberFormat("ru-RU",{maximumFractionDigits:2});
  function priceFor(item, config) {
    if(typeof item.price==="number"&&Number.isFinite(item.price)&&item.price>=0)return "от "+currency.format(item.price)+" ₽"+(item.unit?"/"+item.unit:"");
    const key="book_price_"+String(item.id||"").replaceAll("-","_");return String(config?.texts?.[key]||"Цена по запросу");
  }
  function sourceServices() {
    const config = window.RealPrintData;
    if (Array.isArray(config?.services)) {
      return config.services.filter(item => item && item.available !== false).map(item => ({
        title: String(item.title || item.name || "").trim(),
        image: String(item.image || item.cover || "").trim(),
        id: item.id,
        priceLabel: priceFor(item,config)
      })).filter(item => item.title);
    }
    return Array.from(document.querySelectorAll(".service-feature")).map(card => ({
      title: (card.querySelector("h3")?.textContent || "").trim(),
      image: card.querySelector("img")?.getAttribute("src") || "",
      id: card.dataset.serviceId,
      priceLabel:"Цена по запросу"
    })).filter(item => item.title);
  }
  function safeImage(src) {
    if (!src) return null;
    try {
      const url = new URL(src, document.baseURI);
      return ["https:", "http:", "file:"].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  }
  function mount() {
    const host = document.querySelector(".hero .collage");
    if (!host || host.dataset.bookMounted) return;
    let services = sourceServices();
    host.dataset.bookMounted = "true";
    host.classList.add("rp-book-host");
    host.setAttribute("role", "region");
    host.setAttribute("aria-label", "Перелистываемый альбом услуг Реал Принт");
    host.replaceChildren();
    const header = $("div", "rp-book-header");
    header.append($("span", "", "РЕАЛ•ПРИНТ / КАТАЛОГ"), $("span", "rp-book-header-tag", "3D АЛЬБОМ"));
    const viewport = $("div", "rp-book-viewport");
    viewport.tabIndex = 0;
    viewport.setAttribute("aria-label", "Альбом: стрелки влево и вправо перелистывают страницы");
    const book = $("div", "rp-book-body");
    viewport.append(book);
    const controls = $("div", "rp-book-controls");
    const prev = $("button", "rp-book-arrow", "←");
    const next = $("button", "rp-book-arrow", "→");
    prev.type = next.type = "button";
    prev.setAttribute("aria-label", "Предыдущий разворот");
    next.setAttribute("aria-label", "Следующий разворот");
    const status = $("div", "rp-book-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const number = $("span", "rp-book-counter");
    const name = $("strong", "rp-book-name");
    status.append(number, name);
    controls.append(prev, status, next);
    const tabs = $("div", "rp-book-indicators");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Выбрать разворот");
    const caption = $("p", "rp-book-caption", "Листайте альбом · иллюстративные примеры печати");
    const pricingNote=$("p","rp-book-pricing-note");
    function updatePriceNote(){pricingNote.replaceChildren(document.createTextNode(window.RealPrintData?.texts?.book_price_note||"Цены ориентировочные, окончательную стоимость уточняет типография."),document.createTextNode(" "));const source=$("a","","Источник ориентиров");source.href="https://quryr.github.io/realprint43/";source.target="_blank";source.rel="noopener noreferrer";pricingNote.append(source)}
    updatePriceNote();host.append(header, viewport, controls, tabs, caption,pricingNote);
    const menu=document.querySelector(".rp-hero-service-menu");
    const menuDetails=document.querySelector(".rp-hero-catalog");
    if(menuDetails&&window.matchMedia("(max-width:760px)").matches)menuDetails.open=false;
    function buildMenu(){if(!menu)return;menu.replaceChildren();for(const [i,s] of services.entries()){const link=$("a","",s.title);link.href="#service-"+s.id;link.dataset.bookService=s.id;link.setAttribute("aria-label",s.title+", открыть разворот альбома");link.addEventListener("click",event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();go(1+Math.floor(i/4));if(window.matchMedia("(max-width:999px)").matches){menuDetails.open=false;document.querySelector(".mobile-menu-toggle[aria-expanded=true]")?.click();host.scrollIntoView({block:"start",behavior:"smooth"})}else if(host.getBoundingClientRect().top<0||host.getBoundingClientRect().top>window.innerHeight){host.closest(".hero").scrollIntoView({block:"start",behavior:"smooth"})}});menu.append(link)}}
    let at = 0;
    let busy = false;
    let completed = null;
    let timer = 0;
    let touchStart = null;

    const count = () => 1 + Math.ceil(services.length / 4);
    const label = n => labels[n] || ("Подборка " + n);
    function page(side, n) {
      const pane = $("div", "rp-book-page rp-book-page-" + side);
      if (n === 0 && side === "left") {
        pane.classList.add("rp-book-cover");
        const top = $("span", "rp-book-cover-kicker", "ИДЕИ · МАКЕТЫ · ТИРАЖ");
        const title = $("strong", "rp-book-cover-title");
        title.append(document.createTextNode("СДЕЛАНО"), document.createElement("br"), document.createTextNode("В ПЕЧАТИ"));
        pane.append(top, title, $("b", "rp-book-cover-imprint", "РЕАЛ ПРИНТ / КИРОВ"));
      } else if (n === 0) {
        pane.classList.add("rp-book-index");
        pane.append($("span", "rp-book-page-kicker", "ОТ ВИЗИТКИ ДО БАННЕРА"));
        const grid = $("div", "rp-book-index-grid");
        services.slice(0, 4).forEach(item => {
          const image = safeImage(item.image);
          const tile = $("div", "rp-book-index-tile");
          if (image) { const img = $("img"); img.src = image; img.alt = ""; img.decoding = "async"; tile.append(img); }
          else tile.append($("span", "", item.title.slice(0,1)));
          const tag=$("span","rp-book-index-price",String(item.priceLabel||"Цена по запросу").split(" · ")[0]);tile.append(tag);
          grid.append(tile);
        });
        if (!services.length) grid.append($("p", "rp-book-empty", "Уточните доступность услуг у типографии."));
        pane.append(grid, $("strong", "rp-book-index-title", "Образцы печати"));
      } else {
        const offset = (n - 1) * 4 + (side === "right" ? 2 : 0);
        pane.append($("span", "rp-book-page-kicker", label(n).toUpperCase()));
        const items = $("div", "rp-book-items");
        const subset = services.slice(offset, offset + 2);
        subset.forEach(item => {
          const figure = $("figure", "rp-book-item");
          const src = safeImage(item.image);
          if (src) {
            const img = $("img");
            img.src = src;
            img.alt = "";
            img.decoding = "async";
            figure.append(img);
          } else {
            const placeholder = $("div", "rp-book-placeholder", item.title.slice(0, 1));
            placeholder.setAttribute("aria-hidden", "true");
            figure.append(placeholder);
          }
          const details=$("figcaption","rp-book-product-info");details.append($("span","rp-book-product-name",item.title),$("strong","rp-book-product-price",item.priceLabel||"Цена по запросу"));figure.append(details);
          items.append(figure);
        });
        if (!subset.length) {
          const link = $("a", "rp-book-all", "Смотреть все услуги →");
          link.href = "#services";
          items.append(link);
        }
        pane.append(items, $("span", "rp-book-page-number", String(offset + 1).padStart(2, "0")));
      }
      return pane;
    }
    function render(n, left = n, right = n) {
      book.replaceChildren(page("left", left), page("right", right));
    }
    function updateControls() {
      prev.disabled = at === 0;
      next.disabled = at >= count() - 1;
      number.textContent = String(at + 1).padStart(2, "0") + " / " + String(count()).padStart(2, "0");
      name.textContent = label(at);
      if(menu){const target=at>0?services.slice((at-1)*4,(at-1)*4+4).map(s=>s.id):[];for(const link of menu.querySelectorAll("a[data-book-service]"))link.classList.toggle("is-on-spread",target.includes(link.dataset.bookService))}
      Array.from(tabs.children).forEach((btn, n) => {
        btn.setAttribute("aria-pressed", String(n === at));
        btn.classList.toggle("is-active", n === at);
      });
    }
    function makeIndicators() {
      tabs.replaceChildren(...Array.from({ length: count() }, (_, n) => {
        const dot = $("button", "rp-book-indicator", String(n + 1));
        dot.type = "button";
        dot.setAttribute("aria-label", "Разворот " + (n + 1) + ": " + label(n));
        dot.title = label(n);
        dot.onclick = () => go(n);
        return dot;
      }));
    }
    function finish() {
      clearTimeout(timer);
      timer = 0;
      completed = null;
      busy = false;
      render(at);
      book.removeAttribute("aria-busy");
      updateControls();
    }
    function go(requested) {
      let target = Math.max(0, Math.min(count() - 1, requested));
      if (target === at) return;
      if (busy) finish();
      const old = at;
      at = target;
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce || Math.abs(target - old) > 1) { finish(); return; }
      busy = true;
      book.setAttribute("aria-busy", "true");
      const forward = target > old;
      if (forward) render(target, old, target);
      else render(target, target, old);
      const leaf = $("div", "rp-book-leaf " + (forward ? "rp-book-leaf-next" : "rp-book-leaf-prev"));
      leaf.setAttribute("aria-hidden", "true");
      leaf.setAttribute("inert", "");
      const front = $("div", "rp-book-face rp-book-face-front");
      const back = $("div", "rp-book-face rp-book-face-back");
      front.append(page(forward ? "right" : "left", old));
      back.append(page(forward ? "left" : "right", target));
      leaf.append(front, back);
      book.append(leaf);
      completed = () => { if (book.contains(leaf)) finish(); };
      leaf.addEventListener("animationend", completed, { once: true });
      timer = window.setTimeout(completed, 800);
      updateControls();
    }
    function refresh() {
      const fresh = sourceServices();
      services = fresh;updatePriceNote();buildMenu();
      at = Math.min(at, count() - 1);
      makeIndicators();
      finish();
    }
    prev.onclick = () => go(at - 1);
    next.onclick = () => go(at + 1);
    host.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      go(event.key === "ArrowLeft" ? at - 1 : event.key === "ArrowRight" ? at + 1 : event.key === "Home" ? 0 : count() - 1);
    });
    viewport.addEventListener("touchstart", event => { const t = event.changedTouches[0]; touchStart = t ? [t.clientX, t.clientY] : null; }, { passive: true });
    viewport.addEventListener("touchend", event => {
      const t = event.changedTouches[0];
      if (!touchStart || !t) return;
      const dx = t.clientX - touchStart[0], dy = t.clientY - touchStart[1];
      if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1));
      touchStart = null;
    }, { passive: true });
    viewport.addEventListener("touchcancel", () => { touchStart = null; });
    window.addEventListener("realprint:data", refresh);
    window.addEventListener("realprint:data-ready", refresh);
    window.RealPrintBook = { refresh };
    buildMenu();makeIndicators();
    finish();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
