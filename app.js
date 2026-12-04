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

let user = null, sessions = [], customActive = null, page = "welcome", view = null, rest = null, warmEnd = null, audio = null, notice = "";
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
const key = () => "legday:" + (user ? user.id : "trial");
const readLocal = () => { try { return JSON.parse(localStorage.getItem(key())) || []; } catch { return []; } };
function writeLocal() { try { localStorage.setItem(key(), JSON.stringify(sessions)); } catch { $("status").textContent = "تعذر الحفظ على الجهاز"; } }
let syncing = false;
async function sync() {
  if (!db || !user) { $("status").textContent = cloud ? "" : "وضع التجربة: الحفظ على هذا الجهاز فقط"; return; }
  if (syncing) return;
  syncing = true;
  try {
    let s;
    while ((s = sessions.find(x => x.dirty))) {
      const stamp = s.updated, {dirty, ...data} = s;
      $("status").textContent = "جاري الحفظ…";
      const {error} = await db.from("sessions").upsert({id:s.id, user_id:user.id, data, updated_at:new Date(stamp).toISOString()});
      if (error) throw error;
      if (s.updated === stamp) s.dirty = false;
      writeLocal();
    }
    $("status").textContent = "محفوظ ✓";
  } catch {
    $("status").textContent = "ما انحفظ في السحابة، محفوظ على جهازك وبنعيد المحاولة";
  } finally { syncing = false; }
}
setInterval(sync, 8000); addEventListener("online", sync);
function save(s) { s.updated = Date.now(); s.dirty = true; writeLocal(); sync(); }
async function load() {
  sessions = readLocal();
  if (db && user) {
    const {data, error} = await db.from("sessions").select("data");
    if (error) notice = "ما قدرنا نجيب السجل من السحابة. تأكدي من الاتصال وأعيدي فتح الموقع.";
    else for (const {data:r} of data) {
      const i = sessions.findIndex(x => x.id === r.id);
      if (i < 0) sessions.push({...r, dirty:false});
      else if (r.updated > sessions[i].updated) sessions[i] = {...r, dirty:false};
    }
  }
  sessions.sort((a, b) => a.started - b.started);
  writeLocal(); sync();
}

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
    if (!rest.left) { rest.end = null; rest.over = true; beep(); render(); }
  }
}, 250);
addEventListener("pagehide", stopWarm);
const restSecs = () => { try { return +localStorage.getItem("legday:rest") || 90; } catch { return 90; } };
function startRest() { const n = restSecs(); rest = {left:n, end:Date.now() + n * 1000, over:false}; }
function restBox() {
  const input = h("input", {id:"restlen", type:"number", min:10, max:600, value:restSecs(), inputMode:"numeric",
    onchange:e => { const n = Math.min(600, Math.max(10, +e.target.value || 90)); try { localStorage.setItem("legday:rest", n); } catch {} startRest(); render(); }});
  return card(h("h3", {textContent:"الراحة"}),
    rest.over ? p("خلصت الراحة، يلا الجولة الجاية", "alert") : null,
    h("div", {id:"rest", className:"clock", textContent:mmss(rest.left)}),
    h("label", {}, "مدة الراحة بالثواني", input),
    h("div", {className:"row"},
      rest.end ? btn("إيقاف مؤقت", () => { rest.left = secsTo(rest.end); rest.end = null; render(); })
               : btn("بدء", () => { unlockSound(); if (!rest.left) return startRest(), render(); rest.end = Date.now() + rest.left * 1000; render(); }, "main"),
      btn("تخطي الراحة", () => { rest = null; render(); })));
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
    btn("شعضل يعني شعضل", () => { unlockSound(); go(cloud && !user ? "login" : "home"); }, "main big in2"),
    h("p", {className:"en in2", textContent:"Let's get stronger ♡"})],

  home: () => [
    h("h1", {textContent:"روبي قوية"}),
    p("اختاري تمرينك اليوم"),
    card(h("h2", {textContent:"Leg Day"}), p("جدول التمارين الجاهز"), btn("ابدئي Leg Day", () => go("day"), "main big")),
    card(h("h2", {textContent:"Custom"}), p("أنشئي تمارينك بنفسك"), btn("افتحي Custom", () => go("custom"), "main big")),
    btn("سجل التمارين", () => go("history"))
  ],
  custom: () => {
    const items = JSON.parse(localStorage.getItem("ruby:custom") || "[]");
    return [h("h1", {textContent:"Custom"}),
      p("تمارينك الخاصة"),
      btn("إضافة تمرين +", () => go("custom-new"), "main big"),
      items.length ? items.map(e => card(h("h3", {textContent:e.name}), e.image ? h("img",{src:e.image, className:"custom-photo", alt:e.name}) : p("لا توجد صورة بعد"), p("المجموعات: "+e.sets),
        btn("ابدئي التمرين", () => { customActive=e.id; go("custom-run"); }, "main"),
        btn("حذف التمرين", () => { if(confirm("حذف التمرين؟")) { localStorage.setItem("ruby:custom",JSON.stringify(items.filter(x=>x.id!==e.id))); render(); } }))) : p("ما أضفتِ تمارين حتى الآن.")];
  },
  "custom-new": () => {
    const name=h("input",{id:"cname",placeholder:"اسم التمرين",required:true});
    const sets=h("input",{id:"csets",type:"number",min:1,value:3});
    const reps=h("input",{id:"creps",type:"number",min:0,value:10});
    const photo=h("input",{id:"cphoto",type:"file",accept:"image/*",capture:"environment"});
    const preview=h("img",{id:"cpreview",className:"custom-photo",hidden:true});
    let image="";
    photo.onchange=()=>{const f=photo.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{image=r.result;preview.src=image;preview.hidden=false;};r.readAsDataURL(f);};
    const saveBtn=btn("حفظ التمرين",()=>{if(!name.value.trim())return name.reportValidity();const a=JSON.parse(localStorage.getItem("ruby:custom")||"[]");a.push({id:crypto.randomUUID(),name:name.value.trim(),sets:Math.max(1,+sets.value||1),reps:Math.max(0,+reps.value||0),image});localStorage.setItem("ruby:custom",JSON.stringify(a));go("custom");},"main");
    return [h("h1",{textContent:"إضافة تمرين"}),card(h("label",{},"اسم التمرين",name),h("label",{},"عدد المجموعات",sets),h("label",{},"التكرارات المستهدفة",reps),h("label",{},"تصوير الجهاز أو اختيار صورة",photo),preview,saveBtn),btn("رجوع",()=>go("custom"))];
  },
  "custom-run": () => {
    const items=JSON.parse(localStorage.getItem("ruby:custom")||"[]"), e=items.find(x=>x.id===customActive);
    if(!e)return pages.custom();
    let logs=JSON.parse(localStorage.getItem("ruby:logs")||"{}");let vals=logs[e.id]||Array.from({length:e.sets},()=>({reps:e.reps,weight:0}));
    while(vals.length<e.sets)vals.push({reps:e.reps,weight:0});
    const save=()=>{logs[e.id]=vals;localStorage.setItem("ruby:logs",JSON.stringify(logs));};
    return [h("h1",{textContent:e.name}),e.image?h("img",{src:e.image,className:"custom-photo"}):p("لا توجد صورة لهذا التمرين"),
      ...vals.map((v,i)=>card(h("h3",{textContent:"Set "+(i+1)}),
        p("التكرارات"),
        h("div",{className:"counter"},btn("−",()=>{v.reps=Math.max(0,v.reps-1);save();render();}),h("strong",{textContent:v.reps}),btn("+",()=>{v.reps++;save();render();})),
        p("الوزن (kg)"),
        h("div",{className:"counter"},btn("−",()=>{v.weight=Math.max(0,v.weight-5);save();render();}),h("input",{type:"number",step:"any",value:v.weight,onchange:ev=>{v.weight=Math.max(0,+ev.target.value||0);save();}}),btn("+",()=>{v.weight+=5;save();render();})),
        h("div",{className:"row"},...[10,15,20,25,30,35,40,45,50].map(n=>btn(String(n),()=>{v.weight=n;save();render();})))
      )),
      btn("حفظ والعودة",()=>go("custom"),"main")];
  },
  login: () => {
    const email = h("input", {id:"email", type:"email", required:true, autocomplete:"email", dir:"ltr"});
    const pass = h("input", {id:"pass", type:"password", required:true, minLength:6, autocomplete:"current-password", dir:"ltr"});
    const msg = p(db ? "" : "تعذر تحميل خدمة الدخول. تأكدي من الإنترنت وحدثي الصفحة.");
    const auth = async signup => {
      if (!db || !email.reportValidity() || !pass.reportValidity()) return;
      msg.textContent = "لحظة…";
      const creds = {email:email.value, password:pass.value};
      const {data, error} = signup ? await db.auth.signUp(creds) : await db.auth.signInWithPassword(creds);
      if (error) msg.textContent = "ما تم: " + error.message;
      else if (!data.session) msg.textContent = "أرسلنا رسالة تأكيد لإيميلك. أكديه ثم سجلي دخول.";
      else { user = data.session.user; await load(); go("home"); }
    };
    return [h("h1", {textContent:"تسجيل الدخول"}), p("عشان ينحفظ تقدمك"),
      h("form", {className:"card", onsubmit:e => { e.preventDefault(); auth(false); }},
        h("label", {}, "الإيميل", email), h("label", {}, "كلمة المرور (6 أحرف أو أكثر)", pass),
        h("button", {type:"submit", className:"main", textContent:"دخول"}), btn("حساب جديد", () => auth(true)), msg)];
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
      user ? btn("تسجيل خروج", async () => { await sync(); await db.auth.signOut(); user = null; sessions = []; $("status").textContent = ""; go("welcome"); }) : null];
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
  history: () => [h("h1", {textContent:"Workout History – سجل التمارين"}),
    sessions.length ? [...sessions].reverse().map(s => card(h("h3", {textContent:date(s.started)}),
      p(state(s) + " · " + new Date(s.started).toLocaleTimeString("ar-SA", {hour:"numeric", minute:"2-digit"})),
      btn("فتح التفاصيل", () => { view = s.id; go("detail"); }))) : p("ما فيه جلسات للحين."),
    btn("صفحة اليوم", () => go("day"), "main")],
  detail: () => {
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
  if (!["welcome","home"].includes(page)) out.unshift(btn("⌂ Home", () => go("home"), "home-button"));
  app.replaceChildren(...out.flat().filter(Boolean));
}
(async () => {
  render();
  if (!db) { await load(); return; }
  const {data} = await db.auth.getSession();
  if (data.session) { user = data.session.user; await load(); if (page !== "welcome") render(); }
})();
