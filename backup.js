'use strict';
// Lokale JSON-Schnittstelle ohne Netzwerkzugriff oder automatischen Import.
const andiBackup = (() => {
  const {key: tasksKey, valid} = todoModule.storage;
  const {key: layoutKey, ids} = dashboard.storage;

  function check(data) {
    const seen = new Set();
    if (data?.format !== 'andi-dashboard' || data.version !== 1 ||
        !Array.isArray(data.tasks) || !Array.isArray(data.layout) ||
        !data.tasks.every(t => valid(t) && Object.keys(t).length === 4) ||
        !data.layout.every(item => {
          if (!ids.includes(item?.id) || typeof item.hidden !== 'boolean' ||
              Object.keys(item).length !== 2 || seen.has(item.id)) return false;
          seen.add(item.id);
          return true;
        })) throw new Error('Ungültige oder unbekannte Sicherung.');
    return {format:data.format, version:1, tasks:data.tasks, layout:data.layout};
  }

  function exportJSON() {
    const read = key => JSON.parse(localStorage.getItem(key) ?? '[]');
    return JSON.stringify(check({format:'andi-dashboard', version:1,
      tasks:read(tasksKey), layout:read(layoutKey)}), null, 2);
  }

  function restoreEmpty(json) {
    const data = check(JSON.parse(json));
    if ([tasksKey,layoutKey].some(k => localStorage.getItem(k) !== null))
      throw new Error('Wiederherstellung nur in einem leeren Profil möglich.');
    const tasks = JSON.stringify(data.tasks);
    localStorage.setItem(tasksKey, tasks);
    try {
      localStorage.setItem(layoutKey, JSON.stringify(data.layout));
    } catch (error) {
      if (localStorage.getItem(tasksKey) === tasks) localStorage.removeItem(tasksKey);
      throw error;
    }
  }
  function attach(dialog, refresh) {
    const file = dialog.querySelector('#backupFile');
    const status = dialog.querySelector('#backupStatus');
    dialog.addEventListener('close', () => { status.textContent = ''; });
    dialog.querySelector('#exportBackup').onclick = () => {
      try {
        const blob = new Blob([exportJSON()], {type:'application/json'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'andi-backup-' + new Date().toISOString().slice(0,10) + '.json';
        dialog.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        status.textContent = 'Download angefordert. Bitte prüfe deine Downloads.';
      } catch {
        status.textContent = 'Export fehlgeschlagen. Prüfe den lokalen Speicher.';
      }
    };
    dialog.querySelector('#importBackup').onclick = () => {
      file.value = '';
      file.click();
    };
    file.onchange = async () => {
      const selected = file.files[0];
      if (!selected) return;
      try {
        if (selected.size > 64 * 1024 * 1024) throw new Error();
        const json = await selected.text();
        if (!dialog.open || file.files[0] !== selected) return;
        const data = check(JSON.parse(json));
        if ([tasksKey,layoutKey].some(k => localStorage.getItem(k) !== null)) {
          status.textContent = 'Import nur bei leerem App-Speicher möglich. Vorhandene Daten bleiben erhalten.';
          return;
        }
        if (!confirm(`${data.tasks.length} Aufgaben und ${data.layout.length} Karteneinstellungen importieren? Ungespeicherte Änderungen am Layout werden verworfen.`)) {
          status.textContent = 'Import abgebrochen.';
          return;
        }
        restoreEmpty(json);
      } catch {
        status.textContent = 'Import fehlgeschlagen. Prüfe die JSON-Sicherung (max. 64 MB) und den freien Speicher.';
        return;
      }
      refresh();
      status.textContent = 'Sicherung importiert. Die Daten sind lokal gespeichert.';
    };
  }
  return {exportJSON, restoreEmpty, attach};
})();
