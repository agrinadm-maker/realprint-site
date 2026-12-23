/* RealPrint: shared-price calculator and explicit VK handoff. No order is sent from this demo. */
(() => {
  "use strict";
  const servicesSection = document.getElementById("services");
  if (!servicesSection || document.getElementById("calculator")) return;
  const VK_CHAT = "https://vk.ru/im/convo/-172979282";
  const fmt = new Intl.NumberFormat("ru-RU", {maximumFractionDigits:2});
  const money = n => fmt.format(n) + " ₽";
  const isRate = n => typeof n === "number" && Number.isFinite(n) && n >= 0;
  const normalize = value => String(value ?? "").trim().toLowerCase().replace(/ё/g,"е");
  const areaUnit = unit => /м\s*(?:²|2|кв)|m\s*(?:²|2)|кв\.?\s*м|square.?m/i.test(unit || "");
  const jobUnit = unit => /^(?:за\s*)?(?:заказ|работу|макет|тираж|job|order|flat|fixed|once)$/i.test(String(unit||"").trim());
  const pieceUnit = unit => /^(?:за\s*)?(?:шт\.?|штука|штуку|экз\.?|piece|item|лист|лист\.?|листов|экземпляр)$/i.test(String(unit||"").trim());
  function rateUnit(unit) {
    if (areaUnit(unit)) return "м²";
    if (jobUnit(unit)) return "за заказ";
    if (pieceUnit(unit)) return /лист/i.test(unit) ? "лист" : "шт.";
    return String(unit || "шт.");
  }
  function rateLabel(price, unit) {
    if (!isRate(price)) return "по запросу";
    return money(price) + (jobUnit(unit) ? " за заказ" : " / " + rateUnit(unit));
  }
  function calculate(service, quantity, width, height, chosenOptions) {
    const isArea = areaUnit(service.unit);
    const isJob = jobUnit(service.unit);
    const valid = Number.isSafeInteger(quantity) && quantity > 0 && quantity <= 1000000 &&
      (!isArea || (Number.isFinite(width) && width > 0 && width <= 100000 &&
        Number.isFinite(height) && height > 0 && height <= 100000));
    if (!valid) return {valid:false};
    const area = isArea ? width * height / 10000 * quantity : null;
    const baseUnits = isArea ? area : (isJob ? 1 : quantity);
    // Unknown rates are not treated as zero. Extra options must have an explicit rate/unit.
    let known = isRate(service.price) ? service.price * baseUnits : 0;
    let complete = isRate(service.price);
    let knownLines = [];
    if (complete) knownLines.push("Основная стоимость: " + fmt.format(baseUnits) + " " + (isJob ? "заказ" : rateUnit(service.unit)) + " × " + money(service.price) + " = " + money(known));
    else knownLines.push("Основная стоимость — по запросу");
    chosenOptions.forEach(option => {
      const unit = String(option.unit || "").trim();
      let units = null;
      if (jobUnit(unit)) units = 1;
      else if (areaUnit(unit) && isArea) units = area;
      else if (pieceUnit(unit)) units = quantity;
      else if (unit && normalize(unit) === normalize(service.unit)) units = baseUnits;
      if (!isRate(option.price) || units === null) {
        complete = false;
        knownLines.push(String(option.name) + " — по запросу");
      } else {
        const amount = units * option.price;
        known += amount;
        knownLines.push(String(option.name) + ": " + money(amount));
      }
    });
    if (!Number.isFinite(known)) return {valid:false};
    return {valid:true, total:Math.round((known + Number.EPSILON)*100)/100, complete, area, knownLines};
  }
  const section = document.createElement("section");
  section.id = "calculator"; section.className = "section wrap rp-calc";
  section.setAttribute("aria-labelledby","rp-calc-title");
  section.innerHTML = '<div class="sectionhead rp-calc-head"><div><div class="eyebrow">Параметры заказа</div><h2 id="rp-calc-title" tabindex="-1">Рассчитайте стоимость</h2></div><p>Выберите услугу, укажите тираж и параметры. Соберите заказ для сообщения типографии ВКонтакте.</p></div>' +
    '<div class="rp-calc-layout"><form class="rp-calc-form" id="rp-calc-form" novalidate>' +
    '<fieldset><legend><span>01</span> Что печатаем</legend><label for="rp-calc-service">Услуга</label><select required id="rp-calc-service" name="service"></select><p class="rp-calc-muted" id="rp-calc-service-hint"></p></fieldset>' +
    '<fieldset><legend><span>02</span> Тираж и размеры</legend><div class="rp-calc-field"><label for="rp-calc-quantity" id="rp-calc-quantity-label">Количество, шт.</label><input id="rp-calc-quantity" name="quantity" type="number" min="1" max="1000000" step="1" inputmode="numeric" value="1" required></div>' +
    '<div id="rp-calc-qty-presets" class="rp-calc-presets" aria-label="Быстрый выбор количества"></div>' +
    '<div class="rp-calc-grid" id="rp-calc-area" hidden><label class="rp-calc-field">Ширина, см<input type="number" min="0.01" max="100000" step="any" inputmode="decimal" value="100" id="rp-calc-width"></label><label class="rp-calc-field">Высота, см<input type="number" min="0.01" max="100000" step="any" inputmode="decimal" value="100" id="rp-calc-height"></label></div>' +
    '<div class="rp-calc-grid"><label class="rp-calc-field">Формат<input id="rp-calc-format" type="text" maxlength="120" placeholder="Например, А4"></label><label class="rp-calc-field">Материал<input id="rp-calc-material" type="text" maxlength="120" placeholder="Например, плотная бумага"></label></div></fieldset>' +
    '<fieldset><legend><span>03</span> Дополнительные параметры</legend><div id="rp-calc-options"></div><label class="rp-calc-field">Отделка и пожелания<textarea id="rp-calc-comments" rows="3" maxlength="900" placeholder="Ламинация, цветность, наличие макета, желаемый срок"></textarea></label><p class="rp-calc-muted">Не вводите телефон, адрес, ФИО и документы. Только технические параметры печати.</p></fieldset>' +
    '</form><aside class="rp-calc-order" aria-labelledby="rp-calc-order-title"><span class="rp-calc-tag">ПРЕДВАРИТЕЛЬНЫЙ РАСЧЁТ</span><h3 id="rp-calc-order-title">Ваш заказ</h3>' +
    '<div class="rp-calc-total" id="rp-calc-total" role="status" aria-live="polite">По запросу</div><div id="rp-calc-breakdown"></div><p class="rp-calc-muted" id="rp-calc-note">Точную стоимость и сроки подтвердит типография.</p>' +
    '<label class="rp-calc-field">Сообщение для ВКонтакте<textarea id="rp-calc-order-text" rows="6" readonly></textarea></label>' +
    '<div class="rp-calc-actions"><button type="button" class="btn primary" id="rp-calc-copy">Скопировать заказ</button><a class="btn" id="rp-calc-vk" target="_blank" rel="noopener noreferrer" href="' + VK_CHAT + '">Открыть ВК ↗</a></div>' +
    '<p class="rp-calc-muted" id="rp-calc-manual-hint">Скопируйте сообщение, откройте диалог сообщества, вставьте его и отправьте самостоятельно. Данные не отправляются с сайта автоматически.</p>' +
    '<details id="rp-calc-demo" class="rp-calc-demo"><summary>Попробовать расчёт на условном тарифе</summary><p class="rp-calc-muted">Это не цена типографии. Условная сумма нужна только для проверки калькулятора и не включается в заказ.</p><label class="rp-calc-field">Условный тариф, ₽ за единицу<input type="number" min="0" max="1000000" step="any" inputmode="decimal" id="rp-calc-demo-rate" placeholder="Например, 10"></label><p class="rp-calc-demo-result" id="rp-calc-demo-result" role="status"></p></details>' +
    '<div id="rp-calc-real" class="rp-calc-real" hidden><label class="rp-calc-field">Контакт для ответа (телефон или e-mail)<input type="text" autocomplete="off" maxlength="120" id="rp-calc-contact"></label><label class="rp-calc-consent"><input type="checkbox" id="rp-calc-consent"><span>Я даю <a href="consent.html" target="_blank" rel="noopener">согласие на обработку персональных данных</a> для передачи заказа и контакта типографии ВКонтакте.</span></label><p class="rp-calc-muted">Контакт и параметры заказа будут переданы типографии при нажатии кнопки.</p><button class="btn primary" type="button" id="rp-calc-send">Отправить заказ в ВК</button></div>' +
    '<p class="rp-calc-status" id="rp-calc-status" role="status" aria-live="polite"></p>' +
    '<p class="rp-calc-legal"><a href="privacy.html" target="_blank" rel="noopener">Политика обработки данных</a> · <a href="consent.html" target="_blank" rel="noopener">Согласие на обработку данных</a></p></aside></div>';
  servicesSection.after(section);
  const el = id => section.querySelector("#rp-calc-"+id);
  const form = el("form"), serviceSelect = el("service"), qty = el("quantity"), width = el("width"), height = el("height");
  let services = [], service = null, result = null;
  let serverEnabled = false, sending = false, sentFingerprint = null;
  function cards() { return Array.from(document.querySelectorAll("#services .service-feature")); }
  function fallback() {
    return cards().map((card,i) => ({
      id:card.dataset.serviceId || String(i+1),
      title:card.querySelector("h3")?.textContent?.trim() || "Услуга "+(i+1),
      description:card.querySelector(".service-hint")?.textContent?.trim() || "",
      price:null,unit:"шт.",available:true
    }));
  }
  function dataServices(source) {
    const raw = source?.services;
    if (!Array.isArray(raw)) return fallback();
    return raw.filter(s => s && typeof s.title==="string" && s.title.trim())
      .map((s,i) => ({
        ...s,id:String(s.id ?? i+1),title:String(s.title),unit:String(s.unit || "шт."),
        price:isRate(s.price) ? s.price : null,
        options:Array.isArray(s.options) ? s.options.filter(o=>o && typeof o.name==="string" && o.name.trim()) : []
      }));
  }
  function findService(value) {
    const str = String(value ?? "");
    return services.find(s=>s.id===str) || services.find(s=>normalize(s.title)===normalize(str));
  }
  function availableServices() { return services.filter(s=>s.available!==false); }
  function selectService(value, options = {}) {
    const selected = findService(value);
    if (!selected || selected.available===false) return false;
    serviceSelect.value = selected.id;
    setService(true);
    if (options.scroll !== false) {
      section.scrollIntoView({block:"start",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
      serviceSelect.focus({preventScroll:true});
    }
    return true;
  }
  function bindCardButtons() {
    cards().forEach((card,index) => {
      let button=card.querySelector(".rp-calc-card-button");
      if (!button) {
        button=document.createElement("button");
        button.className="rp-calc-card-button";button.type="button";button.textContent="Рассчитать стоимость";
        button.addEventListener("click", () => selectService(button.dataset.calcService));
        const request=card.querySelector(".service-request");
        if(request)request.after(button);else card.append(button);
      }
      const title=card.querySelector("h3")?.textContent?.trim() || "";
      const match = (card.dataset.serviceId && findService(card.dataset.serviceId)) || findService(title) ||
        (services[index] && normalize(services[index].title) === normalize(title) ? services[index] : null);
      button.dataset.calcService = match?.id || "";
      // Hide instead of offering a calculation for unavailable/missing services.
      button.hidden=!match || match.available===false;
    });
  }
  function fillOptions(preserve) {
    const container = el("options");
    const checked = preserve ? new Set(Array.from(container.querySelectorAll("input:checked")).map(i=>i.dataset.name)) : new Set();
    container.replaceChildren();
    (service?.options||[]).forEach((opt,i)=>{
      const label=document.createElement("label");
      label.className="rp-calc-option";
      const box=document.createElement("input");box.type="checkbox";box.value=String(i);box.dataset.name=opt.name;box.checked=checked.has(opt.name);
      const text=document.createElement("span");text.textContent=opt.name;
      const rate=document.createElement("strong");rate.textContent=String(opt.unit||"").trim()?rateLabel(opt.price,opt.unit):"по запросу";
      label.append(box,text,rate); container.append(label);
    });
  }
  function setPresets() {
    const holder=el("qty-presets");holder.replaceChildren();
    if(!service)return;
    const paper = /визит|листов|календар|фотограф|фото\b/i.test(service.title) && !areaUnit(service.unit);
    const values=paper?[10,50,100,500,1000]:[1,5,10,50];
    values.forEach(n=>{
      const btn=document.createElement("button");btn.type="button";btn.textContent=fmt.format(n);
      btn.dataset.qty=String(n);btn.setAttribute("aria-label","Количество "+fmt.format(n));btn.setAttribute("aria-pressed",String(Number(qty.value)===n));
      btn.addEventListener("click",()=>{qty.value=String(n);update();});
      holder.append(btn);
    });
  }
  function setService(clearOptions) {
    const chosen=availableServices().find(s=>s.id===serviceSelect.value) || null;
    const same=service && chosen && service.id===chosen.id;
    service=chosen;
    el("service-hint").textContent=service ? ((service.description||"")+" · Тариф: "+rateLabel(service.price,service.unit)).replace(/^ · /,"") : "Доступные услуги пока не указаны.";
    el("area").hidden=!service || !areaUnit(service.unit);
    el("quantity-label").textContent=service && !areaUnit(service.unit) && !jobUnit(service.unit) ? "Количество, "+rateUnit(service.unit) : "Количество изделий, шт.";
    fillOptions(!clearOptions && same);
    setPresets();
    update();
  }
  function selectedOptions() {
    return Array.from(el("options").querySelectorAll('input[type="checkbox"]:checked'))
      .map(i=>service?.options?.[Number(i.value)]).filter(Boolean);
  }
  function setTextDetails() {
    const picks = selectedOptions();
    const lines=["Здравствуйте! Хочу уточнить заказ в «Реал Принт».","Услуга: "+service.title,"Количество: "+fmt.format(Number(qty.value))+" "+(areaUnit(service.unit)||jobUnit(service.unit)?"шт.":rateUnit(service.unit))];
    if (result.area!==null) lines.push("Размер изделия: "+fmt.format(Number(width.value))+" × "+fmt.format(Number(height.value))+" см","Общая площадь: "+fmt.format(result.area)+" м²");
    const fields=[["Формат","format"],["Материал","material"],["Пожелания","comments"]];
    fields.forEach(([label,id])=>{const val=el(id).value.trim();if(val) lines.push(label+": "+val);});
    if (picks.length) lines.push("Выбранные дополнения: "+picks.map(o=>o.name).join(", "));
    lines.push(result.complete ? "Предварительный расчёт: "+money(result.total) : "Стоимость: прошу уточнить");
    lines.push("Пожалуйста, подтвердите итоговую цену и сроки.");
    el("order-text").value=lines.join("\n");
  }
  function updateDemo() {
    const demo=el("demo"), input=el("demo-rate"), out=el("demo-result");
    demo.hidden=!service || isRate(service.price);
    if(demo.hidden || !input.value.trim()){out.textContent="";return;}
    const value=Number(input.value);
    if(!isRate(value)||value>1000000){out.textContent="Введите допустимый условный тариф.";return;}
    const preview=calculate({...service,price:value},Number(qty.value),Number(width.value),Number(height.value),selectedOptions());
    out.textContent=!preview.valid?"Уточните параметры заказа.":(preview.complete?"Условный пример: "+money(preview.total):"Известная условная часть: "+money(preview.total)+"; доплаты уточняются.");
  }
  function updateSend() {
    const contact=el("contact").value.trim();
    el("send").disabled=!serverEnabled||sending||!result?.valid||!el("consent").checked||contact.length<5||sentFingerprint===fingerprint();
  }
  function fingerprint(){return [el("order-text").value,el("contact").value.trim()].join("\n");}
  function update() {
    const total=el("total"), detail=el("breakdown"), note=el("note"), out=el("order-text"), copy=el("copy");
    el("status").textContent="";detail.replaceChildren();
    for(const preset of el("qty-presets").querySelectorAll("button")) preset.setAttribute("aria-pressed",String(Number(preset.dataset.qty)===Number(qty.value)));
    if (!service) {
      result=null;total.textContent="Нет данных";note.textContent="Выберите доступную услугу.";out.value="";copy.disabled=true;updateDemo();updateSend();return;
    }
    result=calculate(service,Number(qty.value),Number(width.value),Number(height.value),selectedOptions());
    if(!result.valid) {
      total.textContent="Уточните параметры";note.textContent="Введите положительное целое количество и допустимые размеры.";out.value="";copy.disabled=true;updateDemo();updateSend();return;
    }
    total.textContent=result.complete ? money(result.total) : "По запросу";
    if(result.area!==null) {
      const p=document.createElement("p");p.textContent="Площадь тиража: "+fmt.format(result.area)+" м²";detail.append(p);
    }
    result.knownLines.forEach(line=>{const p=document.createElement("p");p.textContent=line;detail.append(p);});
    if(!result.complete && result.total>0) {
      const p=document.createElement("p");p.textContent="Известная часть: "+money(result.total)+" (не итог)";detail.append(p);
    }
    note.textContent=result.complete ? "Ориентир по указанным тарифам. Формат, материал и пожелания могут изменить итоговую цену." : "Не все тарифы указаны. Точную цену и сроки подтвердит типография.";
    setTextDetails();copy.disabled=false;updateDemo();updateSend();
  }
  function refresh(source) {
    const current=source||window.RealPrintData;
    serverEnabled=current?.config?.vkOrdersEnabled===true;
    try{const u=new URL(current?.contacts?.vkMessageUrl||VK_CHAT);if(u.protocol==="https:"&&["vk.ru","vk.com"].includes(u.hostname))el("vk").href=u.href}catch{}
    el("real").hidden=!serverEnabled;
    if(!serverEnabled){el("contact").value="";el("consent").checked=false;}
    el("manual-hint").textContent=serverEnabled?"Можно скопировать заказ, открыть диалог ВК и отправить вручную.":"Скопируйте сообщение, откройте диалог сообщества, вставьте его и отправьте самостоятельно. Данные не отправляются с сайта автоматически.";
    const old = service?.id || serviceSelect.value;
    services=dataServices(source||window.RealPrintData);
    const available=availableServices();
    serviceSelect.replaceChildren();
    if(!available.length){
      const option=document.createElement("option");option.textContent="Нет доступных услуг";option.value="";
      serviceSelect.append(option);serviceSelect.disabled=true;
    } else {
      serviceSelect.disabled=false;
      available.forEach(s=>{
        const option=document.createElement("option");option.value=s.id;option.textContent=s.title+" — "+rateLabel(s.price,s.unit);serviceSelect.append(option);
      });
      if(available.some(s=>s.id===old))serviceSelect.value=old;
    }
    setService(false);
    bindCardButtons();
  }
  serviceSelect.addEventListener("change",()=>setService(true));
  form.addEventListener("input",event=>{if(event.target!==serviceSelect)update();});
  form.addEventListener("submit",event=>event.preventDefault());
  el("copy").addEventListener("click",async()=>{
    if(!result?.valid)return;
    const field=el("order-text");
    try {
      if(!navigator.clipboard?.writeText)throw new Error("clipboard");
      await navigator.clipboard.writeText(field.value);
      el("status").textContent="Заказ скопирован. Откройте ВК, вставьте сообщение и отправьте.";
    } catch {
      field.focus();field.select();
      el("status").textContent="Текст выделен. Скопируйте его сочетанием Ctrl+C или через меню телефона.";
    }
  });
  el("demo-rate").addEventListener("input", updateDemo);
  el("contact").addEventListener("input",updateSend);
  el("consent").addEventListener("change",updateSend);
  el("send").addEventListener("click", async()=>{
    const contact=el("contact").value.trim();
    if(!serverEnabled || sending || !result?.valid || !service || contact.length<5 || !el("consent").checked)return;
    const mark=fingerprint();
    if(sentFingerprint===mark)return;
    sending=true;updateSend();el("status").textContent="Отправляем заказ…";
    const payload={serviceId:service.id,quantity:result.area===null?Number(qty.value):result.area,unit:rateUnit(service.unit),details:el("order-text").value,contact,consent:true};
    try {
      const response=await fetch("api/order.php",{
        method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(payload)
      });
      const reply=await response.json();
      if(reply?.ok===true && response.ok){
        sentFingerprint=mark;el("status").textContent="Заказ передан типографии. Ожидайте ответа по указанному контакту.";
        el("contact").value="";el("consent").checked=false;
      }else{
        el("status").textContent="Заказ не подтверждён сервером. "+(typeof reply?.error==="string"?reply.error+" ":"")+"Можно отправить сообщение вручную в ВК.";
      }
    }catch{
      sentFingerprint=mark;el("status").textContent="Не удалось подтвердить отправку. Не повторяйте её без проверки; уточните статус в ВК.";
    }finally{sending=false;updateSend();}
  });
  const onData=event=>{
    const incoming=event?.detail?.data || event?.detail;
    refresh(Array.isArray(incoming?.services)?incoming:window.RealPrintData);
  };
  window.addEventListener("realprint:data",onData);
  document.addEventListener("realprint:data",onData);
  window.RealPrintCalculator={selectService};
  refresh(window.RealPrintData);
})();