(() => {
  "use strict";
  const map = {
    "vizitki-realprint.png":"business-cards", "stamps-example.png":"stamps",
    "custom-mugs.png":"mugs", "photo-prints.png":"photos", "custom-shirts.png":"shirts",
    "custom-pillows.png":"pillows", "drawings.png":"drawings", "self-adhesive-film.png":"vinyl",
    "banners.png":"banners", "plotter-cutting.png":"plotter", "brochure-work.png":"brochures",
    "lamination.png":"lamination", "photo-interior.webp":"canvas", "poligrafiya.webp":"calendars",
    "flyers.png":"flyers"
  };
  const dialog = document.querySelector(".gallery-dialog");
  if (!dialog) return;
  const full = dialog.querySelector(".gallery-full-image");
  const title = dialog.querySelector(".gallery-dialog-title");
  let active = null;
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
    state.render();
    photo.addEventListener("click",()=>openFull(state));
    back.addEventListener("click",()=>shift(state,-1));
    next.addEventListener("click",()=>shift(state,1));
  });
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