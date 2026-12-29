/* Nonvisual content bindings. Layout, animation classes and CSS remain fixed. */
(function(){
  const previewMode=new URLSearchParams(location.search).get('cmsPreview')==='1';
  if(previewMode)document.addEventListener('submit',event=>{event.preventDefault();event.stopImmediatePropagation();alert('هذه معاينة فقط، لم يتم إرسال البيانات.');},true);
  let previews={};
  if(new URLSearchParams(location.search).get('cmsPreview')==='1'){
    try {const draft=JSON.parse(sessionStorage.getItem('portfolio-cms-preview')||'null');if(draft?.content){window.PORTFOLIO_CONTENT=draft.content;previews=draft.images||{};}}catch{}
  }
  const data=window.PORTFOLIO_CONTENT;
  if(!data)return;
  const page=location.pathname.split('/').pop()||'index.html';
  if(data.sections?.[page])for(const [id,shown] of Object.entries(data.sections[page])){const sec=document.getElementById(id);if(sec&&shown===false)sec.style.display='none';}
  const safe=(value,kind='url')=>{
    if(typeof value!=='string'||!value.trim())return null;
    if(kind==='image'&&Object.prototype.hasOwnProperty.call(previews,value)&&/^data:image\/(?:jpeg|png|webp);base64,/.test(previews[value]))return previews[value];
    try{const u=new URL(value,document.baseURI);if(u.protocol==='https:'||u.protocol==='http:'&&u.origin===location.origin)return u.href;if(kind==='url'&&['tel:','mailto:'].includes(u.protocol))return u.href;}catch{}
    return null;
  };
  window.CMS_SAFE_URL=safe;
  if(data.fields){
    const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_COMMENT);
    let marker;
    while((marker=walker.nextNode())){
      if(!marker.data.startsWith('cms:'))continue;
      const key=marker.data.slice(4),value=data.fields[key];
      if(typeof value==='string'&&marker.nextSibling?.nodeType===Node.TEXT_NODE)marker.nextSibling.nodeValue=value;
    }
    for(const attr of ['src','href','alt','placeholder','content','title','data-count','data-target']){
      document.querySelectorAll('[data-cms-'+attr+']').forEach(el=>{
        const value=data.fields[el.getAttribute('data-cms-'+attr)];
        if(typeof value!=='string')return;
        if(attr==='title')el.textContent=value;
        else if(attr==='src'||attr==='href'){const url=safe(value,attr==='src'||el.tagName==='LINK'?'image':'url');if(url)el.setAttribute(attr,url);}
        else if(attr==='data-count'||attr==='data-target'){if(/^\d{1,8}$/.test(value))el.setAttribute(attr,value);}
        else el.setAttribute(attr,value);
      });
    }
  }
  const get=name=>document.querySelector('[data-cms-collection="'+name+'"]');
  const icon=(el,value)=>{
    if(!el)return;
    [...el.classList].filter(x=>/^fa[sbr]?$|^fa-[a-z0-9-]+$/.test(x)&&!/^fa-[0-9]+x$/.test(x)).forEach(x=>el.classList.remove(x));
    String(value||'fas fa-code').split(/\s+/).filter(x=>/^fa[sbr]?$|^fa-[a-z0-9-]+$/.test(x)).forEach(x=>el.classList.add(x));
  };
  const skills=get('skills');
  if(skills&&Array.isArray(data.skills)&&skills.firstElementChild){
    const originals=[...skills.children];skills.replaceChildren();
    data.skills.forEach((x,i)=>{const card=(originals[i]||originals[0]).cloneNode(true);card.querySelector('h4').textContent=x.title;icon(card.querySelector('i'),x.icon);card.querySelector('.skill-progress').dataset.progress=String(x.percent);skills.append(card);});
  }
  const faq=get('faq');
  if(faq&&Array.isArray(data.faq)&&faq.firstElementChild){
    const template=faq.firstElementChild.cloneNode(true);faq.replaceChildren();
    data.faq.forEach(x=>{const card=template.cloneNode(true),button=card.querySelector('.faq-question'),arrow=button.querySelector('i');button.replaceChildren(document.createTextNode(x.question+' '),arrow);card.querySelector('.faq-answer').textContent=x.answer;faq.append(card);});
  }
  const featured=get('featured');
  if(featured&&Array.isArray(data.projects)&&featured.firstElementChild){
    const template=featured.firstElementChild.cloneNode(true);featured.replaceChildren();
    data.projects.filter(x=>x.published!==false&&x.featured).sort((a,b)=>a.featuredOrder-b.featuredOrder).forEach(x=>{
      const card=template.cloneNode(true),img=card.querySelector('img'),url=safe(x.image,'image');if(url)img.src=url;else img.removeAttribute('src');img.alt=x.title;window.frameProjectImage?.(img);card.querySelector('h3').textContent=x.title;card.querySelector('p').textContent=x.description;featured.append(card);
    });
  }
  const reviews=get('reviews');
  if(reviews&&Array.isArray(data.reviews?.[page])&&reviews.firstElementChild){
    const template=reviews.firstElementChild.cloneNode(true);reviews.replaceChildren();
    data.reviews[page].forEach(x=>{const card=template.cloneNode(true),ps=card.querySelectorAll('p');card.querySelector('h4').textContent=x.name;ps[0].textContent=x.role;ps[ps.length-1].textContent=x.quote;reviews.append(card);});
  }
  const cats=get('categories');
  if(cats&&Array.isArray(data.categories)){
    const all=cats.querySelector('[data-filter="all"]'),template=cats.querySelector('button:not([data-filter="all"])')?.cloneNode(true);
    if(all&&template){cats.replaceChildren(all);data.categories.forEach(x=>{const b=template.cloneNode(true);b.dataset.filter=x.id;b.textContent=x.label;cats.append(b);});}
  }
})();
