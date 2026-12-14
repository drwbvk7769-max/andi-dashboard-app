'use strict';
const todoModule = (() => {
  const key = 'andi.todos.v1';
  const levels = ['Hoch', 'Mittel', 'Niedrig'];
  const dateInput = document.createElement('input');
  dateInput.type = 'date';

  function valid(task) {
    if (!task || typeof task.title !== 'string' || !task.title.trim() ||
        task.title.length > 180 || !levels.includes(task.priority) ||
        typeof task.done !== 'boolean' || typeof task.due !== 'string') return false;
    dateInput.value = task.due;
    return !task.due || (/^\d{4}-\d{2}-\d{2}$/.test(task.due) && dateInput.value === task.due);
  }

  function mount(root, preview = false) {
    root.innerHTML = preview ? '' : `
      <form class="card task-form">
        <h2>Neue Aufgabe</h2>
        <label>Aufgabe<input name="task" required maxlength="180" placeholder="Was steht an?"></label>
        <label>Priorität<select name="priority">
          <option>Hoch</option><option selected>Mittel</option><option>Niedrig</option>
        </select></label>
        <label>Fällig am (optional)<input name="due" type="date" max="9999-12-31"></label>
        <button class="primary">Hinzufügen</button>
        <button type="button" hidden>Abbrechen</button>
      </form>`;
    const form = root.querySelector('form');
    const list = document.createElement('div');
    if (!preview) list.className = 'card';
    const error = document.createElement('p');
    error.className = 'error';
    error.setAttribute('role','alert');
    root.append(error, list);
    let tasks, snapshot, editing = null;
    try {
      snapshot = localStorage.getItem(key);
      tasks = snapshot === null ? [] : JSON.parse(snapshot);
      if (!Array.isArray(tasks) || !tasks.every(valid)) throw new Error();
    } catch {
      error.textContent = 'Aufgaben konnten nicht geladen werden. Prüfe den Browserspeicher. Vorhandene Daten bleiben unverändert.';
      if (form) form.hidden = true;
      return;
    }

    function reset(task = null) {
      editing = task;
      form.reset();
      form.querySelector('h2').textContent = task ? 'Aufgabe bearbeiten' : 'Neue Aufgabe';
      form.querySelector('.primary').textContent = task ? 'Speichern' : 'Hinzufügen';
      form.querySelector('[type=button]').hidden = !task;
      if (task) {
        form.elements.task.value = task.title;
        form.elements.priority.value = task.priority;
        form.elements.due.value = task.due;
        form.elements.task.focus();
        form.scrollIntoView({block:'center'});
      }
    }

    function save(next) {
      try {
        if (localStorage.getItem(key) !== snapshot) {
          error.textContent = 'Aufgaben wurden anderswo geändert. Öffne den Reiter erneut.';
          return false;
        }
        const data = JSON.stringify(next);
        localStorage.setItem(key, data);
        snapshot = data;
      } catch {
        error.textContent = 'Speichern fehlgeschlagen. Prüfe Speicherplatz und Browser-Einstellungen.';
        return false;
      }
      tasks = next;
      error.textContent = '';
      draw();
      return true;
    }

    function draw() {
      const open = tasks.filter(t => !t.done);
      list.replaceChildren();
      const heading = document.createElement('h2');
      heading.textContent = open.length + ' offen';
      list.append(heading);
      if (!open.length && (preview || !tasks.length)) {
        list.append('Keine offenen Aufgaben.');
      }
      for (const task of preview ? open.slice(0, 2) : [...open, ...tasks.filter(t => t.done)]) {
        const row = document.createElement('div');
        row.className = 'task-row';
        row.innerHTML = `<label><input type="checkbox"><span></span></label>
          <p class="small"><b></b></p>`;
        row.querySelector('span').textContent = task.title;
        const badge = row.querySelector('b');
        badge.textContent = task.priority;
        badge.className = 'level-' + levels.indexOf(task.priority);
        if (task.due) badge.after(' · Fällig am ' + task.due.split('-').reverse().join('.'));
        const box = row.querySelector('input');
        box.checked = task.done;
        box.onchange = () => {
          const updated = {...task, done: box.checked};
          if (!save(tasks.map(t => t === task ? updated : t))) box.checked = task.done;
          else if (editing === task) editing = updated;
        };
        if (!preview) {
          const edit = document.createElement('button');
          edit.textContent = 'Bearbeiten';
          edit.onclick = () => reset(task);
          const remove = document.createElement('button');
          remove.textContent = 'Löschen';
          remove.onclick = () => {
            if (confirm('Aufgabe wirklich löschen?') &&
                save(tasks.filter(t => t !== task)) && editing === task) reset();
          };
          row.append(edit, remove);
        }
        list.append(row);
      }
    }

    if (form) {
      form.querySelector('[type=button]').onclick = () => reset();
      form.onsubmit = event => {
        event.preventDefault();
        const fields = form.elements;
        const task = {title: fields.task.value.trim(), priority: fields.priority.value,
          due: fields.due.value, done: editing?.done ?? false};
        if (!valid(task)) {
          error.textContent = 'Bitte gib eine Aufgabe und gegebenenfalls ein gültiges Datum ein.';
          return;
        }
        if (save(editing ? tasks.map(t => t === editing ? task : t) : [...tasks, task])) reset();
      };
    }
    draw();
  }
  return {storage:{key,valid}, id:'todos', emoji:'✅', name:'To-dos', mount};
})();



