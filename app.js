const C = window.CONFIG;
const EX = [
 {id:"leg-extension",en:"Leg Extension",ar:"تمديد الأرجل – جهاز الفخذ الأمامي",img:"01_Leg_Extension",x:86,
  muscles:"عضلات الفخذ الأمامية",how:["اضبطي المسند بحيث تكون ركبتك على محاذاة محور الجهاز، والوسادة فوق الكاحل.","امسكي المقابض وخلي ظهرك على المسند.","مدي رجلينك بهدوء بدون ما تقفلين الركبة بقوة.","نزليها ببطء وتحكم."]},
 {id:"leg-curl",en:"Leg Curl",ar:"ثني الأرجل",img:"02_Leg_Curl",x:82,
  muscles:"عضلات الفخذ الخلفية",how:["انسدحي والركبة على محاذاة محور الجهاز، والوسادة فوق الكعب من الخلف.","ثبتي حوضك على المقعد وامسكي المقابض.","اثني ركبك وقربي الوسادة لمؤخرتك.","رجعيها ببطء بدون ما ترتخي مرة وحدة."]},
 {id:"hip-abduction",en:"Hip Abduction",ar:"فتح الورك",img:"03_Hip_Abduction",x:90,
  muscles:"عضلات المؤخرة الجانبية",how:["اجلسي وظهرك على المسند والوسائد من خارج الركب.","ادفعي رجلينك للخارج بهدوء.","وقفي لحظة عند أوسع نقطة مريحة.","رجعي ببطء بدون ما تخبط الأوزان."]},
 {id:"hip-adduction",en:"Hip Adduction",ar:"ضم الأرجل",img:"04_Hip_Adduction",x:86,
  muscles:"عضلات الفخذ الداخلية",how:["اجلسي والوسائد من داخل الركب، وابدئي بفتحة مريحة.","ضمي رجلينك بهدوء.","وقفي لحظة وأنتِ ضامة.","افتحي ببطء وتحكم."]},
 {id:"seated-calf-raise",en:"Seated Calf Raise",ar:"رفع السمانة جالس",img:"05_Seated_Calf_Raise",x:82,
  muscles:"عضلات السمانة",how:["حطي مقدمة قدمك على المنصة والوسادة فوق الفخذ قرب الركبة.","نزلي الكعب لين تحسين بتمدد مريح.","ارفعي الكعب لأعلى نقطة ووقفي لحظة.","نزلي ببطء."]}
];
const WARM = "احماء للعضلات العبي لين تحسي بحراره بعضلاتك لاتكثري عشان ماتجهدي نفسك طاقتك خليها للتمارين";
const url = s => "https://kardiodigital.com/en/exercises/" + s + "/";
const cloud = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
const db = cloud && window.supabase ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;
// Public profile mode: browser storage is isolated per selected profile; Supabase stores a shared snapshot.
const rawGet = Storage.prototype.getItem, rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
const PROFILE_KEYS = ["ruby:custom", "ruby:activeCustomSession", "ruby:customHistory", "legday:"];
const scopedKey = k => activeProfile && PROFILE_KEYS.some(x => k.startsWith(x)) ? `profile:${activeProfile.id}:${k}` : k;
Storage.prototype.getItem = function(k){ return rawGet.call(this, scopedKey(String(k))); };
Storage.prototype.setItem = function(k,v){ rawSet.call(this, scopedKey(String(k)), String(v)); if(activeProfile && PROFILE_KEYS.some(x=>String(k).startsWith(x))) queueProfileSync(); };
Storage.prototype.removeItem = function(k){ rawRemove.call(this, scopedKey(String(k))); if(activeProfile && PROFILE_KEYS.some(x=>String(k).startsWith(x))) queueProfileSync(); };
function profileSnapshot(){ const out={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(`profile:${activeProfile.id}:`))out[k.slice((`profile:${activeProfile.id}:`).length)]=rawGet.call(localStorage,k);} return out; }
const imageUrlCache = new Map();
async function cloudifyImages(value){
  if(typeof value === "string" && value.startsWith("data:image/")){
    if(imageUrlCache.has(value))return imageUrlCache.get(value);
    const match=value.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/); if(!match)return value;
    const mime=match[1], bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));
    const ext=mime.split("/")[1].replace("jpeg","jpg"); const path=`${activeProfile.id}/${crypto.randomUUID()}.${ext}`;
    const {error}=await db.storage.from("exercise-images").upload(path,bytes,{contentType:mime,upsert:false}); if(error)throw error;
    const {data}=db.storage.from("exercise-images").getPublicUrl(path); imageUrlCache.set(value,data.publicUrl); return data.publicUrl;
  }
  if(Array.isArray(value))return Promise.all(value.map(cloudifyImages));
  if(value && typeof value === "object"){const out={};for(const [k,v] of Object.entries(value))out[k]=await cloudifyImages(v);return out;}
  return value;
}
function queueProfileSync(){ if(!db||!activeProfile)return; clearTimeout(profileSyncTimer); profileSyncTimer=setTimeout(syncProfile,900); }
async function syncProfile(){ if(!db||!activeProfile)return; try{const snapshot=await cloudifyImages(profileSnapshot()); const {error}=await db.from("profile_state").upsert({profile_id:activeProfile.id,data:snapshot,updated_at:new Date().toISOString()},{onConflict:"profile_id"}); if(error)throw error; const st=$("status"); if(st)st.textContent="متزامن ✓";}catch(e){const st=$("status");if(st)st.textContent="تعذر المزامنة؛ البيانات محفوظة على هذا الجهاز. "+e.message;} }
async function refreshProfiles(){ if(!db){profiles=[];return;} const {data,error}=await db.from("profiles").select("id,name,created_at").order("created_at"); if(error)throw error; profiles=data||[]; }
async function chooseProfile(profile){
  activeProfile=profile; localStorage.setItem("ruby:activeProfile",profile.id);
  // Enter the profile even if its shared-state table is not ready; never trap the user on this screen.
  let cloudLoadError = null;
  if(db){
    try {
      const {data,error}=await db.from("profile_state").select("data").eq("profile_id",profile.id).maybeSingle();
      if(error) throw error;
      if(data?.data){for(const [k,v] of Object.entries(data.data))rawSet.call(localStorage,`profile:${profile.id}:${k}`,v);}
      else {
        const legacy=["legday:trial","ruby:custom","ruby:activeCustomSession","ruby:customHistory","legday:rest"];
        for(const k of legacy){const v=rawGet.call(localStorage,k);if(v!==null)rawSet.call(localStorage,`profile:${profile.id}:${k.startsWith("legday:trial")?`legday:${profile.id}`:k}`,v);}
        await syncProfile();
      }
    } catch(e) { cloudLoadError=e; }
  }
  sessions=readLocal(); await load(); go("home");
  if(cloudLoadError) { notice="دخلنا الملف، لكن تعذرت قراءة بياناته المشتركة: "+cloudLoadError.message+". تأكد من تشغيل ملف supabase-public-profiles.sql في Supabase."; alert(notice); }
}
async function createProfile(name){ name=name.trim(); if(!name)return; if(!db){alert("فعّلي إعدادات Supabase أولاً حتى تظهر الملفات على كل الأجهزة.");return;}
  const {data,error}=await db.from("profiles").insert({name}).select("id,name,created_at").single(); if(error){alert("تعذر إنشاء الملف: "+error.message);return;} profiles.push(data); await chooseProfile(data);
}
async function removeProfile(profile){ if(!confirm(`حذف ملف «${profile.name}» مع كل بياناته نهائيًا؟`))return; const {error}=await db.from("profiles").delete().eq("id",profile.id); if(error){alert("تعذر الحذف: "+error.message);return;} profiles=profiles.filter(x=>x.id!==profile.id); if(activeProfile?.id===profile.id){activeProfile=null;sessions=[];page="profiles";} render(); }


let activeProfile = null, profiles = [], profileSyncTimer = null, sessions = [], customActive = null, customRunId = null, editingRunId = null, page = "welcome", view = null, rest = null, warmEnd = null, audio = null, notice = "";
const CUSTOM_SESSION_KEY = "ruby:activeCustomSession";
const CUSTOM_HISTORY_KEY = "ruby:customHistory";
function getCustomSession(){ try{return JSON.parse(localStorage.getItem(CUSTOM_SESSION_KEY)||"null");}catch{return null;} }
function putCustomSession(v){ localStorage.setItem(CUSTOM_SESSION_KEY, JSON.stringify(v)); }
function ensureCustomSession(){ let s=getCustomSession(); if(!s || s.ended){ s={id:"cs-"+Date.now(),started:Date.now(),ended:null,exercises:[]}; putCustomSession(s); } return s; }
function saveCustomHistory(){ const s=getCustomSession(); if(!s)return false; if(!s.exercises.length){ alert("أضيفي تمرينًا واحدًا على الأقل قبل إنهاء الجلسة."); return false; }
  s.ended=Date.now(); const hist=JSON.parse(localStorage.getItem(CUSTOM_HISTORY_KEY)||"[]"); hist.push(s); localStorage.setItem(CUSTOM_HISTORY_KEY,JSON.stringify(hist)); localStorage.removeItem(CUSTOM_SESSION_KEY); notice="تم إنهاء جلسة Custom وحفظها في السجل ✓"; go("history"); return true; }
function deleteLegSession(id){
  const target=sessions.find(x=>x.id===id); if(!target)return;
  if(!confirm("هل أنتِ متأكدة من حذف هذه الجلسة نهائيًا؟"))return;
  sessions=sessions.filter(x=>x.id!==id); writeLocal();
  queueProfileSync();
  notice="تم حذف الجلسة من السجل ✓"; if(view===id)view=null; render();
}
function deleteCustomSession(id){
  if(!confirm("هل أنتِ متأكدة من حذف جلسة Custom هذه نهائيًا؟"))return;
  const hist=(()=>{try{return JSON.parse(localStorage.getItem(CUSTOM_HISTORY_KEY)||"[]");}catch{return [];}})();
  localStorage.setItem(CUSTOM_HISTORY_KEY,JSON.stringify(hist.filter(x=>x.id!==id)));
  notice="تم حذف جلسة Custom من السجل ✓"; render();
}


const $ = id => document.getElementById(id);
function h(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) k in n && k !== "list" ? n[k] = v : n.setAttribute(k, v);
  n.append(...kids.flat().filter(k => k !== null && k !== false && k !== undefined));
  return n;
}
const btn = (text, onclick, cls = "", disabled = false) => h("button", {type:"button", textContent:text, onclick, className:cls, disabled});
const card = (...k) => h("section", {className:"card"}, ...k);
const p = (t, c = "") => h("p", {textContent:t, className:c});

/* ---------- الحفظ: نسخة على الجهاز فوراً، ثم Supabase ---------- */
const key = () => "legday:" + (activeProfile ? activeProfile.id : "trial");
const readLocal = () => { try { return JSON.parse(localStorage.getItem(key())) || []; } catch { return []; } };
function writeLocal() { try { localStorage.setItem(key(), JSON.stringify(sessions)); } catch { $("status").textContent = "تعذر الحفظ على الجهاز"; } }
let syncing = false;
async function sync() { if(!activeProfile){const st=$("status");if(st)st.textContent="";return;} if(syncing)return; syncing=true; try{await syncProfile();}finally{syncing=false;} }
function save(s) { s.updated=Date.now(); s.dirty=true; writeLocal(); queueProfileSync(); }
async function load() { sessions=readLocal(); sessions.sort((a,b)=>a.started-b.started); writeLocal(); if(activeProfile)queueProfileSync(); }
setInterval(sync,10000); addEventListener("online",sync);

/* ---------- الجلسة ---------- */
const current = () => [...sessions].reverse().find(s => !s.ended);
function newSession() {
  const s = {id:crypto.randomUUID(), started:Date.now(), ended:null, last:"warmup", warm:{left:300, done:false},
    ex:Object.fromEntries(EX.map(e => [e.id, {sets:[null,null,null], status:"open", note:""}]))};
  sessions.push(s); save(s); return s;
}
const setsDone = s => EX.reduce((n, e) => n + s.ex[e.id].sets.filter(Boolean).length, 0);
const exDone = s => EX.filter(e => s.ex[e.id].status === "done").length;
const date = t => new Date(t).toLocaleDateString("ar-SA-u-ca-gregory", {weekday:"long", year:"numeric", month:"long", day:"numeric"});
const setText = x => x ? x.reps + " عدة" + (x.weight === null ? "" : " × " + x.weight + " كجم") : "—";
const previous = (s, id) => [...sessions].reverse().find(o => o.started < s.started && o.ex[id].sets.some(Boolean));
const state = s => exDone(s) === EX.length && s.ended ? "مكتملة" : "غير مكتملة";

function go(to) {
  stopWarm(); rest = null; page = to;
  const s = current();
  if (s && (to === "warmup" || to === "summary" || to.startsWith("ex:")) && s.last !== to) { s.last = to; save(s); }
  render(); scrollTo(0, 0);
}

/* ---------- المؤقتات ---------- */
function unlockSound() { try { audio ||= new AudioContext(); audio.resume(); } catch {} }
function beep() {
  navigator.vibrate?.([300,150,300]);
  if (!audio) return;
  const o = audio.createOscillator(); o.frequency.value = 880; o.connect(audio.destination); o.start(); o.stop(audio.currentTime + .6);
}
const mmss = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const secsTo = t => Math.max(0, Math.ceil((t - Date.now()) / 1000));
function stopWarm() {
  const s = current();
  if (warmEnd && s) { s.warm.left = secsTo(warmEnd); warmEnd = null; save(s); }
}
setInterval(() => {
  const s = current();
  if (warmEnd && s) {
    const left = secsTo(warmEnd);
    if ($("warm")) $("warm").textContent = mmss(left);
    if (left !== s.warm.left) { s.warm.left = left; save(s); }
    if (!left) { warmEnd = null; beep(); render(); }
  }
  if (rest?.end) {
    rest.left = secsTo(rest.end);
    if ($("rest")) $("rest").textContent = mmss(rest.left);
    if (!rest.left) { rest.end = null; rest.over = true; if(rest.log){rest.log.restSeconds=Math.round((rest.elapsedBefore+(Date.now()-rest.startedAt)/1000));const cs=getCustomSession();if(cs)putCustomSession(cs);} beep(); render(); }
  }
}, 250);
addEventListener("pagehide", stopWarm);
const restSecs = () => { try { return +localStorage.getItem("legday:rest") || 90; } catch { return 90; } };
function startRest(log=null) { const n = restSecs(); rest = {left:n, end:Date.now() + n * 1000, over:false, startedAt:Date.now(), elapsedBefore:0, log}; }
function restBox() {
  const input = h("input", {id:"restlen", type:"number", min:10, max:600, value:restSecs(), inputMode:"numeric",
    onchange:e => { const n = Math.min(600, Math.max(10, +e.target.value || 90)); try { localStorage.setItem("legday:rest", n); } catch {} startRest(); render(); }});
  return card(h("h3", {textContent:"الراحة"}),
    rest.over ? p("خلصت الراحة، يلا الجولة الجاية", "alert") : null,
    h("div", {id:"rest", className:"clock", textContent:mmss(rest.left)}),
    h("label", {}, "مدة الراحة بالثواني", input),
    h("div", {className:"row"},
      rest.end ? btn("إيقاف مؤقت", () => { rest.left = secsTo(rest.end); rest.elapsedBefore += Math.max(0,(Date.now()-rest.startedAt)/1000); rest.startedAt=null; rest.end = null; if(rest.log){rest.log.restSeconds=Math.round(rest.elapsedBefore);const cs=getCustomSession();if(cs)putCustomSession(cs);} render(); })
               : btn("بدء", () => { unlockSound(); if (!rest.left) return startRest(), render(); rest.startedAt=Date.now(); rest.end = Date.now() + rest.left * 1000; render(); }, "main"),
      btn("تخطي الراحة", () => { if(rest.log){const elapsed=rest.elapsedBefore+(rest.end&&rest.startedAt?Math.max(0,(Date.now()-rest.startedAt)/1000):0);rest.log.restSeconds=Math.round(elapsed);const ss=getCustomSession();if(ss)putCustomSession(ss);} rest = null; render(); })));
}

/* ---------- الصفحات ---------- */
function picture(name, link, x, label) {
  return h("div", {className:"pic", dir:"ltr"},
    h("img", {src:"assets/" + name + ".png", alt:label, width:496, height:496}),
    h("a", {className:"play", href:url(link), target:"_blank", rel:"noopener", style:"left:" + x + "%", "aria-label":"شاهدي شرح " + label}));
}
const pages = {
  welcome: () => [
    h("h1", {className:"in", textContent:"هلا بالمعضلة روبي 🌸"}), p("مستعدة نبدأ؟", "in"),
    btn("شعضل يعني شعضل", () => { unlockSound(); go(activeProfile ? "home" : "profiles"); }, "main big in2"),
    h("p", {className:"en in2", textContent:"Let's get stronger ♡"})],

  profiles: () => {
    const name=h("input",{id:"newProfileName",placeholder:"اسم الملف الشخصي",maxlength:40});
    return [h("h1",{textContent:"اختاري ملفك الشخصي 🌸"}),p("كل ملف له تمارينه وسجله وصوره بشكل مستقل."),
      card(h("h3",{textContent:"إنشاء ملف جديد"}),name,btn("إنشاء الملف",()=>createProfile(name.value),"main")),
      profiles.length ? h("div",{},h("h3",{textContent:"الملفات الموجودة"}),...profiles.map(pr=>card(h("h3",{textContent:pr.name}),btn("دخول",()=>chooseProfile(pr).catch(e=>alert("تعذر فتح الملف: "+e.message)),"main"),btn("حذف الملف",()=>removeProfile(pr),"danger")))) : p("ما فيه ملفات شخصية حتى الآن."),
      p("أي شخص يفتح الموقع يستطيع إنشاء الملفات وتعديلها وحذفها.","mute")];
  },
  home: () => [
    h("h1", {textContent:"Ruby fit"}),
    p("اختاري تمرينك اليوم"),
    card(h("h2", {textContent:"Leg Day"}), p("جدول التمارين الجاهز"), btn("ابدئي Leg Day", () => go("day"), "main big")),
    card(h("h2", {textContent:"Custom"}), p("أنشئي تمارينك بنفسك"), btn("افتحي Custom", () => go("custom"), "main big")),
    btn("سجل التمارين", () => go("history")),
    btn("تغيير الملف الشخصي · "+(activeProfile?.name||""),()=>{activeProfile=null;sessions=[];go("profiles");})
  ],
  custom: () => {
    const items = JSON.parse(localStorage.getItem("ruby:custom") || "[]");
    const active=getCustomSession();
    return [h("h1", {textContent:"Custom"}), p("أنشئي جدولك واملئيه بالتمارين على راحتك"),
      active && active.exercises.length ? card(h("h3",{textContent:"جلسة قيد التنفيذ"}),p("تم حفظ "+active.exercises.length+" تمرينًا"),btn("متابعة الجلسة",()=>go("custom-new"),"main"),btn("إنهاء الجلسة بالكامل",saveCustomHistory,"danger")) : null,
      btn("إنشاء / متابعة جلسة Custom +", () => {ensureCustomSession();go("custom-new");}, "main big"),
      items.length ? card(h("h3",{textContent:"تماريني المحفوظة"}),p("يمكنك إعادة استخدام أي تمرين محفوظ"),...items.map(e=>{return card(h("h3",{textContent:e.name}),e.image?h("img",{src:e.image,className:"custom-photo",alt:e.name}):p("لا توجد صورة بعد"),p("المجموعات: "+e.sets+" · الهدف: "+e.reps+" · الوزن: "+(e.weight||0)+" kg"),btn("إضافة إلى الجلسة",()=>{const ss=ensureCustomSession();ss.exercises.push({...e,runId:"run-"+Date.now()+Math.random(),logs:[],status:"saved"});putCustomSession(ss);notice="تمت إضافة التمرين إلى الجلسة ✓";go("custom-new");},"main"),btn("حذف من تماريني",()=>{if(confirm("حذف هذا القالب من تماريني المحفوظة؟")){localStorage.setItem("ruby:custom",JSON.stringify(items.filter(x=>x.id!==e.id)));render();}}));})) : p("لا توجد قوالب محفوظة حتى الآن."),
      btn("سجل التمارين",()=>go("history"))];
  },
  "custom-new": () => {
    const session=ensureCustomSession();
    const editing = editingRunId ? session.exercises.find(x => x.runId === editingRunId) : null;
    const name=h("input",{id:"cname",placeholder:"مثلاً: Hip Thrust",required:true,autocomplete:"off",value:editing?.name||""});
    const sets=h("input",{id:"csets",type:"number",min:1,max:30,value:editing?.sets||3,inputMode:"numeric"});
    const reps=h("input",{id:"creps",type:"number",min:0,value:editing?.reps??10,inputMode:"numeric"});
    const weight=h("input",{id:"cweight",type:"number",min:0,step:"any",value:editing?.weight??20,inputMode:"decimal"});
    const photo=h("input",{id:"cphoto",type:"file",accept:"image/*",capture:"environment",hidden:true});
    const preview=h("img",{id:"cpreview",className:"custom-photo",hidden:true,alt:"صورة التمرين"});
    let image=editing?.image||"";
    if(image){preview.src=image;preview.hidden=false;}
    const photoPanel=card(h("div",{className:"photo-placeholder"},h("span",{className:"photo-icon",textContent:"◎"}),h("strong",{textContent:"صورة جهاز التمرين"}),p("صوّري الجهاز أو اختاري صورة من المعرض","mute"),h("div",{className:"row"},btn("تصوير الجهاز",()=>{photo.setAttribute("capture","environment");photo.click();},"main"),btn("اختيار صورة",()=>{photo.removeAttribute("capture");photo.click();}))),preview);
    photo.onchange=()=>{const f=photo.files&&photo.files[0];if(!f)return; if(!f.type.startsWith("image/")){alert("اختاري ملف صورة صالحًا.");return;} const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement("canvas"),scale=Math.min(1,1000/Math.max(im.width,im.height));c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext("2d").drawImage(im,0,0,c.width,c.height);image=c.toDataURL("image/jpeg",.78);preview.src=image;preview.hidden=false;};im.src=r.result;};r.readAsDataURL(f);};
    const stepper=(label,input,step,min)=>card(h("label",{},label,input),h("div",{className:"row"},btn("−",()=>{input.value=Math.max(min,(+input.value||0)-step);}),btn("+",()=>{input.value=(+input.value||0)+step;})));
    function createExercise(mode){
      const exerciseName=name.value.trim(); if(!exerciseName){name.setCustomValidity("اكتبي اسم التمرين أولاً");name.reportValidity();name.focus();return;}
      name.setCustomValidity("");
      try{
        const ex={id:editing?.id||(crypto.randomUUID?crypto.randomUUID():"custom-"+Date.now()),name:exerciseName,sets:Math.max(1,Math.min(30,+sets.value||1)),reps:Math.max(0,+reps.value||0),weight:Math.max(0,+weight.value||0),image};
        const templates=JSON.parse(localStorage.getItem("ruby:custom")||"[]");
        const templateIndex=templates.findIndex(t=>t.id===ex.id);
        if(templateIndex>=0) templates[templateIndex]={...templates[templateIndex],...ex}; else templates.push(ex);
        localStorage.setItem("ruby:custom",JSON.stringify(templates));
        const ss=ensureCustomSession(); let instance;
        if(editing){
          instance={...editing,...ex,runId:editing.runId,logs:(editing.logs||[]).slice(0,ex.sets),status:editing.status,addedAt:editing.addedAt||Date.now(),updatedAt:Date.now()};
          while(instance.logs.length<ex.sets) instance.logs.push({reps:ex.reps,weight:ex.weight,restSeconds:0});
          const idx=ss.exercises.findIndex(x=>x.runId===editing.runId); if(idx>=0) ss.exercises[idx]=instance;
        } else {
          instance={...ex,runId:"run-"+Date.now()+"-"+Math.random().toString(16).slice(2),logs:[],status:"saved",addedAt:Date.now()};ss.exercises.push(instance);
        }
        putCustomSession(ss); editingRunId=null;
        notice=editing?"تم تحديث التمرين ✓":"تم حفظ التمرين في الجلسة ✓";
        if(mode==="play"){customRunId=instance.runId;go("custom-run");}
        else {go("custom-new");}
      }catch(err){console.error(err);alert(err.name==="QuotaExceededError"?"مساحة الصور ممتلئة. اختاري صورة أصغر.":"تعذر حفظ التمرين. حاولي مرة أخرى.");}
    }
    const actionRow=h("div",{className:"action-stack"},btn("حفظ التمرين",()=>createExercise("save"),"main"),btn("العب التمرين",()=>createExercise("play"),"play-action"),btn("إنهاء الجلسة بالكامل",saveCustomHistory,"end-action"),btn("تعديل تمرين محفوظ",()=>{const list=document.getElementById("custom-existing-list");if(list)list.scrollIntoView({behavior:"smooth",block:"center"});else alert("لا توجد تمارين محفوظة للتعديل بعد.");},"edit-action"));
    return [h("div",{className:"custom-header"},h("h1",{textContent:editing?"تعديل التمرين":"تمرين جديد"}),p("جلسة Custom · أضيفي التمارين بالترتيب")),photoPanel,
      card(h("label",{},"اسم التمرين",name),stepper("عدد المجموعات",sets,1,1),stepper("التكرارات المستهدفة",reps,1,0),
        h("label",{},"الوزن الافتراضي لكل مجموعة (kg)",weight),h("div",{className:"weight-quick"},...[10,15,20,25,30,35,40].map(n=>btn(n+" kg",()=>{weight.value=n;},+weight.value===n?"selected":""))),p("كل ضغطة على + أو − تغيّر القيمة، ويمكن تعديل الرقم يدويًا.","mute")),
      session.exercises.length?card(h("div",{id:"custom-existing-list"},h("h3",{textContent:"تمارين الجلسة حتى الآن"}),...session.exercises.map((e,i)=>card(h("div",{className:"row between"},h("strong",{textContent:(i+1)+". "+e.name}),p(e.sets+" جولات · "+e.status)),btn("تعديل التمرين",()=>{editingRunId=e.runId;go("custom-new");},"play-action"))))):null,
      actionRow,btn("رجوع إلى Custom",()=>go("custom"))];
  },
  "custom-run": () => {
    const ss=getCustomSession(); const e=ss&&ss.exercises.find(x=>x.runId===customRunId);
    if(!e){return [h("h1",{textContent:"لم يتم العثور على التمرين"}),btn("العودة",()=>go("custom-new"),"main")];}
    const vals=e.logs;while(vals.length<e.sets)vals.push({reps:e.reps,weight:e.weight||0,restSeconds:0});
    const saveRun=()=>{e.logs=vals;e.status=vals.every(Boolean)?"done":"in-progress";putCustomSession(ss);};
    const setCards=vals.map((v,i)=>card(h("h3",{textContent:"الجولة "+(i+1)+" · الهدف "+e.reps+" عدات"}),p("التكرارات"),h("div",{className:"counter"},btn("−",()=>{v.reps=Math.max(0,v.reps-1);saveRun();render();}),h("strong",{textContent:v.reps}),btn("+",()=>{v.reps++;saveRun();render();})),p("الوزن (kg)"),h("div",{className:"counter"},btn("−",()=>{v.weight=Math.max(0,v.weight-5);saveRun();render();}),h("input",{type:"number",step:"any",value:v.weight,onchange:ev=>{v.weight=Math.max(0,+ev.target.value||0);saveRun();}}),btn("+",()=>{v.weight+=5;saveRun();render();})),btn("حفظ الجولة",()=>{v.completedAt=Date.now();v.completed=true;saveRun();if(i<vals.length-1){v.restSeconds=0;startRest(v);render();}else{render();}},"main",!!v.completed),v.completed?p("تم تسجيل الجولة ✓","alert"):null));
    return [h("h1",{textContent:e.name}),e.image?h("img",{src:e.image,className:"custom-photo",alt:e.name}):p("لا توجد صورة لهذا التمرين"),...setCards,rest?restBox():null,
      btn("إكمال التمرين والعودة لإضافة تمرين",()=>{e.status="done";e.completedAt=Date.now();putCustomSession(ss);rest=null;customRunId=null;notice="اكتمل التمرين ✓ أضيفي التمرين التالي";go("custom-new");},"main"),btn("العودة لإضافة تمرين لاحقًا",()=>{putCustomSession(ss);rest=null;customRunId=null;go("custom-new");})];
  },
  day: () => {
    const s = current(), pct = s ? Math.round(setsDone(s) / 15 * 100) : 0;
    return [h("h1", {className:"en", textContent:"Leg Day"}),
      notice ? p(notice, "alert") : null,
      card(p("Leg Day · عدد التمارين: 5 · الإحماء: 5 دقائق"), p("نسبة الإنجاز: " + pct + "%"), h("progress", {max:100, value:pct})),
      card(h("ul", {}, h("li", {textContent:"Bike – إحماء" + (s?.warm.done ? " ✓" : "")}),
        EX.map(e => h("li", {textContent:e.en + " – " + e.ar.split(" – ")[0] + (s?.ex[e.id].status === "done" ? " ✓" : s?.ex[e.id].status === "skipped" ? " (متجاوز)" : "")})))),
      btn(s ? "متابعة التمرين" : "بدء التمرين", () => { unlockSound(); const t = current() || newSession(); go(t.last); }, "main big"),
      btn("Workout History – سجل التمارين", () => go("history")),
      btn("تغيير الملف الشخصي",()=>{activeProfile=null;sessions=[];go("profiles");},"secondary")];
  },
  warmup: () => {
    const s = current(); if (!s) return pages.day();
    return [h("h1", {textContent:"الإحماء · Bike"}), picture("00_Bike", "bike", 90, "Bike"), p("المدة: 5 دقائق"), card(p(WARM)),
      card(h("div", {id:"warm", className:"clock", textContent:mmss(s.warm.left)}),
        !s.warm.left ? p("خلص الإحماء", "alert") : null,
        h("div", {className:"row"},
          btn("بدء المؤقت", () => { unlockSound(); warmEnd = Date.now() + (s.warm.left || 300) * 1000; render(); }, "main", !!warmEnd),
          btn("إيقاف مؤقت", () => { stopWarm(); render(); }, "", !warmEnd))),
      btn("إنهاء الإحماء والانتقال للتمرين الأول", () => { stopWarm(); s.warm.done = true; save(s); go("ex:0"); }, "main"),
      btn("الرجوع لصفحة اليوم", () => go("day"))];
  },
  exercise: i => {
    const s = current(); if (!s) return pages.day();
    const e = EX[i], d = s.ex[e.id], prev = previous(s, e.id), all = d.sets.every(Boolean);
    const next = () => go(i < 4 ? "ex:" + (i + 1) : "summary");
    const setCard = (x, j) => {
      const locked = j > 0 && !d.sets[j - 1];
      const draft = d.draft ||= {};
      const repsVal = x ? x.reps : (draft["r"+j] ?? 10);
      const weightVal = x ? (x.weight ?? 0) : (draft["w"+j] ?? 0);
      const update = (field,val) => {
        if(x){ x[field]=val; } else { draft[field==="reps"?"r"+j:"w"+j]=val; }
        save(s);
      };
      const counter = (label,value,step,min,field,manualStep) => card(
        h("h3",{textContent:label}),
        h("div",{className:"counter"},
          btn("−",()=>{update(field,Math.max(min,value-step));render();},"",locked),
          h("strong",{textContent:value}),
          btn("+",()=>{update(field,value+step);render();},"",locked)),
        h("label",{},"تعديل يدوي",h("input",{type:"number",min,step:manualStep,value,onchange:ev=>{update(field,Math.max(min,+ev.target.value||0));render();},disabled:locked}))
      );
      return h("section",{className:"card"+(x?" done":"")},
        h("h3",{textContent:"الجولة "+(j+1)+(j<2?" · الهدف 10 عدات":" · للفشل العضلي")+(x?" ✓":"")}),
        counter("التكرارات",repsVal,1,0,"reps",1),
        counter("الوزن (kg)",weightVal,5,0,"weight","any"),
        !x ? btn("تسجيل الجولة",()=>{d.sets[j]={reps:repsVal,weight:weightVal};save(s);startRest();render();},"main",locked) :
          btn("حفظ التعديل",()=>{save(s);render();},"main",locked)
      );
    };
    const skipBox = h("div", {className:"card", hidden:true}, p("متأكدة تبين تتجاوزين التمرين؟ بينحسب متجاوز مو مكتمل."),
      h("div", {className:"row"}, btn("إيه، تجاوزي", () => { d.status = "skipped"; save(s); next(); }, "main"), btn("لا", () => skipBox.hidden = true)));
    const note = h("textarea", {id:"note", rows:2, value:d.note, oninput:ev => { d.note = ev.target.value; save(s); }});
    return [p("التمرين 0" + (i + 1) + " من 05", "mute"), h("h1", {className:"en", textContent:e.en}), p(e.ar),
      h("progress", {max:15, value:setsDone(s), "aria-label":"التقدم"}),
      picture(e.img, e.id, e.x, e.en),
      card(h("h3", {textContent:"العضلات المستهدفة"}), p(e.muscles), h("h3", {textContent:"طريقة الأداء"}), h("ul", {}, e.how.map(t => h("li", {textContent:t})))),
      card(h("h3", {textContent:"تعليق التمرين"}), p(C.COMMENTS[e.id] || "—")),
      prev ? card(h("h3", {textContent:"آخر مرة · " + date(prev.started)}), h("ul", {}, prev.ex[e.id].sets.map((x, j) => h("li", {textContent:"الجولة " + (j + 1) + ": " + setText(x)})))) : null,
      d.sets.map(setCard),
      rest ? restBox() : null,
      card(h("label", {}, "ملاحظاتي", note)),
      d.status === "done" ? p("التمرين مكتمل ✓", "alert") : btn("إكمال التمرين", () => { d.status = "done"; save(s); next(); }, "main", !all),
      h("div", {className:"row"},
        btn(i ? "التمرين السابق" : "الرجوع للإحماء", () => go(i ? "ex:" + (i - 1) : "warmup")),
        btn(i < 4 ? "التمرين التالي" : "ملخص اليوم", next, "", d.status === "open")),
      d.status === "done" ? null : btn("تجاوز التمرين", () => { skipBox.hidden = false; skipBox.scrollIntoView({block:"nearest"}); }),
      skipBox, btn("Leg Day", () => go("day"))];
  },
  summary: () => {
    const s = current(); if (!s) return pages.day();
    const open = EX.findIndex(e => s.ex[e.id].status === "open");
    if (open >= 0) return [h("h1", {textContent:"باقي تمارين"}), p("كملي أو تجاوزي " + EX[open].en + " عشان يطلع الملخص."), btn("روحي للتمرين", () => go("ex:" + open), "main")];
    const sets = EX.flatMap(e => s.ex[e.id].sets.filter(Boolean));
    return [h("h1", {textContent:"ملخص اليوم"}),
      card(p("التاريخ: " + date(s.started)), p("التمارين المكتملة: " + exDone(s) + " من 5"), p("مجموع الجولات: " + sets.length),
        p("مجموع العدات الفعلية: " + sets.reduce((n, x) => n + x.reps, 0)), p("مدة التدريب تقريباً: " + Math.max(1, Math.round((Date.now() - s.started) / 60000)) + " دقيقة")),
      details(s, false),
      btn("إنهاء اليوم", () => { s.ended = Date.now(); s.last = "end"; save(s); go("end"); }, "main big"),
      btn("الرجوع للتمرين الأخير", () => go("ex:4"))];
  },
  end: () => [
    ["الحين استرخي", "وفكي شعرك", "وخشي بخار وساونا", "أو العكس، انتي أدرى", "وجاكوزي حار", "واختميها بجاكوزي بارد (اختياري)", "عشان الاستشفاء العضلي"].map(t => p(t)),
    h("h2", {textContent:"ومبروك صرتي ما تعرفي تنزلي من الدرج"}),
    p("الجاكوزي البارد مو شرط للاستشفاء.", "mute"),
    btn("سجل التمارين", () => go("history")), btn("Leg Day", () => go("day"))],
  history: () => { const ch=(()=>{try{return JSON.parse(localStorage.getItem(CUSTOM_HISTORY_KEY)||"[]");}catch{return [];}})(); return [h("h1", {textContent:"Workout History – سجل التمارين"}),
    sessions.length ? [...sessions].reverse().map(s => card(h("h3", {textContent:date(s.started)}),p("Leg Day · "+state(s)+" · "+new Date(s.started).toLocaleTimeString("ar-SA", {hour:"numeric", minute:"2-digit"})),btn("فتح التفاصيل", () => { view = s.id; go("detail"); }),btn("حذف السجل",()=>deleteLegSession(s.id),"danger"))) : null,
    ch.length ? [...ch].reverse().map(s=>{const all=(s.exercises||[]).flatMap(e=>e.logs||[]);const restTotal=all.reduce((n,x)=>n+(+x.restSeconds||0),0);const duration=s.ended?Math.max(0,Math.round((s.ended-s.started)/60000)):0;return card(h("h3",{textContent:new Date(s.started).toLocaleDateString("ar-SA")}),p("Custom · "+s.exercises.length+" تمرين · "+(s.ended?"مكتملة":"غير مكتملة")),p("مدة الجلسة: "+(s.ended?duration+" دقيقة":"قيد التنفيذ")+" · إجمالي الراحة: "+Math.floor(restTotal/60)+":"+String(restTotal%60).padStart(2,"0")),...s.exercises.map(e=>card(h("div",{className:"row between"},h("strong",{textContent:e.name}),p((e.logs||[]).filter(x=>x.completed).length+" جولات مسجلة")),e.image?h("img",{src:e.image,className:"custom-photo history-thumb",alt:"صورة جهاز "+e.name}):p("لا توجد صورة محفوظة لهذا التمرين","mute"))),btn("فتح التفاصيل",()=>{view="custom:"+s.id;go("detail");}),btn("حذف السجل",()=>deleteCustomSession(s.id),"danger"));}) : null,
    (!sessions.length&&!ch.length)?p("ما فيه جلسات للحين."):null,btn("ارجعي للصفحة الرئيسية", () => go("home"), "main big")]; },
  detail: () => {
    if (typeof view === "string" && view.startsWith("custom:")) {
      const id=view.slice(7);
      const ch=(()=>{try{return JSON.parse(localStorage.getItem(CUSTOM_HISTORY_KEY)||"[]");}catch{return [];}})();
      const s=ch.find(x=>x.id===id);
      if(!s)return pages.history();
      const all=(s.exercises||[]).flatMap(e=>e.logs||[]);
      const restTotal=all.reduce((n,x)=>n+(+x.restSeconds||0),0);
      const duration=s.ended?Math.max(0,Math.round((s.ended-s.started)/60000)):0;
      const exerciseCards=(s.exercises||[]).map(e=>{
        const rows=(e.logs||[]).map((x,i)=>card(h("h4",{textContent:"الجولة "+(i+1)}),p("التكرارات: "+(x.reps??"—")+" · الوزن: "+(x.weight??0)+" kg"),p("الحالة: "+(x.completed?"مسجلة":"غير مكتملة")+" · الراحة بعدها: "+Math.floor((+x.restSeconds||0)/60)+":"+String((+x.restSeconds||0)%60).padStart(2,"0"))));
        return card(h("h3",{textContent:e.name}),e.image?h("img",{src:e.image,className:"custom-photo history-detail-photo",alt:"صورة جهاز "+e.name}):p("لا توجد صورة محفوظة لهذا التمرين","mute"),p("المجموعات: "+e.sets+" · التكرارات المستهدفة: "+e.reps),...rows);
      });
      return [h("h1",{textContent:"تفاصيل جلسة Custom"}),p("التاريخ: "+new Date(s.started).toLocaleString("ar-SA")),p("الحالة: "+(s.ended?"مكتملة":"غير مكتملة")+" · مدة الجلسة: "+duration+" دقيقة"),p("إجمالي وقت الراحة: "+Math.floor(restTotal/60)+":"+String(restTotal%60).padStart(2,"0")),...exerciseCards,btn("رجوع للسجل",()=>go("history"),"main")];
    }
    const s = sessions.find(x => x.id === view); if (!s) return pages.history();
    return [h("h1", {textContent:date(s.started)}), p("الحالة: " + state(s) + " · الإحماء: " + (s.warm.done ? "تم" : "ما تم")), details(s, true), btn("رجوع للسجل", () => go("history"), "main")];
  }
};
function details(s, compare) {
  return EX.map(e => {
    const d = s.ex[e.id], prev = compare && previous(s, e.id);
    return card(h("h3", {className:"en", textContent:e.en}),
      p({done:"مكتمل", skipped:"متجاوز", open:"غير مكتمل"}[d.status], "mute"),
      h("ul", {}, d.sets.map((x, j) => h("li", {textContent:"الجولة " + (j + 1) + ": " + setText(x) + (prev ? " (السابقة: " + setText(prev.ex[e.id].sets[j]) + ")" : "")}))),
      d.note ? p("ملاحظة: " + d.note) : null);
  });
}
function render() {
  const app = $("app");
  app.className = page === "welcome" || page === "end" ? "center" : "";
  const out = page.startsWith("ex:") ? pages.exercise(+page.slice(3)) : pages[page]();
  if (!["welcome","home","profiles"].includes(page)) out.unshift(btn("⌂ Home", () => go("home"), "home-button"));
  app.replaceChildren(...out.flat().filter(Boolean));
}
(async () => {
  render();
  if(!db){notice="أضيفي رابط Supabase ومفتاح Publishable في config.js لتفعيل الملفات المشتركة."; if(page==="welcome")render(); return;}
  try{await refreshProfiles(); const saved=localStorage.getItem("ruby:activeProfile"); const found=profiles.find(x=>x.id===saved);
    if(found){await chooseProfile(found);}
    else {page="profiles";render();}
  }catch(e){notice="تعذر الاتصال بقاعدة البيانات: "+e.message; page="profiles";render();}
})();
