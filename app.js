import { auth, db } from "./firebase.js";
import {
  collection, addDoc, serverTimestamp, doc, getDoc, setDoc,
  getDocs, query, orderBy, updateDoc
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js";
import {
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js";

const $ = (id) => document.getElementById(id);
const teamMode = new URLSearchParams(location.search).has("team");
const guestView = $("guestView"), adminView = $("adminView");
const loginPanel = $("loginPanel"), adminContent = $("adminContent");
const loginFeedback = $("loginFeedback");
const DEFAULTS = {
  heroEyebrow:"IHRE AUSZEIT AM BODENSEE", heroTitle:"Ein Ort zum Loslassen.", heroText:"Ankommen, durchatmen und den Moment genießen. Willkommen im ENGEL SPA.",
  introEyebrow:"IHRE AUSZEIT AM BODENSEE", introTitle:"Zeit für sich. Zeit zum Wohlfühlen.",
  intro:"Ob ein paar entspannte Stunden im Wasser, wohltuende Wärme oder eine individuell abgestimmte Anwendung – im ENGEL SPA stehen Ihr Wohlbefinden und Ihre Erholung im Mittelpunkt.",
  areasEyebrow:"ENTDECKEN", areasTitle:"Unsere SPA-Bereiche", areasLead:"Lernen Sie die verschiedenen Bereiche kennen und finden Sie Ihren persönlichen Lieblingsplatz.",
  treatmentsEyebrow:"ZEIT FÜR WOHLBEFINDEN", treatmentsTitle:"Treatments & Massagen", treatmentsLead:"Wählen Sie eine Anwendung und senden Sie uns Ihre unverbindliche Anfrage. Unser Team meldet sich mit passenden Terminvorschlägen.",
  faqEyebrow:"GUT ZU WISSEN", faqTitle:"Für Ihren SPA-Besuch", faqLead:"Die wichtigsten Informationen für eine entspannte Zeit im ENGEL SPA.",
  conciergeEyebrow:"IHR ENGEL SPA CONCIERGE", conciergeTitle:"Ihre Auszeit. Unser Anliegen.",
  conciergeText:"Teilen Sie uns mit, welches Treatment Sie sich wünschen und wann es Ihnen am besten passt. Wir prüfen die Verfügbarkeit und melden uns persönlich mit passenden Terminvorschlägen. Ihre Anfrage ist noch keine verbindliche Reservierung.",
  footerText:"engel am See · Hotel Engel am See · ENGEL SPA",
  areas:[
    {icon:"♨",title:"Pool & Wasserwelt",description:"Genießen Sie wohltuende Momente im Wasser und lassen Sie den Alltag für eine Weile hinter sich.",note:"Öffnungszeiten und Hinweise folgen"},
    {icon:"♨",title:"Sauna & Wärme",description:"Wärme, Ruhe und Zeit zum Durchatmen – entdecken Sie unsere Saunabereiche.",note:"Informationen folgen"},
    {icon:"⌂",title:"Ruhebereiche",description:"Ein Rückzugsort zwischen den Anwendungen oder einfach für einen stillen Moment zwischendurch.",note:"Bitte Ruhebereiche respektieren"},
    {icon:"◇",title:"Fitness & Bewegung",description:"Bleiben Sie in Bewegung und verbinden Sie Ihre Auszeit mit einer aktiven Pause.",note:"Ausstattung folgt"}
  ],
  treatments:[
    {category:"MASSAGE",name:"Entspannungsmassage",description:"Eine wohltuende Auszeit, um den Alltag hinter sich zu lassen.",duration:"50 Min.",price:""},
    {category:"BEAUTY",name:"Gesichtsbehandlung",description:"Pflegende Aufmerksamkeit für ein frisches Hautgefühl.",duration:"60 Min.",price:""},
    {category:"KÖRPER",name:"Körperritual",description:"Ein entspannendes Pflegeerlebnis von Kopf bis Fuß.",duration:"75 Min.",price:""}
  ],
  faqs:[
    {icon:"◷",question:"Öffnungszeiten",answer:"Die konkreten Öffnungszeiten der SPA-Bereiche werden hier nach Freigabe veröffentlicht."},
    {icon:"♡",question:"SPA-Etikette",answer:"Bitte nehmen Sie Rücksicht auf andere Gäste und begegnen Sie den Ruhebereichen mit Achtsamkeit."},
    {icon:"✧",question:"Vor Ihrem Treatment",answer:"Bitte finden Sie sich rechtzeitig vor Ihrem bestätigten Behandlungstermin ein."},
    {icon:"☎",question:"Fragen?",answer:"Unser Team an der Rezeption hilft Ihnen gerne bei Fragen rund um Ihren SPA-Aufenthalt."}
  ]
};
let content = structuredClone(DEFAULTS);
let areasDraft = [], treatmentsDraft = [], faqDraft = [];

function setText(id,value){ if($(id)) $(id).textContent=value??""; }
function escapeHtml(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showGuest(){guestView.hidden=false;adminView.hidden=true;$("siteHeader").hidden=false;document.title="engel am See · ENGEL SPA";}
function showAdmin(){guestView.hidden=true;adminView.hidden=false;$("siteHeader").hidden=true;document.title="ENGEL SPA · Team";}
if(teamMode) showAdmin(); else showGuest();

function renderPublic(){
  ["heroEyebrow","heroTitle","heroText","introEyebrow","introTitle","spaIntro","areasEyebrow","areasTitle","areasLead","treatmentsEyebrow","treatmentsTitle","treatmentsLead","faqEyebrow","faqTitle","faqLead","conciergeEyebrow","conciergeTitle","conciergeText","footerText"].forEach(k=>setText(k,content[k]??DEFAULTS[k]));
  $("areaGrid").innerHTML=(content.areas||[]).map(a=>`<article class="card"><div class="card-icon">${escapeHtml(a.icon||"✧")}</div><h3>${escapeHtml(a.title)}</h3><p>${escapeHtml(a.description)}</p><span class="meta">${escapeHtml(a.note||"")}</span></article>`).join("");
  $("treatmentGrid").innerHTML=(content.treatments||[]).map(t=>`<article class="treatment"><span class="treatment-kicker">${escapeHtml(t.category||"TREATMENT")}</span><h3>${escapeHtml(t.name)}</h3><p>${escapeHtml(t.description)}</p><span class="duration">${escapeHtml(t.duration||"")}${t.price?` · ${escapeHtml(t.price)}`:""}</span></article>`).join("");
  $("faqGrid").innerHTML=(content.faqs||[]).map(f=>`<article class="card"><div class="card-icon">${escapeHtml(f.icon||"✧")}</div><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></article>`).join("");
  const select=$("treatment"); const previous=select.value;
  select.innerHTML='<option value="">Bitte auswählen</option>'+ (content.treatments||[]).map(t=>`<option>${escapeHtml(t.name)}</option>`).join('')+'<option>Ich bin noch unentschlossen</option>';
  if(previous) select.value=previous;
}
async function loadContent(){
  try{const snap=await getDoc(doc(db,"spa","content"));if(snap.exists())content={...structuredClone(DEFAULTS),...snap.data()};}
  catch(e){console.error("Content load",e);}
  renderPublic();
}
loadContent();

$("openRequest").addEventListener("click",()=>$("requestModal").classList.add("open"));
$("closeRequest").addEventListener("click",()=>$("requestModal").classList.remove("open"));
$("requestModal").addEventListener("click",e=>{if(e.target===$("requestModal"))$("requestModal").classList.remove("open")});
$("date").min=new Date().toISOString().slice(0,10);

$("requestForm").addEventListener("submit",async e=>{
  e.preventDefault(); const feedback=$("formFeedback"); feedback.textContent="";
  if(!$("requestForm").reportValidity())return;
  const request={treatment:$("treatment").value,requestedDate:$("date").value,timePreference:$("timePreference").value,alternative:$("alternative").value.trim(),guestName:$("guestName").value.trim(),room:$("room").value.trim(),message:$("message").value.trim(),privacyAccepted:$("privacy").checked,status:"Neu",createdAt:serverTimestamp()};
  const button=$("sendRequest");button.disabled=true;button.textContent="Anfrage wird übermittelt …";
  try{
    await addDoc(collection(db,"spaRequests"),request);
    feedback.textContent="Vielen Dank! Ihre Anfrage ist bei unserem Team eingegangen. Wir prüfen die Verfügbarkeit und melden uns mit passenden Terminvorschlägen.";
    $("requestForm").reset();$("date").min=new Date().toISOString().slice(0,10);
  }catch(err){console.error(err);feedback.textContent="Das hat leider nicht funktioniert. Bitte versuchen Sie es erneut oder wenden Sie sich direkt an die Rezeption.";}
  finally{button.disabled=false;button.textContent="Anfrage senden ↗";}
});

$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();loginFeedback.textContent="Anmeldung läuft …";
  try{await signInWithEmailAndPassword(auth,$("loginEmail").value.trim(),$("loginPassword").value);loginFeedback.textContent="";}
  catch(err){console.error(err);loginFeedback.textContent="Anmeldung fehlgeschlagen. Bitte Zugangsdaten prüfen.";}
});
$("logoutButton").addEventListener("click",()=>signOut(auth));
onAuthStateChanged(auth,async user=>{
  if(!teamMode)return;
  loginPanel.hidden=!!user;adminContent.hidden=!user;
  $("adminStatus").textContent=user?`Angemeldet: ${user.email}`:"Nicht angemeldet";
  if(user){await loadRequests();await loadEditor();}
});

document.querySelectorAll(".admin-tabs button").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".admin-tabs button").forEach(b=>b.classList.toggle("active",b===btn));
  document.querySelectorAll(".admin-panel").forEach(p=>p.classList.toggle("active",p.id===btn.dataset.tab+"Panel"));
}));

async function loadRequests(){
  const target=$("requestList");target.innerHTML='<p class="muted">Anfragen werden geladen …</p>';
  try{
    const q=query(collection(db,"spaRequests"),orderBy("createdAt","desc"));const snap=await getDocs(q);
    if(snap.empty){target.innerHTML='<p class="muted">Noch keine Anfragen vorhanden.</p>';return;}
    target.innerHTML=snap.docs.map(d=>{
      const r=d.data(),date=r.requestedDate?new Date(r.requestedDate+"T12:00:00").toLocaleDateString("de-DE"):"–";
      const created=r.createdAt?.toDate?r.createdAt.toDate().toLocaleString("de-DE"):"";
      return `<article class="request-item"><div><h3>${escapeHtml(r.guestName||"Gast")} · Zimmer ${escapeHtml(r.room||"–")}</h3><p><strong>${escapeHtml(r.treatment||"")}</strong> · ${date} · ${escapeHtml(r.timePreference||"Flexibel")}</p><p>${escapeHtml(r.alternative||"")}</p><p>${escapeHtml(r.message||"")}</p><p>Eingegangen: ${escapeHtml(created)}</p><small>ID: ${escapeHtml(d.id)}</small></div><div class="request-actions"><label>Status<select data-status="${d.id}">${["Neu","In Bearbeitung","Terminvorschlag gesendet","Bestätigt","Abgelehnt","Erledigt"].map(s=>`<option ${r.status===s?"selected":""}>${s}</option>`).join("")}</select></label><button class="secondary" data-save-status="${d.id}" type="button">Status speichern</button></div></article>`;
    }).join("");
    target.querySelectorAll("[data-save-status]").forEach(btn=>btn.addEventListener("click",async()=>{
      const id=btn.dataset.saveStatus,status=target.querySelector(`[data-status="${id}"]`).value;btn.disabled=true;
      try{await updateDoc(doc(db,"spaRequests",id),{status});btn.textContent="Gespeichert";}
      catch(e){console.error(e);btn.textContent="Fehler";}
      finally{btn.disabled=false;}
    }));
  }catch(e){console.error(e);target.innerHTML='<p class="muted">Anfragen konnten nicht geladen werden. Bitte Firestore-Berechtigungen prüfen.</p>';}
}
$("refreshRequests").addEventListener("click",loadRequests);

function fillGeneral(){
 const fields={editHeroEyebrow:"heroEyebrow",editHeroTitle:"heroTitle",editHeroText:"heroText",editIntroEyebrow:"introEyebrow",editIntroTitle:"introTitle",editIntro:"intro",editAreasTitle:"areasTitle",editAreasLead:"areasLead",editTreatmentsTitle:"treatmentsTitle",editTreatmentsLead:"treatmentsLead",editFaqTitle:"faqTitle",editFaqLead:"faqLead",editConciergeTitle:"conciergeTitle",editConciergeText:"conciergeText",editFooterText:"footerText"};
 Object.entries(fields).forEach(([id,key])=>$(id).value=content[key]??"");
}
async function saveContent(patch,feedbackId){
 try{content={...content,...patch};await setDoc(doc(db,"spa","content"),content);renderPublic();$(feedbackId).textContent="Gespeichert – die Änderungen sind jetzt auf der SPA-Seite sichtbar.";}
 catch(e){console.error(e);$(feedbackId).textContent="Speichern fehlgeschlagen. Bitte Berechtigungen prüfen.";}
}
$("generalForm").addEventListener("submit",async e=>{
 e.preventDefault();const fields={editHeroEyebrow:"heroEyebrow",editHeroTitle:"heroTitle",editHeroText:"heroText",editIntroEyebrow:"introEyebrow",editIntroTitle:"introTitle",editIntro:"intro",editAreasTitle:"areasTitle",editAreasLead:"areasLead",editTreatmentsTitle:"treatmentsTitle",editTreatmentsLead:"treatmentsLead",editFaqTitle:"faqTitle",editFaqLead:"faqLead",editConciergeTitle:"conciergeTitle",editConciergeText:"conciergeText",editFooterText:"footerText"};
 const patch={};Object.entries(fields).forEach(([id,key])=>patch[key]=$(id).value.trim());await saveContent(patch,"generalFeedback");
});
function renderEditor(containerId,items,type){
 const configs=type==="areas"?[{k:"icon",l:"Icon"},{k:"title",l:"Titel"},{k:"description",l:"Beschreibung",area:true},{k:"note",l:"Zusatz / Hinweis"}]:type==="treatments"?[{k:"category",l:"Kategorie"},{k:"name",l:"Treatment-Name"},{k:"description",l:"Beschreibung",area:true},{k:"duration",l:"Dauer"},{k:"price",l:"Preis"}]:[{k:"icon",l:"Icon"},{k:"question",l:"Frage / Überschrift"},{k:"answer",l:"Antwort",area:true}];
 $(containerId).innerHTML=items.map((item,i)=>`<div class="editor-item" data-index="${i}"><div class="editor-item-head"><span>${type==="areas"?"SPA-Bereich":type==="treatments"?"Treatment":"FAQ"} ${i+1}</span><button class="danger" type="button" data-remove="${i}">Entfernen</button></div><div class="admin-grid">${configs.map(c=>`<label class="${c.area?"wide":""}">${c.l}${c.area?`<textarea data-field="${c.k}">${escapeHtml(item[c.k]||"")}</textarea>`:`<input data-field="${c.k}" value="${escapeHtml(item[c.k]||"")}">`}</label>`).join("")}</div></div>`).join("");
 $(containerId).querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{items.splice(Number(b.dataset.remove),1);renderEditor(containerId,items,type);}));
}
function readEditor(containerId,type){
 return [...$(containerId).querySelectorAll(".editor-item")].map(el=>{const obj={};el.querySelectorAll("[data-field]").forEach(f=>obj[f.dataset.field]=f.value.trim());return obj;});
}
async function loadEditor(){
 fillGeneral();areasDraft=structuredClone(content.areas||[]);treatmentsDraft=structuredClone(content.treatments||[]);faqDraft=structuredClone(content.faqs||[]);
 renderEditor("areaEditor",areasDraft,"areas");renderEditor("treatmentEditor",treatmentsDraft,"treatments");renderEditor("faqEditor",faqDraft,"faq");
}
$("addArea").addEventListener("click",()=>{areasDraft=readEditor("areaEditor","areas");areasDraft.push({icon:"✧",title:"Neuer Bereich",description:"Beschreibung ergänzen",note:""});renderEditor("areaEditor",areasDraft,"areas");});
$("addTreatment").addEventListener("click",()=>{treatmentsDraft=readEditor("treatmentEditor","treatments");treatmentsDraft.push({category:"TREATMENT",name:"Neues Treatment",description:"Beschreibung ergänzen",duration:"",price:""});renderEditor("treatmentEditor",treatmentsDraft,"treatments");});
$("addFaq").addEventListener("click",()=>{faqDraft=readEditor("faqEditor","faq");faqDraft.push({icon:"✧",question:"Neue Frage",answer:"Antwort ergänzen"});renderEditor("faqEditor",faqDraft,"faq");});
$("saveAreas").addEventListener("click",async()=>{areasDraft=readEditor("areaEditor","areas");await saveContent({areas:areasDraft},"areasFeedback");});
$("saveTreatments").addEventListener("click",async()=>{treatmentsDraft=readEditor("treatmentEditor","treatments");await saveContent({treatments:treatmentsDraft},"treatmentsFeedback");});
$("saveFaq").addEventListener("click",async()=>{faqDraft=readEditor("faqEditor","faq");await saveContent({faqs:faqDraft},"faqFeedback");});
