const $ = (s)=>document.querySelector(s);
const $$ = (s)=>[...document.querySelectorAll(s)];
const pageNames={dashboard:"Dashboard",stundenplan:"Stundenplan",klassenbuch:"Klassenbuch",anwesenheit:"Anwesenheit",noten:"Noten",aufgaben:"Aufgaben",kalender:"Kalender",nachrichten:"Nachrichten",dateien:"Dateien",ankundigungen:"Ankündigungen",personen:"Personenverwaltung",klassen:"Klassen & Gruppen",verwaltung:"Schulverwaltung"};
const pages={
 stundenplan:["Stundenplan","Deine Unterrichtsübersicht für die Woche."],
 klassenbuch:["Klassenbuch","Unterrichtsinhalte, Hausaufgaben und Einträge verwalten."],
 anwesenheit:["Anwesenheit","Anwesenheit und Fehlzeiten dokumentieren."],
 noten:["Notenbuch","Leistungen und Bewertungen übersichtlich verwalten."],
 aufgaben:["Aufgaben","Aufgaben erstellen, verteilen und nachverfolgen."],
 kalender:["Kalender","Schultermine, Prüfungen und Veranstaltungen."],
 nachrichten:["Nachrichten","Kommunikation innerhalb deiner Schule."],
 dateien:["Dateien","Dokumente und Unterrichtsmaterialien."],
 ankundigungen:["Ankündigungen","Wichtige Mitteilungen für die Schulgemeinschaft."],
 personen:["Personenverwaltung","Benutzer hinzufügen und Rollen verwalten."],
 klassen:["Klassen & Gruppen","Klassen, Kurse und Arbeitsgruppen organisieren."],
 verwaltung:["Schulverwaltung","Einstellungen und zentrale Schulorganisation."]
};
function showPage(key){
 $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===key));
 $("#crumb").textContent=pageNames[key]||"Dashboard";
 if(key==="dashboard"){ $("#pageTitle").textContent="Guten Tag, Usta 👋";$("#pageSubtitle").textContent="Hier ist die Übersicht deiner Schule.";$("#pageContent").innerHTML=dashboardHTML;wireDynamic();return;}
 const p=pages[key]||["Dashboard",""];
 $("#pageTitle").textContent=p[0];$("#pageSubtitle").textContent=p[1];
 const admin=["personen","klassen","verwaltung"].includes(key);
 $("#pageContent").innerHTML=`
 <section class="panel"><div class="panel-heading"><div><h2>${p[0]}</h2><p>${p[1]}</p></div>${key==="personen"?'<button class="btn btn-primary" id="pageAdd">＋ Person hinzufügen</button>':''}</div>
 <div class="empty-state"><div class="empty-symbol">${({stundenplan:"▤",klassenbuch:"▣",anwesenheit:"✓",noten:"◈",aufgaben:"☷",kalender:"▦",nachrichten:"✉",dateien:"▱",ankundigungen:"◉",personen:"♙",klassen:"▦",verwaltung:"⚙"})[key]||"▦"}</div><h3>${key==="personen"?"Personen deiner Schule":p[0]}</h3><p>${key==="personen"?"Hier verwaltest du Lehrkräfte, Schüler, Eltern und weitere Mitarbeitende.":"Dieser Bereich ist vorbereitet. Die Datenbank- und Rollenfunktionen werden als nächster Schritt verbunden."}</p>${key==="personen"?'<button class="btn btn-primary" id="emptyAdd">＋ Neue Person</button>':''}</div></section>`;
 $("#pageAdd")?.addEventListener("click",openModal);$("#emptyAdd")?.addEventListener("click",openModal);
}
const dashboardHTML=$("#pageContent").innerHTML;
function wireDynamic(){
 $$("[data-open]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.open)));
}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>{showPage(b.dataset.page);$("#sidebar").classList.remove("open")}));
wireDynamic();
function openModal(){$("#modal").classList.add("show")}
function closeModal(){$("#modal").classList.remove("show")}
$("#quickAdd").addEventListener("click",openModal);$("#modalClose").addEventListener("click",closeModal);
$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")closeModal()});
function slug(v){return v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,".").replace(/^\.+|\.+$/g,"")}
function updateEmail(){const a=slug($("#firstName").value)||"vorname",b=slug($("#lastName").value)||"nachname";$("#generatedEmail").textContent=`${a}.${b}@school.com`}
$("#firstName").addEventListener("input",updateEmail);$("#lastName").addEventListener("input",updateEmail);
$("#personForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#firstName").value+" "+$("#lastName").value;const email=$("#generatedEmail").textContent;closeModal();e.target.reset();updateEmail();toast(`${name} wurde lokal zur Vorschau hinzugefügt (${email}).`)});
function toast(msg){$("#toast").textContent=msg;$("#toast").classList.add("show");setTimeout(()=>$("#toast").classList.remove("show"),3500)}
$("#themeToggle").addEventListener("click",()=>{document.body.classList.toggle("light");$("#themeToggle small").textContent=document.body.classList.contains("light")?"Light":"Dark"});
$("#quickRole").addEventListener("click",()=>{const roles=["Schulleitung","Lehrkraft","Schüler","Eltern"];const current=roles.indexOf($("#roleLabel").textContent);const next=roles[(current+1)%roles.length];$("#roleLabel").textContent=next;$("#quickRole").textContent="Ansicht: "+next+"⌄";toast("Vorschauansicht: "+next)});
$("#menuBtn").addEventListener("click",()=>$("#sidebar").classList.add("open"));$("#closeSidebar").addEventListener("click",()=>$("#sidebar").classList.remove("open"));
const d=new Date();$("#todayLabel").textContent=d.toLocaleDateString("de-DE",{weekday:"long",day:"numeric",month:"long"}).toUpperCase();
