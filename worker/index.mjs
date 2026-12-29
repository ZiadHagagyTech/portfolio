// Deploy this Worker separately. Never put GITHUB_TOKEN in a public repository.
const AUTH_ISSUER='https://securetoken.google.com/';
const JWK_URL='https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let keyCache={keys:[],until:0};
const fail=(status,message)=>Object.assign(new Error(message),{status});
const decode64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const jsonPart=s=>JSON.parse(new TextDecoder().decode(decode64(s)));
async function verifyFirebase(token,env){
  if(!token||token.length>8192)throw fail(401,'Authentication required');
  const parts=token.split('.');if(parts.length!==3)throw fail(401,'Invalid token');
  let header,claims;try{header=jsonPart(parts[0]);claims=jsonPart(parts[1]);}catch{throw fail(401,'Invalid token');}
  const now=Math.floor(Date.now()/1000);
  if(header.alg!=='RS256'||typeof header.kid!=='string'||claims.aud!==env.FIREBASE_PROJECT||claims.iss!==AUTH_ISSUER+env.FIREBASE_PROJECT||claims.sub!==env.ADMIN_UID||!Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+30||!Number.isFinite(claims.auth_time)||claims.auth_time>now+30)throw fail(403,'Not authorized');
  if(Date.now()>keyCache.until||!keyCache.keys.some(k=>k.kid===header.kid)){
    const res=await fetch(JWK_URL);if(!res.ok)throw fail(503,'Authentication verification unavailable');
    const body=await res.json();const age=Number(/max-age=(\d+)/.exec(res.headers.get('cache-control')||'')?.[1]||300);
    keyCache={keys:body.keys||[],until:Date.now()+Math.min(age,3600)*1000};
  }
  const jwk=keyCache.keys.find(k=>k.kid===header.kid&&k.kty==='RSA');if(!jwk)throw fail(401,'Invalid signature key');
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const valid=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode64(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
  if(!valid)throw fail(401,'Invalid signature');
}
const text=(x,n=4000)=>typeof x==='string'&&x.length<=n;
const array=(x,n)=>Array.isArray(x)&&x.length<=n;
const url=(v,{image=false,empty=false}={})=>{
  if(empty&&v==='')return true;
  if(!text(v,600)||!v||/[\u0000-\u001f\u007f\\]/.test(v))return false;
  if(v.startsWith('https://')){try{const u=new URL(v);return !!u.hostname&&!u.username&&!u.password;}catch{return false;}}
  if(!image&&/^(mailto:|tel:|#)/.test(v))return true;
  return !v.startsWith('/')&&!v.startsWith('//')&&!v.includes(':')&&!v.split('/').includes('..');
};
const fa=v=>text(v,100)&&/^(?:fa[sbr]?|fa-[a-z0-9-]+)(?: (?:fa[sbr]?|fa-[a-z0-9-]+))*$/.test(v);
const bi=v=>text(v,100)&&/^bi bi-[a-z0-9-]+$/.test(v);
function validate(data,schema){
  const bad=()=>{throw fail(400,'Invalid content fields');};
  if(!data||data.version!==1||!data.fields||!data.settings||!data.typed||!array(data.projects,100)||!array(data.categories,50)||!array(data.services,100)||!array(data.skills,100)||!array(data.faq,100))bad();
  if(Object.keys(data.fields).length!==schema.length)bad();
  for(const field of schema){
    const v=data.fields[field.id];
    if(!text(v,10000))bad();
    if(field.type==='url'&&!url(v))bad();if(field.type==='image'&&!url(v,{image:true}))bad();
    if(field.type==='number'&&!/^\d{1,8}$/.test(v))bad();
  }
  const catIds=new Set();
  for(const c of data.categories){if(!c||!text(c.id,60)||!c.id||c.id==='all'||catIds.has(c.id)||!text(c.label,80)||!c.label.trim())bad();catIds.add(c.id);}
  const ids=new Set();
  for(const p of data.projects){
    if(!p||!/^project-[a-zA-Z0-9-]{1,80}$/.test(p.id)||ids.has(p.id)||!text(p.title,180)||!p.title.trim()||!text(p.description,4000)||!catIds.has(p.category)||!url(p.image,{image:true})||!url(p.heroImage,{image:true})||!text(p.detailTitle,180)||!text(p.detailDescription,12000)||!(p.visit===''||url(p.visit)&&p.visit.startsWith('https://'))||!array(p.pills,15)||!array(p.features,30)||!array(p.gallery,40)||typeof p.published!=='boolean'||typeof p.featured!=='boolean'||!Number.isInteger(p.featuredOrder)||p.featuredOrder<0||p.featuredOrder>1000||!/^$|^Landing\/landing[12356]\.html$/.test(p.legacyPage))bad();
    if(p.pills.some(x=>!x||!text(x.text,150)||!bi(x.icon))||p.features.some(x=>!x||!text(x.title,180)||!text(x.description,4000)||!bi(x.icon))||p.gallery.some(x=>!url(x,{image:true})))bad();
    ids.add(p.id);
  }
  for(const s of data.services)if(!s||!text(s.title,180)||!text(s.description,4000)||!fa(s.icon))bad();
  for(const s of data.skills)if(!s||!text(s.title,180)||!Number.isInteger(s.percent)||s.percent<0||s.percent>100||!fa(s.icon))bad();
  for(const f of data.faq)if(!f||!text(f.question,500)||!text(f.answer,5000))bad();
  for(const page of ['index.html','about.html','projects.html','services.html','contact.html'])if(data.typed[page]!==undefined&&(!array(data.typed[page],20)||data.typed[page].some(v=>!text(v,150))))bad();
  if(!/^\d{8,15}$/.test(data.settings.whatsapp))bad();
  if(!data.reviews||Object.keys(data.reviews).length!==2||['index.html','services.html'].some(page=>!array(data.reviews[page],100)||data.reviews[page].some(x=>!x||!text(x.name,120)||!text(x.role,180)||!text(x.quote,5000))))bad();
  if(data.ratings!==undefined&&(!array(data.ratings,100)||data.ratings.some(x=>!x||!/^rating-[a-f0-9]{64}$/.test(x.id)||!text(x.name,120)||!x.name.trim()||!Number.isInteger(x.rating)||x.rating<1||x.rating>5||Object.keys(x).some(k=>!['id','name','rating'].includes(k)))||new Set(data.ratings.map(x=>x.id)).size!==data.ratings.length))bad();
  if(!array(data.media,1500)||data.media.some(v=>!url(v,{image:true})))bad();
  if(!data.sections||typeof data.sections!=='object'||Object.keys(data.sections).some(k=>!['index.html','about.html','projects.html','services.html','contact.html','evaluation.html'].includes(k)))bad();
  for(const sections of Object.values(data.sections))if(!sections||typeof sections!=='object'||Object.keys(sections).length>50||Object.values(sections).some(v=>typeof v!=='boolean'))bad();
  if(new TextEncoder().encode(JSON.stringify(data)).length>850000)throw fail(400,'Content exceeds the size limit');
  return data;
}
function validateImage(im){
  if(!im||!/^img\/uploads\/[a-z0-9-]{10,100}\.(jpg|png|webp)$/.test(im.path)||!text(im.base64,1500000)||im.base64.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(im.base64))throw fail(400,'Invalid upload');
  const head=decode64(im.base64.slice(0,24));
  const ext=im.path.split('.').pop();
  const ok=ext==='jpg'?head[0]===255&&head[1]===216&&head[2]===255:ext==='png'?head[0]===137&&head[1]===80&&head[2]===78&&head[3]===71:head[0]===82&&head[1]===73&&head[2]===70&&head[3]===70&&head[8]===87&&head[9]===69&&head[10]===66&&head[11]===80;
  if(!ok)throw fail(400,'Invalid image format');
}
function wrapped(data){return 'window.PORTFOLIO_CONTENT = '+JSON.stringify(data).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+';\n';}
function github(env){
  if(!/^[A-Za-z0-9_.-]+$/.test(env.GITHUB_OWNER||'')||!/^[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPO||'')||!/^[A-Za-z0-9_.-]+$/.test(env.GITHUB_BRANCH||'')||!env.GITHUB_TOKEN)throw fail(503,'GitHub connection not configured');
  return async(path,method='GET',body)=>{
    const res=await fetch('https://api.github.com/repos/'+env.GITHUB_OWNER+'/'+env.GITHUB_REPO+path,{
      method,headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json','User-Agent':'portfolio-admin-worker','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined
    });
    if(!res.ok)throw fail(res.status===409||res.status===422?409:502,'GitHub request failed ('+res.status+')');
    return res.json();
  };
}
async function head(gh,env){return (await gh('/git/ref/heads/'+encodeURIComponent(env.GITHUB_BRANCH))).object.sha;}
async function file(gh,path,ref){const v=await gh('/contents/'+path+'?ref='+encodeURIComponent(ref));return JSON.parse(new TextDecoder().decode(decode64(v.content.replace(/\s/g,''))));}
const json=(v,status,origin)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':origin,'Vary':'Origin'}});
export default {async fetch(request,env){
  const origin=request.headers.get('Origin')||'';
  const origins=String(env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if(!origins.includes(origin))return new Response('Origin not allowed',{status:403});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Vary':'Origin','Access-Control-Max-Age':'600'}});
  try{
    await verifyFirebase(request.headers.get('Authorization')?.replace(/^Bearer /,''),env);
    const gh=github(env),u=new URL(request.url);
    if(request.method==='GET'&&u.pathname==='/content'){
      const revision=await head(gh,env);const ref=u.searchParams.get('ref')||revision;
      if(!/^[0-9a-f]{40}$/.test(ref))throw fail(400,'Invalid revision');
      return json({revision,content:await file(gh,'data/cms.json',ref)},200,origin);
    }
    if(request.method==='GET'&&u.pathname==='/history'){
      const commits=await gh('/commits?path=data%2Fcms.json&sha='+encodeURIComponent(env.GITHUB_BRANCH)+'&per_page=30');
      return json({commits:commits.map(x=>({sha:x.sha,description:x.commit.message,date:x.commit.author.date}))},200,origin);
    }
    if(request.method==='POST'&&u.pathname==='/publish'){
      if(!request.headers.get('content-type')?.includes('application/json'))throw fail(415,'JSON required');
      const size=Number(request.headers.get('content-length')||0);if(size>5500000)throw fail(413,'Upload too large');
      const raw=await request.text();if(raw.length>5500000)throw fail(413,'Upload too large');
      let body;try{body=JSON.parse(raw);}catch{throw fail(400,'Invalid JSON');}
      const revision=await head(gh,env);
      if(body.revision!==revision)throw fail(409,'Repository changed; reload before editing');
      const schema=await file(gh,'data/cms-schema.json',revision);const data=validate(body.content,schema);
      const images=body.images||[];if(!array(images,8))throw fail(400,'Maximum 8 image uploads per publish');
      const paths=new Set();for(const im of images){validateImage(im);if(paths.has(im.path))throw fail(400,'Duplicate upload path');paths.add(im.path);}
      const commit=await gh('/git/commits/'+revision);
      /** @type {Array<{path:string,mode:string,type:string,content?:string,sha?:string}>} */
      const tree=[
        {path:'data/cms.json',mode:'100644',type:'blob',content:JSON.stringify(data,null,2)+'\n'},
        {path:'data/cms-data.js',mode:'100644',type:'blob',content:wrapped(data)}
      ];
      for(const im of images){
        const blob=await gh('/git/blobs','POST',{content:im.base64,encoding:'base64'});
        tree.push({path:im.path,mode:'100644',type:'blob',sha:blob.sha});
      }
      const createdTree=await gh('/git/trees','POST',{base_tree:commit.tree.sha,tree});
      const createdCommit=await gh('/git/commits','POST',{message:'Update portfolio content from admin',tree:createdTree.sha,parents:[revision]});
      await gh('/git/refs/heads/'+encodeURIComponent(env.GITHUB_BRANCH),'PATCH',{sha:createdCommit.sha,force:false});
      return json({revision:createdCommit.sha},200,origin);
    }
    return json({error:'Not found'},404,origin);
  }catch(err){return json({error:err.status?err.message:'Unexpected server error'},err.status||500,origin);}
}};
export {validate,validateImage,wrapped,verifyFirebase};
