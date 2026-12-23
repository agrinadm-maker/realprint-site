/* RealPrint — top-bound 3D catalogue notebook. */
(() => {
"use strict";
const names=["Обложка","Печать и подарки","Текстиль и форматы","Печать и обработка","Фотодекор и тиражи"];
const money=new Intl.NumberFormat("ru-RU",{maximumFractionDigits:2});
const $=(tag,cls="",value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!=null)e.textContent=String(value);return e};
function safeImage(src){try{const u=new URL(src,document.baseURI);return ["https:","http:","file:"].includes(u.protocol)?u.href:null}catch{return null}}
function source(){const model=window.RealPrintData;const items=Array.isArray(model?.services)?model.services:[...document.querySelectorAll(".service-feature")].map(c=>({id:c.dataset.serviceId,title:c.querySelector("h3")?.textContent,image:c.querySelector("img")?.getAttribute("src"),price:null,available:true}));return items.filter(s=>s&&s.available!==false&&s.title).map(s=>({id:s.id,title:String(s.title),image:s.image,priceLabel:typeof s.price==="number"&&Number.isFinite(s.price)&&s.price>=0?"от "+money.format(s.price)+" ₽"+(s.unit?"/"+s.unit:""):String(model?.texts?.["book_price_"+String(s.id||"").replaceAll("-","_")]||"Цена по запросу")}))}
function mount(){
const host=document.querySelector(".hero .collage");if(!host||host.dataset.bookMounted)return;
host.dataset.bookMounted="true";host.classList.add("rp-book-host","rp-notebook-host");host.setAttribute("role","region");host.setAttribute("aria-label","Перелистываемый блокнот услуг Реал Принт");host.replaceChildren();
const header=$("div","rp-book-header");header.append($("span","","РЕАЛ•ПРИНТ / КАТАЛОГ"),$("span","rp-book-header-tag","3D БЛОКНОТ"));
const viewport=$("div","rp-book-viewport rp-notebook-viewport");viewport.tabIndex=0;viewport.setAttribute("aria-label","Блокнот: стрелки вверх и вниз перелистывают листы");
const book=$("div","rp-book-body rp-notebook-body");
const stack=$("div","rp-notebook-stack");
const sheets=$("div","rp-notebook-sheets");
const binder=$("div","rp-notebook-binding");binder.setAttribute("aria-hidden","true");for(let i=0;i<20;i++){const ring=$("span","rp-notebook-ring");ring.append($("i"),$("b"));binder.append(ring)}
book.append(stack,sheets,binder);viewport.append(book);
const controls=$("div","rp-book-controls");const prev=$("button","rp-book-arrow","↑"),next=$("button","rp-book-arrow","↓");prev.type=next.type="button";prev.setAttribute("aria-label","Предыдущий лист");next.setAttribute("aria-label","Следующий лист");
const status=$("div","rp-book-status");status.setAttribute("role","status");status.setAttribute("aria-live","polite");const number=$("span","rp-book-counter"),name=$("strong","rp-book-name");status.append(number,name);controls.append(prev,status,next);
const tabs=$("div","rp-book-indicators");tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Выбрать лист");
const caption=$("p","rp-book-caption","Листайте блокнот · иллюстративные примеры печати");
const pricingNote=$("p","rp-book-pricing-note");
host.append(header,viewport,controls,tabs,caption,pricingNote);
let services=source(),at=0,busy=false,timer=0,touch=null;
const menu=document.querySelector(".rp-hero-service-menu"),menuDetails=document.querySelector(".rp-hero-catalog");
const count=()=>1+Math.ceil(services.length/4),label=n=>names[n]||("Подборка "+n);
function note(){pricingNote.replaceChildren(document.createTextNode(window.RealPrintData?.texts?.book_price_note||"Цены ориентировочные, окончательную стоимость уточняет типография."),document.createTextNode(" "));const a=$("a","","Источник ориентиров");a.href="https://quryr.github.io/realprint43/";a.target="_blank";a.rel="noopener noreferrer";pricingNote.append(a)}
function photo(item){const imgUrl=safeImage(item.image);if(!imgUrl)return $("div","rp-note-photo rp-note-placeholder",item.title.slice(0,1));const img=$("img","rp-note-photo");img.src=imgUrl;img.alt="";img.decoding="async";return img}
function coverTile(item){const tile=$("div","rp-note-cover-tile");tile.append(photo(item),$("strong","rp-note-cover-price",item.priceLabel.split(" · ")[0]));return tile}
function makePage(n){
const page=$("article","rp-note-page"+(n===0?" rp-note-cover":""));
if(n===0){
 const left=$("div","rp-note-cover-brand");left.append($("span","rp-note-cover-kicker","ИДЕИ · МАКЕТЫ · ТИРАЖ"));const title=$("strong","rp-note-cover-title");title.append(document.createTextNode("СДЕЛАНО"),document.createElement("br"),document.createTextNode("В ПЕЧАТИ"));left.append(title,$("span","rp-note-cover-mark","РЕАЛ ПРИНТ / КИРОВ"));
 const right=$("div","rp-note-cover-gallery");right.append($("strong","rp-note-cover-label","ОТ ВИЗИТКИ ДО БАННЕРА"));const grid=$("div","rp-note-cover-grid");for(const item of services.slice(0,4))grid.append(coverTile(item));if(!services.length)grid.append($("p","","Уточните доступность услуг."));right.append(grid,$("strong","rp-note-cover-label rp-note-cover-bottom","Образцы печати"));page.append(left,right);
}else{
 page.append($("div","rp-note-page-heading",label(n).toUpperCase()));const grid=$("div","rp-note-products");
 const subset=services.slice((n-1)*4,(n-1)*4+4);
 for(const item of subset){const tile=$("figure","rp-note-product");tile.append(photo(item));const cap=$("figcaption","rp-note-product-info");cap.append($("span","rp-note-product-name",item.title),$("strong","rp-note-product-price",item.priceLabel));tile.append(cap);grid.append(tile)}
 if(subset.length<4){const c=$("div","rp-note-end");c.append($("strong","","Готовы напечатать?"),$("span","","Выберите тираж, формат и материал."));const a=$("a","btn primary","Рассчитать заказ");a.href="#calculator";c.append(a);grid.append(c)}
 page.append(grid,$("div","rp-note-page-footer","РЕАЛ ПРИНТ / "+String(n).padStart(2,"0")));
}
return page;
}
function update(){prev.disabled=at===0;next.disabled=at>=count()-1;number.textContent=String(at+1).padStart(2,"0")+" / "+String(count()).padStart(2,"0");name.textContent=label(at);[...tabs.children].forEach((b,i)=>{b.classList.toggle("is-active",i===at);b.setAttribute("aria-pressed",String(i===at))});if(menu){const ids=at?services.slice((at-1)*4,(at-1)*4+4).map(x=>x.id):[];for(const a of menu.querySelectorAll("[data-book-service]"))a.classList.toggle("is-on-spread",ids.includes(a.dataset.bookService))}}
function render(){clearTimeout(timer);busy=false;sheets.replaceChildren(makePage(at));sheets.removeAttribute("aria-busy");update()}
function go(i){const to=Math.max(0,Math.min(count()-1,i));if(to===at)return;if(busy)render();const from=at;at=to;const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(reduce||Math.abs(to-from)>1){render();return}
 busy=true;sheets.setAttribute("aria-busy","true");const forward=to>from;sheets.replaceChildren(makePage(forward?to:from));
 const leaf=$("div","rp-note-flip "+(forward?"rp-note-flip-up":"rp-note-flip-down"));leaf.setAttribute("aria-hidden","true");leaf.setAttribute("inert","");
 const front=$("div","rp-note-face rp-note-front"),back=$("div","rp-note-face rp-note-back");front.append(makePage(forward?from:to));back.append($("div","rp-note-paper-back"));leaf.append(front,back);sheets.append(leaf);
 const done=()=>{if(sheets.contains(leaf))render()};leaf.addEventListener("animationend",done,{once:true});timer=setTimeout(done,900);update();
}
function indicators(){tabs.replaceChildren(...Array.from({length:count()},(_,i)=>{const b=$("button","rp-book-indicator",i+1);b.type="button";b.setAttribute("aria-label","Лист "+(i+1)+": "+label(i));b.title=label(i);b.onclick=()=>go(i);return b}))}
function buildMenu(){if(!menu)return;menu.replaceChildren();services.forEach((s,i)=>{const a=$("a","",s.title);a.href="#service-"+s.id;a.dataset.bookService=s.id;a.setAttribute("aria-label",s.title+", открыть лист блокнота");a.addEventListener("click",event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();go(1+Math.floor(i/4));if(window.matchMedia("(max-width:999px)").matches){if(menuDetails)menuDetails.open=false;document.querySelector(".mobile-menu-toggle[aria-expanded=true]")?.click();host.scrollIntoView({block:"start",behavior:"smooth"})}else if(host.getBoundingClientRect().top<0||host.getBoundingClientRect().top>window.innerHeight)host.closest(".hero").scrollIntoView({block:"start",behavior:"smooth"})});menu.append(a)})}
function refresh(){services=source();at=Math.min(at,count()-1);note();buildMenu();indicators();render()}
prev.onclick=()=>go(at-1);next.onclick=()=>go(at+1);
host.addEventListener("keydown",event=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(event.key))return;event.preventDefault();go(event.key==="ArrowLeft"||event.key==="ArrowUp"?at-1:event.key==="ArrowRight"||event.key==="ArrowDown"?at+1:event.key==="Home"?0:count()-1)});
viewport.addEventListener("touchstart",e=>{const t=e.changedTouches[0];touch=t?[t.clientX,t.clientY]:null},{passive:true});
viewport.addEventListener("touchend",e=>{const t=e.changedTouches[0];if(!touch||!t)return;const dx=t.clientX-touch[0],dy=t.clientY-touch[1];if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)go(at+(dx<0?1:-1));touch=null},{passive:true});
viewport.addEventListener("touchcancel",()=>{touch=null},{passive:true});
window.addEventListener("realprint:data",refresh);window.addEventListener("realprint:data-ready",refresh);window.RealPrintBook={refresh};refresh();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();