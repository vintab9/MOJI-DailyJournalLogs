const authView = document.querySelector('#auth-view');
const journalView = document.querySelector('#journal-view');
const authForm = document.querySelector('#auth-form');
const authError = document.querySelector('#auth-error');
const passwordInput = document.querySelector('#password');
const entryForm = document.querySelector('#entry-form');
const entryList = document.querySelector('#entry-list');
const entryMessage = document.querySelector('#entry-message');
const archiveMessage = document.querySelector('#archive-message');
const emptyState = document.querySelector('#empty-state');
const entryCount = document.querySelector('#entry-count');
const saveButton = document.querySelector('#save-button');
const cancelEditButton = document.querySelector('#cancel-edit');
const moodDisplay = {
  happy: '😊',
  calm: '😌',
  okay: '🙂',
  sad: '😔',
  tired: '😴',
};
let entries = [];
let editingId = null;

function clearJournalState() {
  entries = [];
  entryList.replaceChildren();
  entryCount.textContent = '0 pages';
  emptyState.hidden = false;
  archiveMessage.textContent = '';
  archiveMessage.classList.remove('error-message');
  resetEntryForm();
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Something went wrong. Please try again.');
  return result;
}

function showJournal(username) {
  clearJournalState();
  authView.hidden = true;
  journalView.hidden = false;
  document.querySelector('#signed-in-user').textContent = username;
  document.querySelector('#entry-date').value = new Date().toLocaleDateString('en-CA');
  loadEntries();
}

function showAuth() {
  clearJournalState();
  journalView.hidden = true;
  authView.hidden = false;
  authForm.reset();
  authError.textContent = '';
  passwordInput.type = 'password';
  document.querySelector('#show-password').checked = false;
}

async function loadEntries() {
  archiveMessage.textContent = '';
  archiveMessage.classList.remove('error-message');
  try {
    entries = await request('/api/journal-entries');
    renderEntries();
  } catch (error) {
    archiveMessage.textContent = error.message;
    archiveMessage.classList.add('error-message');
  }
}

function renderEntries() {
  entryList.replaceChildren();
  entryCount.textContent = `${entries.length} ${entries.length === 1 ? 'page' : 'pages'}`;
  emptyState.hidden = entries.length > 0;

  for (const entry of entries) {
    const id = entry._id;
    const tile = document.createElement('article');
    tile.className = 'entry-tile';
    tile.dataset.color = entry.background;

    const topLine = document.createElement('div');
    topLine.className = 'tile-topline';
    const date = document.createElement('p');
    date.className = 'tile-date';
    date.textContent = new Date(`${entry.date}T12:00:00`).toLocaleDateString(undefined, {
      weekday: 'short', month: 'long', day: 'numeric', year: 'numeric',
    });
    const mood = document.createElement('p');
    mood.className = 'tile-mood';
    mood.textContent = moodDisplay[entry.mood] || '';
    topLine.append(date, mood);

    const note = document.createElement('p');
    note.className = 'tile-note';
    note.textContent = entry.text;

    const meta = document.createElement('p');
    meta.className = 'tile-meta';
    meta.textContent = `Slept ${entry.sleep_hours}h ${entry.sleep_minutes}m`;

    const actions = document.createElement('div');
    actions.className = 'tile-actions';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.textContent = 'Edit';
    edit.addEventListener('click', () => editEntry(id));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Delete';
    remove.addEventListener('click', () => deleteEntry(id));
    actions.append(edit, remove);
    tile.append(topLine, note, meta, actions);
    entryList.append(tile);
  }
}

function editEntry(id) {
  const entry = entries.find((item) => item._id === id);
  if (!entry) return;
  editingId = id;
  for (const [field, value] of Object.entries(entry)) {
    const input = entryForm.elements.namedItem(field);
    if (input) input.value = value;
  }
  saveButton.textContent = 'Save changes';
  cancelEditButton.hidden = false;
  entryMessage.textContent = 'Editing this page.';
  entryForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetEntryForm() {
  editingId = null;
  entryForm.reset();
  document.querySelector('#entry-date').value = new Date().toLocaleDateString('en-CA');
  document.querySelector('#sleep-hours').value = 8;
  document.querySelector('#sleep-minutes').value = 0;
  saveButton.textContent = 'Save today’s page';
  cancelEditButton.hidden = true;
  entryMessage.textContent = '';
}

async function deleteEntry(id) {
  if (!window.confirm('Delete this journal page? This cannot be undone.')) return;
  archiveMessage.textContent = '';
  archiveMessage.classList.remove('error-message');
  try {
    await request(`/api/journal-entry?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (editingId === id) resetEntryForm();
    await loadEntries();
  } catch (error) {
    archiveMessage.textContent = error.message;
    archiveMessage.classList.add('error-message');
  }
}

document.querySelector('#show-password').addEventListener('change', (event) => {
  passwordInput.type = event.target.checked ? 'text' : 'password';
});

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  authError.textContent = '';
  const button = authForm.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const { user } = await request('/api/auth/session', {
      method: 'POST',
      body: JSON.stringify({
        username: authForm.elements.username.value,
        password: passwordInput.value,
      }),
    });
    showJournal(user.username);
  } catch (error) {
    authError.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

entryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  entryMessage.textContent = '';
  entryMessage.classList.remove('error-message');
  saveButton.disabled = true;
  const data = Object.fromEntries(new FormData(entryForm));
  data.sleep_hours = Number(data.sleep_hours);
  data.sleep_minutes = Number(data.sleep_minutes);
  try {
    await request(editingId ? `/api/journal-entry?id=${encodeURIComponent(editingId)}` : '/api/journal-entry', {
      method: editingId ? 'PUT' : 'POST',
      body: JSON.stringify(data),
    });
    resetEntryForm();
    entryMessage.textContent = 'Your page is saved.';
    await loadEntries();
  } catch (error) {
    entryMessage.textContent = error.message;
    entryMessage.classList.add('error-message');
  } finally {
    saveButton.disabled = false;
  }
});

cancelEditButton.addEventListener('click', resetEntryForm);

document.querySelector('#logout-button').addEventListener('click', async () => {
  try {
    await request('/api/auth/session', { method: 'DELETE' });
    showAuth();
  } catch (error) {
    archiveMessage.textContent = error.message;
    archiveMessage.classList.add('error-message');
  }
});

request('/api/auth/session')
  .then(({ user }) => showJournal(user.username))
  .catch(() => showAuth());
