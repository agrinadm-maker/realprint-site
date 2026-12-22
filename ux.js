(() => {
"use strict";
const rail=document.querySelector(".service-list"),cards=[...rail.querySelectorAll(".service-feature")],dialog=document.querySelector(".request-dialog"),form=document.querySelector(".request-form"),phone=form.querySelector("[name=phone]"),question=form.querySelector("[name=question]"),captcha=form.querySelector("[name=captcha]"),error=form.querySelector(".request-error"),status=form.querySelector(".request-status"),selector=document.querySelector("#service-select"),position=document.querySelector(".service-position"),prev=document.querySelector(".service-prev"),next=document.querySelector(".service-next");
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
function update(){
 const viewport=rail.getBoundingClientRect();
 const visible=cards.map((card,i)=>{const rect=card.getBoundingClientRect();const width=Math.max(0,Math.min(rect.right,viewport.right)-Math.max(rect.left,viewport.left));return width>=rect.width*.5?i+1:0;}).filter(Boolean);
 if(visible.length){const first=visible[0],last=visible[visible.length-1];position.textContent=(first===last?String(first):first+"–"+last)+" из "+cards.length;}
 prev.disabled=rail.scrollLeft<=3;next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-3;
}
function step(direction){
 const cardWidth=cards[0].getBoundingClientRect().width+(parseFloat(getComputedStyle(rail).columnGap)||0);
 const perPage=Math.max(1,Math.floor(rail.clientWidth/cardWidth));
 rail.scrollBy({left:direction*cardWidth*perPage,behavior:motion()});
}
selector.addEventListener("change",()=>{if(selector.value==="")return;const card=cards[Number(selector.value)];if(card)rail.scrollTo({left:rail.scrollLeft+card.getBoundingClientRect().left-rail.getBoundingClientRect().left-2,behavior:motion()});});
prev.addEventListener("click",()=>step(-1));next.addEventListener("click",()=>step(1));
rail.addEventListener("keydown",event=>{if(event.target!==rail)return;if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();step(event.key==="ArrowLeft"?-1:1);}});
rail.addEventListener("scroll",update,{passive:true});window.addEventListener("resize",update);update();
})();