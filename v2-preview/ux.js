(() => {
"use strict";
const rail=document.querySelector(".service-list"),cards=[...rail.querySelectorAll(".service-feature")],dialog=document.querySelector(".request-dialog"),form=document.querySelector(".request-form"),phone=form.querySelector("[name=phone]"),question=form.querySelector("[name=question]"),captcha=form.querySelector("[name=captcha]"),error=form.querySelector(".request-error"),status=form.querySelector(".request-status");
let a=0,b=0;
const vkLink=form.querySelector(".request-vk"),copyBox=form.querySelector(".request-copy");
const menu=document.querySelector(".mobile-menu-toggle"),nav=document.querySelector("#site-navigation");
function closeMenu(){menu.setAttribute("aria-expanded","false");nav.classList.remove("is-open");}
menu.addEventListener("click",()=>{const open=menu.getAttribute("aria-expanded")!=="true";menu.setAttribute("aria-expanded",String(open));nav.classList.toggle("is-open",open);});
nav.querySelectorAll("a").forEach(link=>link.addEventListener("click",closeMenu));
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&menu.getAttribute("aria-expanded")==="true"){closeMenu();menu.focus();}});
document.addEventListener("click",event=>{if(!menu.contains(event.target)&&!nav.contains(event.target))closeMenu();});
function openRequest(service,detail){
 dialog.querySelector(".request-service").textContent=service;question.value=detail;phone.value="";phone.setCustomValidity("");captcha.value="";error.textContent="";status.textContent="";form.querySelector(".request-consent input").checked=false;
 if(vkLink)vkLink.hidden=true;if(copyBox){copyBox.hidden=true;copyBox.value=""}a=2+Math.floor(Math.random()*7);b=1+Math.floor(Math.random()*8);form.querySelector(".captcha-question").textContent=a+" + "+b+" =";dialog.showModal();
}
cards.forEach(card=>{
 const button=document.createElement("button");button.className="service-request";button.type="button";button.textContent="Оставить заявку";button.addEventListener("click",()=>{const name=card.querySelector("h3").textContent;openRequest(name,"Интересует услуга: "+name)});card.append(button);
});
document.querySelector("#hero-request").addEventListener("click",()=>openRequest("Обсудить заказ",""));
dialog.querySelector(".request-close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
phone.addEventListener("input",()=>phone.setCustomValidity(""));
function validPhone(value){
 const normalized=value.replace(/[^0-9]/g,"");
 return /^[+0-9\s().-]+$/.test(value)&&normalized.length>=10&&normalized.length<=15;
}
form.addEventListener("submit",async event=>{
 event.preventDefault();error.textContent="";status.textContent="";
 if(phone.value.trim()&&!validPhone(phone.value.trim())){phone.setCustomValidity("Введите номер телефона из 10–15 цифр.");phone.reportValidity();return;}
 if(!question.value.trim()){error.textContent="Опишите ваш заказ.";question.focus();return;}
 if(Number(captcha.value)!==a+b){error.textContent="Проверьте ответ на пример.";captcha.focus();return;}
 const service=dialog.querySelector(".request-service").textContent;
 const body="Заявка на печать\nУслуга: "+service+(phone.value.trim()?"\nТелефон: "+phone.value:"")+"\nЗадача: "+question.value;
 if(copyBox){copyBox.value=body;copyBox.hidden=false}
 let ok=false;
 try{await navigator.clipboard.writeText(body);ok=true}catch{}
 status.textContent=ok?"Заявка скопирована. Откройте ВКонтакте, вставьте текст и отправьте его.":"Скопируйте текст из поля ниже, затем откройте сообщения ВКонтакте.";
 if(vkLink){const url=window.RealPrintData?.contacts?.vkMessageUrl;try{const u=new URL(url||"https://vk.ru/im/convo/-172979282");if(u.protocol==="https:"&&["vk.ru","vk.com"].includes(u.hostname))vkLink.href=u.href}catch{}vkLink.hidden=false}
});
})();
