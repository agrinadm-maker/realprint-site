(() => {
  "use strict";
  const map = {
    "covers/vizitki-realprint.webp":"business-cards", "covers/stamps-example.webp":"stamps",
    "covers/custom-mugs.webp":"mugs", "covers/photo-prints.webp":"photos", "covers/custom-shirts.webp":"shirts",
    "covers/custom-pillows.webp":"pillows", "covers/drawings.webp":"drawings", "covers/self-adhesive-film.webp":"vinyl",
    "covers/banners.webp":"banners", "covers/plotter-cutting.webp":"plotter", "covers/brochure-work.webp":"brochures",
    "covers/lamination.webp":"lamination", "photo-interior.webp":"canvas", "poligrafiya.webp":"calendars",
    "covers/flyers.webp":"flyers"
  };
  const dialog = document.querySelector(".gallery-dialog");
  if (!dialog) return;
  const full = dialog.querySelector(".gallery-full-image");
  const title = dialog.querySelector(".gallery-dialog-title");
  let active = null;
  const galleries=[];
  function makeButton(cls, text, label) {
    const b = document.createElement("button");
    b.type = "button"; b.className=cls; b.textContent=text; b.setAttribute("aria-label",label); return b;
  }
  function showFull(){
    if(!active)return;
    const frame=active.frames[active.index];
    title.textContent=active.name;
    full.src=frame.src; full.alt=frame.alt;
  }
  function openFull(gallery){
    active=gallery;
    showFull();
    dialog.showModal();
  }
  function shift(gallery, delta) {
    gallery.index=(gallery.index+delta+gallery.frames.length)%gallery.frames.length;
    gallery.render();
    if(dialog.open && active===gallery)showFull();
  }
  document.querySelectorAll(".service-feature").forEach(card=>{
    const original=card.querySelector("img");
    if(!original)return;
    const src=original.getAttribute("src"),key=map[src];
    if(!key)return;
    const name=card.querySelector("h3").textContent;
    const frames=[{src,alt:original.alt},...([1,2].map(n=>({src:"gallery/"+key+"-"+n+".webp",alt:name+" — иллюстративный пример "+n})))];
    const gallery=document.createElement("div");
    gallery.className="service-gallery";gallery.setAttribute("aria-label","Примеры: "+name);
    const photo=makeButton("gallery-photo","","Увеличить изображение: "+name);
    const back=makeButton("gallery-arrow prev","‹","Предыдущее изображение: "+name);
    const next=makeButton("gallery-arrow next","›","Следующее изображение: "+name);
    original.before(gallery);photo.append(original);gallery.append(photo,back,next);
    const state={name,frames,card,index:0,render(){
      const frame=frames[this.index]; original.src=frame.src;original.alt=frame.alt;
    }};
    galleries.push({state,photo,back,next,gallery});
    state.render();
    photo.addEventListener("click",()=>openFull(state));
    back.addEventListener("click",()=>shift(state,-1));
    next.addEventListener("click",()=>shift(state,1));
  });
  function refresh(){for(const g of galleries){const s=window.RealPrintData?.services?.find(x=>x.id===g.state.card.dataset.serviceId);if(!s)continue;g.state.name=s.title;g.state.frames[0]={src:s.image,alt:s.title};for(let i=1;i<g.state.frames.length;i++)g.state.frames[i].alt=s.title+" — иллюстративный пример "+i;g.photo.setAttribute("aria-label","Увеличить изображение: "+s.title);g.back.setAttribute("aria-label","Предыдущее изображение: "+s.title);g.next.setAttribute("aria-label","Следующее изображение: "+s.title);g.gallery.setAttribute("aria-label","Примеры: "+s.title);g.state.render();if(active===g.state&&dialog.open)showFull()}}
  document.addEventListener("realprint:data",refresh);refresh();
  dialog.querySelector(".gallery-request").addEventListener("click",()=>{const request=active?.card.querySelector(".service-request");if(request){dialog.close();request.click();}});
  dialog.querySelector(".gallery-dialog-close").addEventListener("click",()=>dialog.close());
  dialog.querySelector(".gallery-stage .prev").addEventListener("click",()=>{if(active)shift(active,-1)});
  dialog.querySelector(".gallery-stage .next").addEventListener("click",()=>{if(active)shift(active,1)});
  dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener("keydown",e=>{
    if(!active)return;
    if(e.key==="ArrowLeft"){e.preventDefault();shift(active,-1);}
    if(e.key==="ArrowRight"){e.preventDefault();shift(active,1);}
  });
  dialog.addEventListener("close",()=>{active=null;full.removeAttribute("src")});
})();