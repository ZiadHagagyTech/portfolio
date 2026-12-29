import {setupAppCheck} from '../assets/firebase-security.js';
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
const $ = id => document.getElementById(id);
const form = $('login');
let auth, db, api, currentSession = 0, selected = 'all', records = [], loading = false, unreadOnly=false, readMap={};
const labels = {all:'نظرة عامة', messages:'رسائل التواصل', feedback:'التقييمات'};
const setStatus = (element, message = '', type = '') => {
  element.textContent = message;
  element.className = 'status' + (element.id === 'status' ? ' dashboard-status' : '') + (type ? ' ' + type : '');
};
function formEnabled(enabled, text = 'تسجيل الدخول') {
  for (const id of ['email','password','loginButton']) $(id).disabled = !enabled;
  $('loginButton').textContent = text;
}
const isAdmin = () => auth?.currentUser?.uid === ADMIN_UID;
function resetPrivateView() {
  currentSession++;
  records = [];readMap={};unreadOnly=false;$('unreadOnly').checked=false;$('unreadCount').textContent='—';
  loading = false;
  $('records').replaceChildren();
  $('search').value = '';
  $('adminEmail').textContent = '';
  $('messageCount').textContent = $('feedbackCount').textContent = $('averageRating').textContent = '—';
  $('navMessages').textContent = $('navFeedback').textContent = '0';
  $('resultsCount').textContent = '';
  setStatus($('status'));
  $('panel').hidden = true;
  $('loginView').hidden = false;
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!auth || !api || $('loginButton').disabled) return;
  formEnabled(false, 'جاري تسجيل الدخول…');
  setStatus($('loginStatus'));
  try {
    await api.setPersistence(auth, api.browserSessionPersistence);
    await api.signInWithEmailAndPassword(auth, $('email').value.trim(), $('password').value);
  } catch (err) {
    setStatus($('loginStatus'), err?.code === 'auth/too-many-requests' ? 'محاولات كثيرة. حاول لاحقًا.' : 'تعذر تسجيل الدخول. تحقق من بياناتك والاتصال بالإنترنت.', 'error');
  } finally {
    $('password').value = '';
    formEnabled(true);
  }
});
function formatDate(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'تاريخ الإرسال غير متوفر';
  try { return new Intl.DateTimeFormat('ar-EG', {timeZone:'Africa/Cairo',dateStyle:'medium',timeStyle:'medium'}).format(new Date(value)); }
  catch { return 'تاريخ الإرسال غير متوفر'; }
}
function collect(path, snapshot) {
  const result = [];
  snapshot.forEach(child => {
    const value = child.val();
    if (!value || typeof value !== 'object') return;
    if (typeof value.name === 'string') {
      const {submissions, ...legacy} = value;
      result.push({path, groupKey:child.key, submissionId:null, record:legacy});
    }
    if (value.submissions && typeof value.submissions === 'object') {
      for (const [submissionId, record] of Object.entries(value.submissions)) {
        if (record && typeof record === 'object') result.push({path, groupKey:child.key, submissionId, record});
      }
    }
  });
  return result;
}
function element(tag, className, value) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (value !== undefined) el.textContent = String(value);
  return el;
}
function metaPath(e){return 'adminRead/messages/'+e.groupKey+(e.submissionId===null?'/legacy':'/submissions/'+e.submissionId);}
function isRead(e){const g=readMap[e.groupKey];return e.submissionId===null?g?.legacy===true:g?.submissions?.[e.submissionId]===true;}
async function ratingId(e){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([e.groupKey,e.submissionId])));return 'rating-'+Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');}
function renderCard(entry) {
  const {path, groupKey, submissionId, record} = entry;
  const card = element('article','record'), header = element('div','record-header');
  const nameBlock = element('div');
  nameBlock.append(element('h3','record-name', record.name || groupKey),element('p','record-date',formatDate(record.sentAt)));
  header.append(nameBlock,element('span','record-type' + (path === 'feedback' ? ' feedback' : ''),path === 'messages' ? 'رسالة تواصل' : 'تقييم'));
  card.append(header);
  const details = element('div','record-details');
  if (record.phone) { const d = element('span','',record.phone); d.dir='ltr'; details.append(d); }
  if (record.email && record.email !== 'غير متوفر') { const d = element('span','',record.email); d.dir='ltr'; details.append(d); }
  if(path === 'feedback') {
    const rating = Number(record.rating);
    if (Number.isInteger(rating) && rating>=1 && rating<=5) {
      const stars = element('span','stars','★'.repeat(rating)+'☆'.repeat(5-rating)); stars.setAttribute('aria-label',rating+' من 5'); details.append(stars,element('span','',rating+' / 5'));
    } else details.append(element('span','','تقييم غير صالح'));
    if(record.recommend) details.append(element('span','','التوصية: '+(record.recommend==='yes'?'نعم':record.recommend==='no'?'لا':record.recommend)));
  }
  if (details.childElementCount) card.append(details);
  card.append(element('p','record-text',path==='messages' ? (record.message || 'لا يوجد نص') : (record.comment || 'لا يوجد تعليق')));
  const footer=element('div','record-footer');
  const remove=element('button','delete','حذف السجل');remove.type='button';
  remove.addEventListener('click',async()=>{
    if (!isAdmin() || !confirm('هل تريد حذف هذا السجل فقط؟ لا يمكن التراجع عن الحذف.')) return;
    const activeSession=currentSession;
    remove.disabled=true;
    try {
      const base=path+'/'+groupKey;
      if (submissionId!==null) await api.remove(api.ref(db,base+'/submissions/'+submissionId));
      else {
        const fields=Object.keys(record).filter(k=>k!=='submissions');
        await api.update(api.ref(db,base),Object.fromEntries(fields.map(field=>[field,null])));
      }
      if (activeSession===currentSession && isAdmin()) await load();
    } catch { if (activeSession===currentSession && isAdmin()) setStatus($('status'),'تعذر حذف السجل.','error'); }
    finally { remove.disabled=false; }
  });
  if(path==='feedback'&&typeof record.name==='string'&&typeof record.comment==='string'){
    const publish=element('button','secondary small','إضافة للرئيسية كمسودة');publish.type='button';
    publish.addEventListener('click',()=>{
      if(!isAdmin()||!confirm('هل لديك إذن من العميل لنشر اسمه وتعليقه؟ لن تُنشر بيانات الهاتف أو البريد.'))return;
      try{sessionStorage.setItem('portfolio-review-import',JSON.stringify({name:record.name,quote:record.comment}));location.href='index.html';}catch{setStatus($('status'),'تعذر نقل التقييم.','error');}
    });footer.append(publish);
  }
  if(path==='messages'){const read=isRead(entry);card.classList.toggle('unread-record',!read);header.append(element('span','read-state',read?'مقروءة':'غير مقروءة'));const mark=element('button','secondary small',read?'تحديد كغير مقروءة':'تحديد كمقروءة');mark.type='button';mark.addEventListener('click',async()=>{if(!isAdmin())return;const ticket=currentSession;mark.disabled=true;try{await api.set(api.ref(db,metaPath(entry)),read?null:true);if(ticket===currentSession&&isAdmin())await load();}catch{setStatus($('status'),'تعذر تحديث حالة القراءة.','error');}finally{mark.disabled=false;}});footer.append(mark);}
  if(path==='feedback'&&typeof record.name==='string'&&/^[1-5]$/.test(String(record.rating))){for(const [remove,label]of [[false,'عرض في صفحة التقييم'],[true,'إخفاء من صفحة التقييم']]){const b=element('button','secondary small',label);b.type='button';b.addEventListener('click',async()=>{if(!isAdmin()||(!remove&&!confirm('هل وافق العميل على عرض اسمه ونجومه فقط للزوار؟')))return;const id=await ratingId(entry);sessionStorage.setItem('portfolio-rating-action',JSON.stringify({id,remove,name:record.name,rating:Number(record.rating)}));location.href='index.html';});footer.append(b);}}
  footer.append(remove);card.append(footer);return card;
}
function render() {
  if (!isAdmin()) return;
  const messages=records.filter(x=>x.path==='messages'), feedback=records.filter(x=>x.path==='feedback');
  const ratings=feedback.map(x=>Number(x.record.rating)).filter(x=>Number.isInteger(x)&&x>=1&&x<=5);
  $('messageCount').textContent=messages.length;const unread=messages.filter(x=>!isRead(x)).length;$('unreadCount').textContent=$('navMessages').textContent=unread;
  $('feedbackCount').textContent=$('navFeedback').textContent=feedback.length;
  $('averageRating').textContent=ratings.length?(ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1):'—';
  const query=$('search').value.trim().toLowerCase();
  const visible=records.filter(x=>(selected==='all'||x.path===selected)&&(!unreadOnly||x.path==='messages'&&!isRead(x))&&(!query||[x.record.name,x.record.email,x.record.phone,x.record.message,x.record.comment].some(v=>String(v||'').toLowerCase().includes(query))));
  $('resultsCount').textContent=visible.length+' سجل';
  $('records').replaceChildren();
  if (!visible.length) $('records').append(element('p','empty',query?'لا توجد نتائج مطابقة.':'لا توجد سجلات لعرضها.'));
  else for (const entry of visible) $('records').append(renderCard(entry));
}
function selectSection(section) {
  if (!(section in labels)) return;
  selected=section;$('sectionTitle').textContent=labels[section];
  $('recordsTitle').textContent=section==='all'?'كل الرسائل والتقييمات':labels[section];
  document.querySelectorAll('.nav-button').forEach(btn=>{const active=btn.dataset.section===section;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));});
  render();
}
document.querySelectorAll('[data-section]').forEach(btn=>btn.addEventListener('click',()=>selectSection(btn.dataset.section)));
$('search').addEventListener('input',render);$('unreadOnly').addEventListener('change',()=>{unreadOnly=$('unreadOnly').checked;render();});
async function load() {
  if (!isAdmin() || loading) return;
  const session=currentSession;loading=true;$('refresh').disabled=true;
  setStatus($('status'),'جاري تحميل البيانات…');
  try {
    const [messages,feedback,reads]=await Promise.all(['messages','feedback','adminRead/messages'].map(path=>api.get(api.ref(db,path))));
    if (session!==currentSession || !isAdmin()) return;
    readMap=reads.val()||{};records=[...collect('messages',messages),...collect('feedback',feedback)].sort((a,b)=>(Number(b.record.sentAt)||0)-(Number(a.record.sentAt)||0));
    render();setStatus($('status'),'تم تحديث البيانات.','success');
  } catch { if(session===currentSession && isAdmin())setStatus($('status'),'تعذر تحميل البيانات. تحقق من الاتصال والصلاحيات.','error'); }
  finally { if(session===currentSession){loading=false;$('refresh').disabled=false;} }
}
$('refresh').addEventListener('click',load);
$('logout').addEventListener('click',async()=>{
  try {await api.signOut(auth);resetPrivateView();formEnabled(true);setStatus($('loginStatus'),'تم تسجيل الخروج.','success');}
  catch {setStatus($('status'),'تعذر تسجيل الخروج. حاول مرة أخرى.','error');}
});
async function init() {
  try {
    const [appSdk,authSdk,dbSdk]=await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.6.0/firebase-database.js')
    ]);
    api={...authSdk,...dbSdk};
    const app=appSdk.initializeApp(firebaseConfig);await setupAppCheck(app);auth=api.getAuth(app);db=api.getDatabase(app);
    api.onAuthStateChanged(auth,async user=>{
      resetPrivateView();
      if(user?.uid===ADMIN_UID){
        $('loginView').hidden=true;$('panel').hidden=false;
        $('adminEmail').textContent=user.email||'';
        $('refresh').disabled=false;
        selectSection(location.hash==='#feedback'?'feedback':location.hash==='#messages'?'messages':'all');await load();
      } else if(user) {
        try {await api.signOut(auth);} catch {}
        formEnabled(true);setStatus($('loginStatus'),'هذا الحساب غير مصرح له بالدخول.','error');
      } else formEnabled(true);
    },()=>{resetPrivateView();formEnabled(false,'غير متاح');setStatus($('loginStatus'),'تعذر التحقق من الجلسة. أعد تحميل الصفحة.','error');});
  } catch {
    formEnabled(false,'غير متاح');setStatus($('loginStatus'),'تعذر الاتصال بخدمة تسجيل الدخول. تحقق من الإنترنت ثم أعد تحميل الصفحة.','error');
  }
}
init();
