(function(){
  let data=window.PORTFOLIO_CONTENT,previews={};
  if(new URLSearchParams(location.search).get('cmsPreview')==='1'){
    try{const draft=JSON.parse(sessionStorage.getItem('portfolio-cms-preview')||'null');if(draft?.content){data=draft.content;previews=draft.images||{};}}catch{}
  }
  const key=document.body.dataset.cmsProject==='dynamic'?new URLSearchParams(location.search).get('id'):document.body.dataset.cmsProject;
  if(!data)return;
  const p=data.projects.find(x=>x.id===key&&(x.published!==false||new URLSearchParams(location.search).get('cmsPreview')==='1'));
  const $=s=>document.querySelector(s);
  if(!p){const container=$('.container');if(container){const message=document.createElement('div');message.className='project-hero-desc';message.textContent='هذا المشروع غير متاح حاليًا.';container.replaceChildren(message);}return;}
  const image=v=>{if(Object.prototype.hasOwnProperty.call(previews,v)&&/^data:image\/(?:jpeg|png|webp);base64,/.test(previews[v]))return previews[v];try{const url=new URL(v.startsWith('https://')?v:'../'+v,document.baseURI);return url.protocol==='https:'||url.protocol==='http:'&&url.origin===location.origin?url.href:null;}catch{return null;}};
  const setImg=(el,src,alt)=>{const url=image(src);if(url)el.src=url;else el.removeAttribute('src');el.alt=alt;};
  const setText=(s,v)=>{const e=$(s);if(e)e.textContent=v||'';};
  const setIcon=(el,v)=>{if(el)el.className=String(v||'bi bi-check-circle').split(/\s+/).filter(x=>/^bi$|^bi-[a-z0-9-]+$/.test(x)).join(' ');};
  document.title=p.detailTitle||p.title;
  setText('.project-hero-title',p.detailTitle||p.title);setText('.project-hero-desc',p.detailDescription||p.description);
  const main=$('.project-hero-image img');if(main)setImg(main,p.heroImage||p.image,p.title);
  const pills=$('.project-hero-details'),pillTemplate=pills?.firstElementChild?.cloneNode(true);
  if(pills&&pillTemplate){pills.replaceChildren();(p.pills||[]).forEach(x=>{const el=pillTemplate.cloneNode(true),icon=el.querySelector('i');setIcon(icon,x.icon);el.replaceChildren(icon,document.createTextNode(' '+x.text));pills.append(el);});pills.hidden=!p.pills?.length;}
  const list=$('.features-list'),featureTemplate=list?.firstElementChild?.cloneNode(true);
  if(list&&featureTemplate){list.replaceChildren();(p.features||[]).forEach(x=>{const el=featureTemplate.cloneNode(true);setIcon(el.querySelector('i'),x.icon);el.querySelector('.feature-title').textContent=x.title;el.querySelector('.feature-desc').textContent=x.description;list.append(el);});const section=$('.features-section');if(section)section.style.display=p.features?.length?'':'none';}
  const gallery=$('.gallery'),galleryTemplate=gallery?.querySelector('img')?.cloneNode(true);
  if(gallery&&galleryTemplate){gallery.replaceChildren();(p.gallery||[]).forEach((v,i)=>{const el=galleryTemplate.cloneNode(true);setImg(el,v,'لقطة شاشة '+(i+1));gallery.append(el);});const section=$('.gallery-section');if(section)section.style.display=p.gallery?.length?'':'none';}
  const visit=$('.visit-btn');if(visit){
    let url;try{url=new URL(p.visit);if(url.protocol!=='https:')url=null;}catch{}
    if(url){visit.href=url.href;visit.target='_blank';visit.rel='noopener noreferrer';}
    else if(!visit.id){visit.style.display='none';}
    else visit.href='#';
  }
})();
