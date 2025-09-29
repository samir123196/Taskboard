let TASKS = [];
let FILTER = 'all'; // all | active | completed
let QUERY = '';

const el = (id) => document.getElementById(id);
const tasksEl = el('tasks');

function showToast(msg) {
  const t = el('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 2200);
}

async function api(path, opts = {}) {
  const res = await fetch(path, opts);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.status === 204 ? null : res.json();
}

async function load() {
  const [tasks, stats] = await Promise.all([
    api('/api/tasks'),
    api('/api/stats')
  ]);
  TASKS = tasks;
  el('statTotal').textContent = stats.total;
  el('statDone').textContent = stats.completed;
  el('statPending').textContent = stats.pending;
  render();
}

function render() {
  // filter + search
  let list = TASKS;
  if (FILTER === 'active') list = list.filter(t => !t.done);
  if (FILTER === 'completed') list = list.filter(t => t.done);
  if (QUERY) list = list.filter(t => t.title.toLowerCase().includes(QUERY));

  tasksEl.innerHTML = '';
  if (!list.length) {
    tasksEl.innerHTML = `<li class="text-sm text-gray-500 px-2 py-4">No tasks match.</li>`;
    return;
  }

  for (const t of list) {
    const li = document.createElement('li');
    li.className = 'bg-white border border-gray-200 rounded-xl shadow-soft px-4 py-3 flex items-center gap-3';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!t.done;
    cb.className = 'h-4 w-4 accent-blue-600';
    cb.onchange = async () => {
      try { await api(`/api/tasks/${t.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ done: cb.checked }) }); await load(); }
      catch { showToast('Failed to update task'); cb.checked = !cb.checked; }
    };

    const title = document.createElement('input');
    title.value = t.title;
    title.className = `flex-1 bg-transparent outline-none ${t.done ? 'line-through text-gray-400' : 'text-gray-800'}`;
    title.onblur = async () => {
      const newTitle = title.value.trim();
      if (newTitle && newTitle !== t.title) {
        try { await api(`/api/tasks/${t.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: newTitle }) }); await load(); }
        catch { showToast('Failed to rename'); title.value = t.title; }
      } else { title.value = t.title; }
    };

    const del = document.createElement('button');
    del.textContent = 'Delete';
    del.className = 'text-sm px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100';
    del.onclick = async () => {
      if (!confirm('Delete this task?')) return;
      try { await api(`/api/tasks/${t.id}`, { method: 'DELETE' }); await load(); }
      catch { showToast('Failed to delete'); }
    };

    li.append(cb, title, del);
    tasksEl.append(li);
  }
}

// Add form
document.getElementById('newTaskForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = el('title');
  const title = input.value.trim();
  if (!title) return;
  try {
    await api('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
    input.value = '';
    await load();
  } catch {
    showToast('Failed to add task');
  }
});

// Filters
for (const btn of document.querySelectorAll('.filter-btn')) {
  btn.addEventListener('click', () => {
    for (const b of document.querySelectorAll('.filter-btn')) b.classList.remove('bg-blue-50','text-blue-700');
    btn.classList.add('bg-blue-50','text-blue-700');
    FILTER = btn.getAttribute('data-filter');
    render();
  });
}
document.querySelector('.filter-btn[data-filter="all"]').classList.add('bg-blue-50','text-blue-700');

// Search
document.getElementById('search').addEventListener('input', (e) => {
  QUERY = e.target.value.trim().toLowerCase();
  render();
});

load();
