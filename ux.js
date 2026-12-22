(() => {
"use strict";
const rail=document.querySelector(".service-list"),cards=[...rail.querySelectorAll(".service-feature")],dialog=document.querySelector(".request-dialog"),form=document.querySelector(".request-form"),phone=form.querySelector("[name=phone]"),question=form.querySelector("[name=question]"),captcha=form.querySelector("[name=captcha]"),error=form.querySelector(".request-error"),status=form.querySelector(".request-status"),selector=document.querySelector("#service-select");
let a=0,b=0;
const menu=document.querySelector(".mobile-menu-toggle"),nav=document.querySelector("#site-navigation");
function closeMenu(){menu.setAttribute("aria-expanded","false");nav.classList.remove("is-open");}
menu.addEventListener("click",()=>{const open=menu.getAttribute("aria-expanded")!=="true";menu.setAttribute("aria-expanded",String(open));nav.classList.toggle("is-open",open);});
nav.querySelectorAll("a").forEach(link=>link.addEventListener("click",closeMenu));
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&menu.getAttribute("aria-expanded")==="true"){closeMenu();menu.focus();}});
document.addEventListener("click",event=>{if(!menu.contains(event.target)&&!nav.contains(event.target))closeMenu();});
function openRequest(service,detail){
 dialog.querySelector(".request-service").textContent=service;question.value=detail;phone.value="";phone.setCustomValidity("");captcha.value="";error.textContent="";status.textContent="";form.querySelector(".request-consent input").checked=false;
 a=2+Math.floor(Math.random()*7);b=1+Math.floor(Math.random()*8);form.querySelector(".captcha-question").textContent=a+" + "+b+" =";dialog.showModal();
}
cards.forEach(card=>{
 const name=card.querySelector("h3").textContent;
 const button=document.createElement("button");button.className="service-request";button.type="button";button.textContent="Оставить заявку";button.addEventListener("click",()=>openRequest(name,"Интересует услуга: "+name));card.append(button);
});
document.querySelector("#hero-request").addEventListener("click",()=>openRequest("Обсудить заказ",""));
dialog.querySelector(".request-close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
phone.addEventListener("input",()=>phone.setCustomValidity(""));
function validPhone(value){
 const normalized=value.replace(/[^0-9]/g,"");
 return /^[+0-9\s().-]+$/.test(value)&&normalized.length>=10&&normalized.length<=15;
}
form.addEventListener("submit",event=>{
 event.preventDefault();error.textContent="";status.textContent="";
 if(!validPhone(phone.value.trim())){phone.setCustomValidity("Введите номер телефона из 10–15 цифр.");phone.reportValidity();return;}
 if(!question.value.trim()){error.textContent="Опишите ваш заказ.";question.focus();return;}
 if(Number(captcha.value)!==a+b){error.textContent="Проверьте ответ на пример.";captcha.focus();return;}
 const service=dialog.querySelector(".request-service").textContent;
 const subject=encodeURIComponent("Заявка: "+service),body=encodeURIComponent("Услуга: "+service+"\nТелефон: "+phone.value+"\nЗадача: "+question.value);
 status.textContent="Письмо не отправлено автоматически. Проверьте и отправьте его в почтовой программе. Если она не открылась, свяжитесь с типографией по телефону или ВКонтакте.";
 window.location.href="mailto:realprint43@yandex.ru?subject="+subject+"&body="+body;
});
function motion(){return matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";}
selector.addEventListener("change",()=>{
 cards.forEach(card=>card.classList.remove("service-selected"));
 if(selector.value==="")return;
 const card=cards[Number(selector.value)];
 if(!card)return;
 card.classList.add("service-selected");
 card.scrollIntoView({block:"start",behavior:motion()});
 card.querySelector("h3").setAttribute("tabindex","-1");
 card.querySelector("h3").focus({preventScroll:true});
});
})();