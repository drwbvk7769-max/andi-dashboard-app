'use strict';
// Module definitions are independent of the UI; future API providers can replace placeholders.
const modules = [
 {id:'home',emoji:'🏠',name:'Startseite'},
 todoModule,
 {id:'football',emoji:'⚽',name:'Profifußball',description:'Ergebnisse, Spielpläne und Tabellen deiner Lieblingsligen.',rows:['Bundesliga','Champions League','Lieblingsverein']},
 {id:'amateur',emoji:'🥅',name:'Amateurfußball',description:'Dein Verein, deine Liga und die kommenden Spiele.',rows:['Mein Verein','Spielplan','Tabelle']},
 {id:'stocks',emoji:'📈',name:'Aktien',description:'Dein persönlicher Depotüberblick.',rows:['Depotwert','Tagesentwicklung','Unternehmensnachrichten']},
 {id:'world',emoji:'🌍',name:'Welt-News',description:'Die wichtigsten internationalen Entwicklungen.',rows:['Schlagzeilen','Politik & Wirtschaft','Wissenschaft & Technik']},
 {id:'local',emoji:'📍',name:'Lokale News',description:'Was in deiner Umgebung passiert.',rows:['Regionale Nachrichten','Veranstaltungen','Verkehr']},
 {id:'calendar',emoji:'📅',name:'Kalender',description:'Deine Termine und Erinnerungen an einem Ort.',rows:['Heute','Nächste Termine','Erinnerungen']},
 {id:'mail',emoji:'📧',name:'E-Mails',description:'Wichtige Nachrichten ohne Ablenkung.',rows:['Dringend','Ungelesen','Zur späteren Bearbeitung']},
 {id:'fitness',emoji:'❤️',name:'Fitness',description:'Deine Apple-Watch- und Gesundheitsdaten.',rows:['Schlaf','Ruhepuls','HRV','Schritte','Training']}
 ,trainingModule, nutritionModule
];
const nav=document.querySelector('#nav'),content=document.querySelector('#content');
let active='home';
const clockFormatter=new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit'});
function updateClock(){if(active==='home') dashboard.tick();}
function card(title,tag,body,cls=''){return `<article class="card ${cls}"><div class="card-head"><h2>${title}</h2><span class="tag">${tag}</span></div>${body}</article>`;}
function render() {
  const module = modules.find(m => m.id === active);
  for (const btn of nav.querySelectorAll('button')) {
    if (btn.dataset.id === active) {
      btn.setAttribute('aria-current','page');
      btn.scrollIntoView({block:'nearest'});
    } else btn.removeAttribute('aria-current');
  }
  if (active === 'home') {
    dashboard.mount(content);
  } else {
    content.innerHTML = `<div class="eyebrow">DEIN DASHBOARD / BEREICH</div>
      <h1>${module.emoji} ${module.name}</h1><div id="section"></div>
      <button class="back" id="back">Zur Startseite</button>`;
    const section = document.querySelector('#section');
    if (module.mount) {
      section.id = module.id === 'todos' ? 'tasks' : module.id;
      module.mount(section);
    } else {
      const rows = module.rows.map(row =>
        `<div class="module-row"><span>${row}</span><span>–</span></div>`).join('');
      section.innerHTML = `<p class="module-intro">${module.description}</p>
        ${card('Übersicht','Platzhalter',rows)}
        <p class="module-intro">Dieser Bereich ist vorbereitet. Es ist noch keine Datenquelle verbunden.</p>`;
    }
    document.querySelector('#back').onclick = () => go('home');
  }
  document.title = module.name + ' · Andi Dashboard';
}
function go(id){if(!modules.some(m=>m.id===id))return;active=id;render();window.scrollTo(0,0);}
for(const module of modules){const btn=document.createElement('button');btn.className='nav-button';btn.type='button';btn.dataset.id=module.id;btn.setAttribute('aria-label',module.name);btn.title=module.name;btn.textContent=module.emoji;btn.addEventListener('click',()=>go(module.id));nav.append(btn);}
render();setInterval(updateClock,1000);document.addEventListener('visibilitychange',updateClock);
if('serviceWorker' in navigator && location.protocol!=='file:'){navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline-Modus konnte nicht registriert werden',e));}


