'use strict';
const dashboard = (() => {
  const key = 'andi.layout.v1';
  const cards = [
    ['brief','Tagesbriefing','#bba6ff','<p>Heute im Fokus · Wochenplanung am Morgen, Fußballtraining am Abend.</p>'],
    ['tasksToday','Offene Aufgaben','#72e6ca','<div id="preview"></div>'],
    ['events','Heute im Kalender','#96baff','<p><b>09:00</b> Wochenplanung · 30 Min.</p><p><b>18:30</b> Fußballtraining · Sportplatz</p>'],
    ['portfolio','Depot','#70dfb2','<strong>12.480 €</strong><small>+0,84 % heute</small>',true],
    ['sleep','Schlaf','#b6a4ff','<strong>7 h 20 min</strong><small>4.820 Schritte</small>',true],
    ['emails','E-Mails','#8bcaff','<strong>5 ungelesen</strong><small>2 wichtig</small>',true],
    ['sport','Training','#ffb47d','<strong>18:30 Uhr</strong><small>Fußball · 90 Min.</small>',true],
    ['footballToday','Fußball','#b5df82','<p><b>Profis</b> Dortmund – Mainz · 20:30</p><p><b>Amateure</b> SV West – FC Süd · So 15:00</p>'],
    ['headlines','Nachrichten','#ffa6b7','<p><b>Welt</b> Klimagipfel startet in Paris</p><p><b>Lokal</b> Stadt erweitert Radwegenetz</p>']
  ];
  const byId = new Map(cards.map(c => [c[0], c]));
  const day = new Intl.DateTimeFormat('de-DE',{weekday:'long'});
  const date = new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'long'});
  function tick() {
    const now = new Date();
    document.querySelector('#clock').textContent = clockFormatter.format(now);
    document.querySelector('#weekday').textContent = day.format(now);
    document.querySelector('#date').textContent = date.format(now);
  }

  function load() {
    let saved = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(parsed)) saved = parsed;
    } catch { /* Standardansicht bleibt verfügbar. */ }
    const remaining = new Set(byId.keys());
    const layout = [];
    for (const item of saved) {
      if (remaining.delete(item?.id)) layout.push({id:item.id, hidden:item.hidden === true});
    }
    for (const id of remaining) layout.push({id, hidden:false});
    return layout;
  }

  function mount(root) {
    root.innerHTML = `
      <header class="daily">
        <time id="clock"></time>
        <div><strong id="weekday"></strong><div id="date"></div></div>
        <button id="weather" aria-haspopup="dialog" aria-label="Wetterdetails, Beispiel">🌤️ 6°<small>Beispiel</small></button>
      </header>
      <div id="board"></div>
      <button id="customize">⚙ Dashboard anpassen</button>
      <dialog id="details" aria-labelledby="weather-title">
        <h2 id="weather-title">Wetter · Beispiel</h2>
        <p>Beispielort · Wolkig · 6 °C</p>
        <div class="forecast"><div>Vormittag<b>4°</b></div><div>Mittag<b>7°</b></div><div>Abend<b>3°</b></div></div>
        <form method="dialog"><button class="back">Schließen</button></form>
      </dialog>
      <dialog id="layout" aria-labelledby="layout-title">
        <h2 id="layout-title">Dashboard anpassen</h2>
        <p>Häkchen zeigen Karten an. Mit den Pfeilen änderst du die Reihenfolge.</p>
        <div id="choices"></div>
        <p class="error" role="alert"></p>
        <form method="dialog"><button class="back">Abbrechen</button>
          <button type="button" class="back" id="saveLayout">Speichern</button></form>
        <section class="backup">
          <h2>Datensicherung</h2>
          <p>Nur gespeicherte Aufgaben und Karteneinstellungen. Die JSON-Datei ist unverschlüsselt. Speichere sie außerhalb des Projekts auf deinem Gerät.</p>
          <button type="button" class="back" id="exportBackup">Exportieren</button>
          <button type="button" class="back" id="importBackup">Importieren</button>
          <input type="file" id="backupFile" accept=".json,application/json" hidden>
          <p id="backupStatus" role="status"></p>
        </section>
      </dialog>`;
    tick();
    const board = root.querySelector('#board');
    function draw(layout) {
      board.replaceChildren();
      let partner;
      for (const {id,hidden} of layout) {
        if (hidden) continue;
        const [,title,color,body,half] = byId.get(id);
        const tile = document.createElement('article');
        tile.id = id;
        tile.style.setProperty('--tone', color);
        const task = id === 'tasksToday';
        tile.innerHTML = `<header><h2>${title}</h2>${task ?
          '<button id="manage">Alle öffnen ›</button>' : '<small>Beispiel</small>'}</header>${body}`;
        if (half && partner) {
          partner.className = tile.className = 'half';
          partner = null;
        } else partner = half ? tile : null;
        board.append(tile);
        if (task) {
          todoModule.mount(tile.querySelector('#preview'), true);
          tile.querySelector('button').onclick = () => go('todos');
        }
      }
      if (!board.children.length) board.textContent = 'Alle Karten sind ausgeblendet.';
    }
    draw(load());
    root.querySelector('#weather').onclick = () => root.querySelector('#details').showModal();
    const dialog = root.querySelector('#layout');
    const choices = dialog.querySelector('#choices');
    andiBackup.attach(dialog, () => {
      draft = load();
      options();
      draw(draft);
    });
    let draft;
    function options() {
      choices.replaceChildren();
      draft.forEach((item,i) => {
        const name = byId.get(item.id)[1];
        const row = document.createElement('div');
        row.innerHTML = `<label><input type="checkbox">${name}</label>`;
        const check = row.querySelector('input');
        check.checked = !item.hidden;
        check.onchange = () => item.hidden = !check.checked;
        for (const delta of [-1,1]) {
          const button = document.createElement('button');
          const j = i + delta;
          button.disabled = !draft[j];
          button.textContent = delta < 0 ? '↑' : '↓';
          button.setAttribute('aria-label',name + (delta < 0 ? ' nach oben' : ' nach unten'));
          button.onclick = () => {
            [draft[i],draft[j]] = [draft[j],draft[i]];
            options();
            choices.children[j].querySelector('input').focus();
          };
          row.append(button);
        }
        choices.append(row);
      });
    }
    root.querySelector('#customize').onclick = () => {
      draft = load();
      options();
      dialog.querySelector('.error').textContent = '';
      dialog.showModal();
    };
    dialog.querySelector('#saveLayout').onclick = () => {
      try { localStorage.setItem(key,JSON.stringify(draft)); }
      catch {
        dialog.querySelector('.error').textContent = 'Speichern nicht möglich. Prüfe deinen Browserspeicher.';
        return;
      }
      dialog.close();
      draw(draft);
    };
  }
  return {mount,tick,storage:{key,ids:[...byId.keys()]}};
})();
