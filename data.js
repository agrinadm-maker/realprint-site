(() => {
"use strict";
const cards = [...document.querySelectorAll(".service-feature[data-service-id]")];
const fallback = {services: cards.map(c=>({id:c.dataset.serviceId,title:c.querySelector("h3").textContent,description:c.querySelector(".service-hint").textContent,image:c.querySelector("img").getAttribute("src"),price:null,unit:["vinyl","banners","plotter"].includes(c.dataset.serviceId)?"м²":["drawings","lamination"].includes(c.dataset.serviceId)?"лист":"шт.",available:true,options:[]})),texts:Object.fromEntries([...document.querySelectorAll("[data-edit]")].map(e=>[e.dataset.edit,e.textContent])),contacts:{phoneDisplay:"+7 (8332) 44-43-30",phoneHref:"tel:+78332444330",address:"Киров, улица Ленина, 73",hours:"График работы уточняйте по телефону",vkUrl:"https://vk.ru/realprint43",vkMessageUrl:"https://vk.ru/im/convo/-172979282",email:"realprint43@yandex.ru",mapUrl:"https://yandex.ru/maps/org/real_print/129672898335/"},config:{vkOrderEnabled:false,vkOrdersEnabled:false}};
const rub = new Intl.NumberFormat("ru-RU",{maximumFractionDigits:2});
const safeRel = v => typeof v==="string" && /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:webp|png|jpe?g|avif|gif)$/i.test(v) && !v.split("/").some(part=>part===".."||part==="."); 
function safeLink(key,value) {
  if(typeof value!=="string")return null;
  if(key==="phoneHref") return /^tel:\+?[0-9]{7,15}$/.test(value)?value:null;
  if(key==="email")return /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value)?"mailto:"+value:null;
  try {const u=new URL(value); if(u.protocol!=="https:")return null; if((key==="vkUrl"||key==="vkMessageUrl")&&!["vk.ru","vk.com"].includes(u.hostname))return null;if(key==="mapUrl"&&!["yandex.ru","maps.yandex.ru","yandex.com"].includes(u.hostname))return null;return u.href;} catch{return null}
}
function normalize(input) {
  if(!input || !Array.isArray(input.services) || !input.texts || !input.contacts) throw new Error("Invalid catalog");
  const services = fallback.services.map(base=>{
    const row=input.services.find(s=>s && s.id===base.id);if(!row)return base;
    return {...base,title:typeof row.title==="string"?row.title:base.title,description:typeof row.description==="string"?row.description:base.description,image:safeRel(row.image)?row.image:base.image,price:typeof row.price==="number"&&Number.isFinite(row.price)&&row.price>=0?row.price:null,unit:typeof row.unit==="string"?row.unit:base.unit,available:row.available!==false,options:Array.isArray(row.options)?row.options.filter(o=>o&&typeof o.name==="string"&&typeof o.price==="number"&&Number.isFinite(o.price)&&o.price>=0&&typeof o.unit==="string"):[]}
  });
  const texts={...fallback.texts};for(const k of Object.keys(texts))if(typeof input.texts[k]==="string")texts[k]=input.texts[k];for(const s of services){const k="book_price_"+s.id.replaceAll("-","_");if(typeof input.texts[k]==="string")texts[k]=input.texts[k].slice(0,120)}if(typeof input.texts.book_price_note==="string")texts.book_price_note=input.texts.book_price_note.slice(0,300);
  const contacts={...fallback.contacts};for(const k of Object.keys(contacts)) if(typeof input.contacts[k]==="string"&&(!["phoneHref","vkUrl","vkMessageUrl","email","mapUrl"].includes(k)||safeLink(k,input.contacts[k])))contacts[k]=input.contacts[k];
  return {services,texts,contacts,config:{vkOrderEnabled:input.config?.vkOrderEnabled===true||input.config?.vkOrdersEnabled===true,vkOrdersEnabled:input.config?.vkOrdersEnabled===true||input.config?.vkOrderEnabled===true},textLabels:input.textLabels&&typeof input.textLabels==="object"?input.textLabels:{}}
}
function apply(data){
  window.RealPrintData=data;
  for(const el of document.querySelectorAll("[data-edit]")){const value=data.texts[el.dataset.edit];if(typeof value==="string")el.textContent=value}
  for(const el of document.querySelectorAll("[data-contact]")){const value=data.contacts[el.dataset.contact];if(typeof value==="string")el.textContent=value}
  for(const el of document.querySelectorAll("[data-contact-link]")){const k=el.dataset.contactLink;const href=safeLink(k,data.contacts[k]);if(href)el.setAttribute("href",href)}
  document.querySelector(".header-phone")?.setAttribute("aria-label","Позвонить в Реал Принт: "+data.contacts.phoneDisplay);
  for(const card of cards){const s=data.services.find(x=>x.id===card.dataset.serviceId);if(!s)continue;card.querySelector("h3").textContent=s.title;card.querySelector(".service-hint").textContent=s.description;const price=card.querySelector(".rp-service-price");if(price)price.textContent=!s.available?"Услуга временно недоступна":s.price===null?"Цена по запросу":"от "+rub.format(s.price)+" ₽ / "+s.unit;card.dataset.unavailable=String(!s.available);if(!card.querySelector(".service-gallery")){const img=card.querySelector("img");img.src=s.image;img.alt=s.title}}
  document.dispatchEvent(new CustomEvent("realprint:data",{detail:data}));
  window.dispatchEvent(new CustomEvent("realprint:data-ready",{detail:data}));
}
window.RealPrintData=fallback;
async function load(url){const res=await fetch(url,{cache:"no-store",credentials:"same-origin",headers:{Accept:"application/json"}});if(!res.ok||!res.headers.get("content-type")?.includes("json"))throw new Error("Catalog endpoint not ready");return normalize(await res.json())}
(async()=>{
  let model;
  if(!location.hostname.endsWith(".github.io")&&location.protocol!=="file:"){try{model=await load("api/content.php")}catch{}}
  if(!model){try{model=await load("content.json")}catch{model=fallback}}
  apply(model);
})();
})();