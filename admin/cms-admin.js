const firebaseConfig = {
      apiKey: "AIzaSyCXSRLlvybesZPaGl_nO1Sid4k5-vvL4No",
      authDomain: "ziad-hagagy---portfolio.firebaseapp.com",
      databaseURL: "https://ziad-hagagy---portfolio-default-rtdb.firebaseio.com",
      projectId: "ziad-hagagy---portfolio",
      storageBucket: "ziad-hagagy---portfolio.firebasestorage.app",
      messagingSenderId: "625251326898",
      appId: "1:625251326898:web:0315aa72da7612e10562ab"
    };
const ADMIN_UID = 'aUfS9VW46nZLbH5zBzo1L1OMo6P2';
const $=id=>document.getElementById(id);
const tabs={overview:'نظرة عامة',projects:'المشروعات',categories:'التصنيفات',services:'الخدمات',skills:'المهارات',faq:'الأسئلة الشائعة',reviews:'آراء العملاء المنشورة',pages:'محتوى الصفحات',settings:'الإعدادات والروابط',media:'مكتبة الوسائط',history:'سجل النشر'};
const pages={'index.html':'الرئيسية','about.html':'نبذة عني','projects.html':'المشروعات','services.html':'الخدمات','contact.html':'التواصل','evaluation.html':'التقييم'};
let auth,sdk,content,schema,revision=null,connected=false,dirty=false,busy=false,session=0,tab='overview',selectedProject='',selectedPage='index.html',selectedSection='all',searchText='',staged=new Map();
const worker=String(window.PORTFOLIO_CMS_CONFIG?.workerUrl||'').replace(/\/+$/,'');
const status=(message,type='')=>{$('status').textContent=message;$('status').className='cms-notice '+type;};
const loginStatus=(message,type='')=>{$('loginStatus').textContent=message;$('loginStatus').className='status '+type;};
function enableLogin(ok,label='تسجيل الدخول'){for(const id of ['email','password','loginButton'])$(id).disabled=!ok;$('loginButton').textContent=label;}
const admin=()=>auth?.currentUser?.uid===ADMIN_UID;
function updateButtons(){$('logout').disabled=busy;$('editor').inert=busy;document.querySelectorAll('[data-tab]').forEach(b=>b.disabled=busy);$('publish').disabled=!connected||!dirty||busy||!admin();$('preview').disabled=!content||busy;$('reload').disabled=busy||!admin();}
function changed(){dirty=true;updateButtons();status(connected?'تغييرات غير منشورة. يمكنك معاينتها قبل النشر.':'تغييرات محلية؛ اربط GitHub قبل النشر.');}
function clear(){session++;content=null;schema=null;revision=null;connected=false;dirty=false;busy=false;staged.clear();$('editor').replaceChildren();$('panel').hidden=true;$('loginView').hidden=false;try{$('previewDialog').close();$('previewFrame').src='about:blank';sessionStorage.removeItem('portfolio-cms-preview');}catch{}updateButtons();}
async function api(path,body){
 if(!admin()||!worker.startsWith('https://'))throw new Error('الربط مع GitHub غير مهيأ.');
 const token=await auth.currentUser.getIdToken();
 const res=await fetch(worker+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)});
 const value=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(value.error||'HTTP '+res.status);
 return value;
}
async function localJSON(file){const res=await fetch('../data/'+file,{cache:'no-store'});if(!res.ok)throw new Error('تعذر تحميل بيانات الموقع');return res.json();}
async function load(){
 if(!admin()||busy)return;
 if(dirty&&!confirm('هل تريد التخلص من التعديلات غير المنشورة؟'))return;
 const ticket=session;busy=true;updateButtons();status('جاري تحميل المحتوى…');
 try{
  const nextSchema=await localJSON('cms-schema.json');let nextContent,rev=null,connection=false,message='';
  if(worker){
    try{const result=await api('/content');nextContent=result.content;rev=result.revision;connection=true;}
    catch(e){message='تعذر الاتصال بـ GitHub: '+e.message+' — تم تحميل النسخة المحلية للمعاينة فقط.';}
  }
  if(!nextContent)nextContent=await localJSON('cms.json');
  nextContent.media ||= [];nextContent.sections ||= {};
  if(ticket!==session||!admin())return;
  schema=nextSchema;content=nextContent;revision=rev;connected=connection;dirty=false;staged.clear();
  content.reviews ||= {'index.html':[],'services.html':[]};
  let pendingReview=null;try{pendingReview=JSON.parse(sessionStorage.getItem('portfolio-review-import')||'null');sessionStorage.removeItem('portfolio-review-import');}catch{}
  if(pendingReview&&typeof pendingReview.name==='string'&&typeof pendingReview.quote==='string'){
    content.reviews['index.html'].push({name:pendingReview.name,role:'',quote:pendingReview.quote});dirty=true;tab='reviews';
  }
  $('connection').textContent=connection?'GitHub متصل':'وضع محلي — GitHub غير متصل';
  status(message|| (connection?'تم تحميل أحدث نسخة من GitHub.':'يمكنك تجربة الإدارة والمعاينة؛ النشر يحتاج إعداد الربط.'),message?'error':'');
  if(dirty)status('تمت إضافة التقييم إلى المسودة فقط؛ عاينه قبل النشر.');
  select(tab);
 }catch(e){if(ticket===session)status(e.message,'error');}
 finally{if(ticket===session){busy=false;updateButtons();}}
}
function el(tag,cls='',value){const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=String(value);return e;}
function button(title,action,cls='secondary small'){const b=el('button',cls,title);b.type='button';b.addEventListener('click',action);return b;}
function panel(title,action){const p=el('section','editor-panel'),h=el('div','editor-header');h.append(el('h2','',title));if(action)h.append(action);p.append(h);return p;}
function field(parent,label,value,onChange,options={}){
 const wrap=el('label','field'+(options.wide?' wide':''));wrap.append(el('span','',label));let input;
 if(options.choices){input=el('select');for(const x of options.choices){const opt=el('option','',x.label);opt.value=x.value;input.append(opt);}input.value=String(value??'');}
 else if(options.type==='textarea'){input=el('textarea');input.value=value??'';input.rows=3;}
 else{input=el('input');input.type=options.type||'text';if(input.type==='checkbox'){input.checked=!!value;wrap.classList.add('check-field');}else input.value=value??'';if(options.min!==undefined)input.min=options.min;if(options.max!==undefined)input.max=options.max;}
 input.addEventListener(options.type==='checkbox'||options.choices?'change':'input',()=>{onChange(input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value);changed();});
 wrap.append(input);parent.append(wrap);return input;
}
function safeImage(path){if(staged.has(path))return staged.get(path).preview;try{const u=new URL(path,new URL('../',location.href));if(u.protocol==='https:'||u.protocol==='http:'&&u.origin===location.origin)return u.href;}catch{}return '';}
async function imageFile(file){
 const ticket=session;if(!admin()||busy)throw new Error("غير مصرح بالرفع الآن.");
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw new Error('اختر صورة PNG أو JPEG أو WebP حتى 12 ميجابايت.');
 if(staged.size>=8)throw new Error('الحد الأقصى 8 صور جديدة لكل عملية نشر.');
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.84));if(!blob||blob.size>1000000)throw new Error('الصورة كبيرة جدًا بعد الضغط؛ اختر صورة أصغر.');
  const bytes=new Uint8Array(await blob.arrayBuffer());let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));const base64=btoa(raw);
  if([...staged.values()].reduce((a,b)=>a+b.base64.length,0)+base64.length>3500000)throw new Error('إجمالي الصور كبير؛ انشر التعديلات الحالية أولًا.');
  const path='img/uploads/'+crypto.randomUUID().toLowerCase()+'.'+(blob.type==='image/webp'?'webp':blob.type==='image/png'?'png':'jpg');
  if(ticket!==session||!admin()||busy)throw new Error('انتهت جلسة الرفع.');
  staged.set(path,{path,base64,preview:'data:'+blob.type+';base64,'+base64});if(!content.media.includes(path))content.media.push(path);return path;
 }finally{bitmap.close();}
}
function imageField(parent,label,value,onChange){
 const box=el('div','field wide');box.append(el('span','',label));const row=el('div','image-picker'),img=el('img');img.alt='معاينة الصورة';img.src=safeImage(value)||'../img/ziad.png';
 const controls=el('div'),input=el('input');input.value=value||'';input.placeholder='المسار أو رابط HTTPS';input.addEventListener('input',()=>{onChange(input.value);img.src=safeImage(input.value)||'../img/ziad.png';changed();});
 const upload=el('input');upload.type='file';upload.accept='image/png,image/jpeg,image/webp';upload.setAttribute('aria-label','رفع '+label);
 upload.addEventListener('change',async()=>{const ticket=session;try{const path=await imageFile(upload.files[0]);if(ticket!==session||!admin())return;onChange(path);input.value=path;img.src=safeImage(path);changed();}catch(e){status(e.message,'error');}finally{upload.value='';}});
 controls.append(input,upload);row.append(img,controls);box.append(row);parent.append(box);
}
function actions(parent,list,index,removeLabel='حذف'){
 const box=el('div','row-actions');
 box.append(button('↑ للأعلى',()=>{if(index>0){[list[index-1],list[index]]=[list[index],list[index-1]];changed();render();}}),button('↓ للأسفل',()=>{if(index<list.length-1){[list[index+1],list[index]]=[list[index],list[index+1]];changed();render();}}),button(removeLabel,()=>{if(confirm('حذف هذا العنصر من المسودة؟')){list.splice(index,1);changed();render();}},'secondary small danger'));parent.append(box);
}
function appendList(parent,title,list,create,renderItem){
 const head=el('div','editor-header collection-title');head.append(el('h2','',title),button('إضافة',()=>{list.push(create());changed();render();}));parent.append(head);
 list.forEach((item,i)=>{const box=el('div','list-row');renderItem(box,item,i);actions(box,list,i);parent.append(box);});
}
const categoryOptions=()=>content.categories.map(c=>({label:c.label,value:c.id}));
function newProject(){
 if(!content.categories.length){status('أضف تصنيفًا أولًا.','error');return;}
 const p={id:'project-'+crypto.randomUUID(),title:'مشروع جديد',description:'',category:content.categories[0].id,image:'img/ziad.png',heroImage:'img/ziad.png',legacyPage:'',detailTitle:'مشروع جديد',detailDescription:'',visit:'',pills:[],features:[],gallery:[],published:false,featured:false,featuredOrder:content.projects.length+1};
 content.projects.push(p);selectedProject=p.id;changed();render();
}
function projects(){
 const listPanel=panel('المشروعات',button('إضافة مشروع جديد',newProject,'primary small'));const list=el('div','project-items');
 content.projects.forEach(p=>{const b=button('',()=>{selectedProject=p.id;render();},'project-item'+(p.id===selectedProject?' active':'')),img=el('img');img.alt='';img.src=safeImage(p.image)||'../img/ziad.png';b.append(img,el('span','project-name',p.title),el('span','project-state',p.published?'منشور':'مسودة'));list.append(b);});
 listPanel.append(list);$('editor').append(listPanel);
 const p=content.projects.find(p=>p.id===selectedProject)||content.projects[0];if(!p)return;selectedProject=p.id;
 const ed=panel('تحرير المشروع',button('معاينة التفاصيل',()=>openPreview(p.legacyPage||'Landing/project.html?id='+encodeURIComponent(p.id))));const grid=el('div','field-grid');
 field(grid,'اسم المشروع في بطاقة المشروعات',p.title,v=>{p.title=v;});field(grid,'التصنيف',p.category,v=>{p.category=v;},{choices:categoryOptions()});
 field(grid,'الوصف المختصر',p.description,v=>{p.description=v;},{type:'textarea',wide:true});
 imageField(grid,'الصورة الرئيسية للبطاقة',p.image,v=>{p.image=v;});
 field(grid,'عنوان صفحة التفاصيل',p.detailTitle,v=>{p.detailTitle=v;});field(grid,'رابط زيارة الموقع (HTTPS، اختياري)',p.visit,v=>{p.visit=v;});
 field(grid,'وصف صفحة التفاصيل',p.detailDescription,v=>{p.detailDescription=v;},{type:'textarea',wide:true});imageField(grid,'صورة صفحة التفاصيل',p.heroImage,v=>{p.heroImage=v;});
 field(grid,'منشور في الموقع',p.published,v=>{p.published=v;},{type:'checkbox'});field(grid,'يظهر في الرئيسية',p.featured,v=>{p.featured=v;},{type:'checkbox'});
 field(grid,'ترتيب ظهوره في الرئيسية',p.featuredOrder,v=>{p.featuredOrder=v;},{type:'number',min:0,max:1000});ed.append(grid);
 ed.append(el('p','field-note','المسودة لا تظهر في قوائم الموقع. عند نشرها في مستودع عام ستظل البيانات قابلة للاطلاع من المستودع؛ لا تضع معلومات سرية فيها.'));
 appendList(ed,'الخصائص المختصرة',p.pills,()=>({text:'ميزة جديدة',icon:'bi bi-check-circle'}),(box,x)=>{field(box,'النص',x.text,v=>x.text=v);field(box,'أيقونة Bootstrap Icons',x.icon,v=>x.icon=v);});
 appendList(ed,'مميزات المشروع',p.features,()=>({title:'ميزة جديدة',description:'',icon:'bi bi-check-circle'}),(box,x)=>{field(box,'العنوان',x.title,v=>x.title=v);field(box,'الوصف',x.description,v=>x.description=v,{type:'textarea'});field(box,'أيقونة Bootstrap Icons',x.icon,v=>x.icon=v);});
 appendList(ed,'معرض الصور',p.gallery,()=>p.image,(box,x,i)=>imageField(box,'الصورة '+(i+1),x,v=>p.gallery[i]=v));
 actions(ed,content.projects,content.projects.indexOf(p),'حذف المشروع');$('editor').append(ed);
}
const lists={
 services:{title:'الخدمات',create:()=>({title:'خدمة جديدة',description:'',icon:'fas fa-code'}),fields:[['title','العنوان'],['description','الوصف','textarea'],['icon','أيقونة Font Awesome']]},
 skills:{title:'المهارات',create:()=>({title:'مهارة جديدة',percent:50,icon:'fas fa-code'}),fields:[['title','المهارة'],['percent','نسبة الإتقان','number'],['icon','أيقونة Font Awesome']]},
 faq:{title:'الأسئلة الشائعة',create:()=>({question:'سؤال جديد',answer:''}),fields:[['question','السؤال'],['answer','الإجابة','textarea']]}
};
function generic(type){
 const cfg=lists[type],list=content[type],p=panel(cfg.title,button('إضافة عنصر',()=>{list.push(cfg.create());changed();render();},'primary small'));
 list.forEach((x,i)=>{const card=el('div','list-row');for(const [key,label,kind]of cfg.fields)field(card,label,x[key],v=>x[key]=v,{type:kind||'text',min:0,max:100});actions(card,list,i);p.append(card);});$('editor').append(p);
}
function reviewsEditor(){
 const p=panel('آراء العملاء المنشورة');p.append(el('p','field-note','لا تُنشر بيانات التواصل الخاصة بالعملاء. استخدم أسماء وتعليقات تسمح بنشرها.'));
 for(const page of ['index.html','services.html']){
   appendList(p,pages[page],content.reviews[page],()=>({name:'اسم العميل',role:'',quote:''}),(box,x)=>{field(box,'اسم العميل',x.name,v=>x.name=v);field(box,'الصفة',x.role,v=>x.role=v);field(box,'التعليق المنشور',x.quote,v=>x.quote=v,{type:'textarea'});});
 }
 $('editor').append(p);
}
function categories(){
 const p=panel('تصنيفات المشروعات',button('إضافة تصنيف',()=>{content.categories.push({id:'category-'+crypto.randomUUID(),label:'تصنيف جديد'});changed();render();},'primary small'));
 content.categories.forEach((c,i)=>{const card=el('div','list-row');field(card,'اسم التصنيف',c.label,v=>c.label=v);card.append(el('p','field-note',content.projects.filter(x=>x.category===c.id).length+' مشروع في هذا التصنيف'));
 const row=el('div','row-actions');row.append(button('↑',()=>{if(i>0){[content.categories[i-1],content.categories[i]]=[content.categories[i],content.categories[i-1]];changed();render();}}),button('↓',()=>{if(i<content.categories.length-1){[content.categories[i],content.categories[i+1]]=[content.categories[i+1],content.categories[i]];changed();render();}}),button('حذف',()=>{if(content.projects.some(x=>x.category===c.id)){status('انقل المشروعات إلى تصنيف آخر أولًا.','error');return;}if(confirm('حذف التصنيف؟')){content.categories.splice(i,1);changed();render();}},'secondary small danger'));card.append(row);p.append(card);});$('editor').append(p);
}
function pageEditor(){
 const p=panel('تحرير النصوص والصور والروابط');const controls=el('div','editor-toolbar');
 const pageSelect=el('select');for(const [value,label]of Object.entries(pages)){const o=el('option','',label);o.value=value;pageSelect.append(o);}pageSelect.value=selectedPage;
 pageSelect.addEventListener('change',()=>{selectedPage=pageSelect.value;selectedSection='all';searchText='';render();});
 const sections=['all',...new Set(schema.filter(x=>x.page===selectedPage).map(x=>x.section))];const sectionSelect=el('select');for(const name of sections){const o=el('option','',name==='all'?'كل أقسام الصفحة':name);o.value=name;sectionSelect.append(o);}sectionSelect.value=selectedSection;sectionSelect.addEventListener('change',()=>{selectedSection=sectionSelect.value;render();});
 const search=el('input');search.placeholder='بحث في حقول الصفحة';search.value=searchText;search.addEventListener('change',()=>{searchText=search.value;render();});controls.append(pageSelect,sectionSelect,search);p.append(controls,el('p','field-note','تعديل الحقول يغير المحتوى فقط؛ تنسيق الصفحة والقوالب ثابتان. الروابط المكررة يمكن تحديثها من قسم الإعدادات.'));
 const grid=el('div','page-fields');
 for(const entry of schema.filter(x=>x.page===selectedPage&&(selectedSection==='all'||x.section===selectedSection)&&(!searchText||JSON.stringify(x).includes(searchText)||String(content.fields[x.id]).includes(searchText)))){
  const label=entry.section+' — '+entry.label;
  if(entry.type==='image')imageField(grid,label,content.fields[entry.id],v=>content.fields[entry.id]=v);
  else field(grid,label,content.fields[entry.id],v=>content.fields[entry.id]=v,{type:entry.type==='number'?'text':entry.type==='url'?'text':String(content.fields[entry.id]).length>80?'textarea':'text'});
 }
 p.append(grid);
 const visible=content.sections?.[selectedPage];if(visible){const controls=el('div','list-row');controls.append(el('h2','','إظهار أقسام الصفحة'));for(const id of Object.keys(visible))field(controls,id,visible[id],v=>visible[id]=v,{type:'checkbox'});p.append(controls);}
 if(content.typed[selectedPage])field(p,'النصوص المتحركة (سطر لكل عبارة)',content.typed[selectedPage].join('\n'),v=>content.typed[selectedPage]=v.split('\n').filter(Boolean),{type:'textarea',wide:true});
 $('editor').append(p);
}
function settings(){
 const p=panel('إعدادات التواصل والنصوص المشتركة');
 field(p,'رقم واتساب للإرسال الدولي دون +',content.settings.whatsapp,v=>content.settings.whatsapp=v);
 p.append(el('p','field-note','يمكنك أيضًا تحديث الروابط المشتركة في جميع الصفحات مرة واحدة.'));
 const groups=new Map();
 for(const x of schema.filter(x=>['url','image','text'].includes(x.type)&&(x.section==='القائمة'||x.section==='تذييل الصفحة'||x.type==='url'))){const key=content.fields[x.id];if(!key?.trim())continue;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x.id);}
 for(const [value,ids]of groups){if(ids.length<2)continue;field(p,value.trim().slice(0,75)+' ('+ids.length+' موضع)',value,v=>ids.forEach(id=>content.fields[id]=v));}
 $('editor').append(p);
}
function media(){
 const p=panel('مكتبة الصور');const paths=new Set(content.media||[]);
 for(const x of schema.filter(x=>x.type==='image'))paths.add(content.fields[x.id]);
 for(const x of content.projects){paths.add(x.image);paths.add(x.heroImage);x.gallery.forEach(v=>paths.add(v));}
 staged.forEach(x=>paths.add(x.path));const grid=el('div','media-grid');
 for(const v of paths){if(!v)continue;const card=el('div','media-item'),img=el('img');img.alt='صورة من الموقع';img.src=safeImage(v);card.append(img,el('code','',v));card.append(button('نسخ المسار',async()=>{try{await navigator.clipboard.writeText(v);status('تم نسخ المسار.','success');}catch{status('تعذر النسخ. يمكنك تحديد المسار يدويًا.','error');}}));grid.append(card);}
 const uploader=el('input');uploader.type='file';uploader.accept='image/jpeg,image/png,image/webp';uploader.addEventListener('change',async()=>{try{await imageFile(uploader.files[0]);changed();render();}catch(e){status(e.message,'error');}finally{uploader.value='';}});p.append(el('p','field-note','رفع صورة لا يستبدل الصور المستخدمة إلا عند اختيار مسارها في الحقل المطلوب.'),uploader,grid);$('editor').append(p);
}
async function history(){
 const p=panel('سجل التعديلات على GitHub');$('editor').append(p);if(!connected){p.append(el('p','subtle','يتاح سجل النسخ بعد تفعيل الربط.'));return;}
 const ticket=session;
 try{const response=await api('/history');if(ticket!==session||tab!=='history')return;
 for(const c of response.commits){const row=el('div','list-row history-item'),text=el('div');text.append(el('p','',c.description),el('small','',new Date(c.date).toLocaleString('ar-EG')+' · '+c.sha.slice(0,8)));row.append(text,button('استعادة كمسودة',async()=>{if(!confirm('تحميل هذه النسخة كمسودة؟ لن تتغير النسخة المنشورة حتى تضغط نشر.'))return;try{const r=await api('/content?ref='+c.sha);if(ticket!==session||!admin())return;content=r.content;content.media ||= [];content.sections ||= {};revision=r.revision;staged.clear();changed();select('overview');}catch(e){status(e.message,'error');}}));p.append(row);}
 }catch(e){if(ticket===session)p.append(el('p','status error',e.message));}
}
function overview(){
 const p=panel('محتوى الموقع');const grid=el('div','metrics');
 for(const [count,title,section]of [[content.projects.length,'المشروعات','projects'],[content.services.length,'الخدمات','services'],[content.skills.length,'المهارات','skills'],[schema.length,'حقول المحتوى','pages'],[content.faq.length,'الأسئلة الشائعة','faq'],[content.categories.length,'التصنيفات','categories']]){
  const card=el('div','metric');card.append(el('span','',title),el('strong','',count),button('إدارة ←',()=>select(section),'metric-link'));grid.append(card);
 }
 p.append(grid,el('p','field-note','احفظ تصحيحاتك في مسودة، عاينها على القوالب الأصلية، ثم انشرها في GitHub.'));$('editor').append(p);
}
function render(){
 if(!content||!admin())return;$('editor').replaceChildren();$('title').textContent=tabs[tab];
 if(tab==='overview')overview();else if(tab==='projects')projects();else if(tab==='categories')categories();else if(tab==='reviews')reviewsEditor();else if(lists[tab])generic(tab);else if(tab==='pages')pageEditor();else if(tab==='settings')settings();else if(tab==='media')media();else if(tab==='history')history();
}
function select(next){tab=next;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));render();}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.tab)));
function openPreview(path){
 if(!content)return;
 try{sessionStorage.setItem('portfolio-cms-preview',JSON.stringify({content,images:Object.fromEntries([...staged].map(([k,v])=>[k,v.preview]))}));}
 catch{status('حجم صور المسودة كبير للمعاينة؛ قلّل الصور وحاول مجددًا.','error');return;}
 const select=$('previewPage');select.replaceChildren();
 for(const [v,l]of Object.entries(pages)){const o=el('option','',l);o.value=v;select.append(o);}
 for(const x of content.projects){const v=x.legacyPage||'Landing/project.html?id='+encodeURIComponent(x.id),o=el('option','',x.title);o.value=v;select.append(o);}
 select.value=path||selectedPage;showPreview(select.value);$('previewDialog').showModal();
}
function showPreview(path){if(!path)return;const u=new URL('../'+path,location.href);u.searchParams.set('cmsPreview','1');$('previewFrame').src=u.href;}
$('previewPage').addEventListener('change',()=>showPreview($('previewPage').value));
$('closePreview').addEventListener('click',()=>{$('previewDialog').close();});$('previewDialog').addEventListener('close',()=>{$('previewFrame').src='about:blank';sessionStorage.removeItem('portfolio-cms-preview');});
$('preview').addEventListener('click',()=>openPreview());
$('reload').addEventListener('click',load);
$('publish').addEventListener('click',async()=>{
 if(!connected||!dirty||busy||!admin()||!confirm('نشر التغييرات والصور إلى GitHub؟ سيبدأ تحديث الموقع تلقائيًا.'))return;
 const ticket=session;busy=true;updateButtons();status('جاري رفع التعديلات إلى GitHub…');
 try{const r=await api('/publish',{revision,content,images:[...staged.values()].map(({path,base64})=>({path,base64}))});if(ticket!==session)return;revision=r.revision;staged.clear();dirty=false;status('تم حفظ التعديلات في GitHub. انتظر اكتمال نشر GitHub Pages.','success');}
 catch(e){if(ticket===session)status('تعذر النشر: '+e.message,'error');}
 finally{if(ticket===session){busy=false;updateButtons();}}
});
$('login').addEventListener('submit',async e=>{e.preventDefault();if(!auth||$('loginButton').disabled)return;enableLogin(false,'جاري الدخول…');loginStatus('');try{await sdk.setPersistence(auth,sdk.browserSessionPersistence);await sdk.signInWithEmailAndPassword(auth,$('email').value.trim(),$('password').value);}catch{loginStatus('تعذر تسجيل الدخول. تحقق من بياناتك.','error');}finally{$('password').value='';enableLogin(true);}});
$('logout').addEventListener('click',async()=>{if(dirty&&!confirm('لديك تغييرات غير منشورة. تسجيل الخروج؟'))return;try{await sdk.signOut(auth);clear();loginStatus('تم تسجيل الخروج.','success');enableLogin(true);}catch{status('تعذر تسجيل الخروج.','error');}});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
async function init(){try{const [app,a]=await Promise.all([import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js')]);sdk=a;auth=a.getAuth(app.initializeApp(firebaseConfig));a.onAuthStateChanged(auth,async user=>{clear();if(user?.uid===ADMIN_UID){$('loginView').hidden=true;$('panel').hidden=false;await load();}else if(user){try{await a.signOut(auth);}catch{}enableLogin(true);loginStatus('هذا الحساب غير مصرح له بالدخول.','error');}else enableLogin(true);},()=>{clear();enableLogin(false,'غير متاح');loginStatus('تعذر التحقق من الجلسة. أعد تحميل الصفحة.','error');});}catch{enableLogin(false,'غير متاح');loginStatus('تعذر الاتصال بخدمة تسجيل الدخول. تحقق من الإنترنت.','error');}}
init();
