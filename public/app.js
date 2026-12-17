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
const saveButton = document.querySelector('#save-button');
const clearButton = document.querySelector('#clear-entry');
const entryModal = document.querySelector('#entry-modal');
const colorImages = {
  red: 'red',
  orange: 'orange',
  yellow: 'yellow',
  green: 'green',
  blue: 'blue',
  purple: 'purple',
  white: 'white',
  mint: 'green',
  peach: 'orange',
  lavender: 'purple',
  sky: 'blue',
};
const moodImages = {
  crying: 1,
  sad: 2,
  neutral: 3,
  smile: 4,
  happy: 5,
  laugh: 6,
  love: 7,
  angry: 8,
  sleepy: 9,
  bored: 10,
  calm: 4,
  okay: 3,
  tired: 9,
};
let entries = [];
let editingId = null;
let modalEntryId = null;

function localDateParts() {
  const now = new Date();
  return {
    day: now.getDate(),
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  };
}

function setDateFields(date) {
  const [year, month, day] = date.split('-');
  entryForm.elements.day.value = Number(day);
  entryForm.elements.month.value = Number(month);
  entryForm.elements.year.value = Number(year);
}

function dateFromFields() {
  const day = Number(entryForm.elements.day.value);
  const month = Number(entryForm.elements.month.value);
  const year = Number(entryForm.elements.year.value);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

function clearJournalState() {
  entries = [];
  entryList.replaceChildren();
  emptyState.hidden = false;
  archiveMessage.textContent = '';
  archiveMessage.classList.remove('error-message');
  resetEntryForm();
  entryModal.close();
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
  document.body.classList.remove('login-screen');
  authView.hidden = true;
  journalView.hidden = false;
  document.querySelector('#signed-in-user').textContent = username;
  loadEntries();
}

function showAuth() {
  clearJournalState();
  document.body.classList.add('login-screen');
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

function formatEntryDate(date) {
  const [year, month, day] = date.split('-');
  return `${day}-${month}-${year}`;
}

function imageForMood(mood) {
  return `/images/emoji${moodImages[mood] || 3}.png`;
}

function renderEntries() {
  entryList.replaceChildren();
  emptyState.hidden = entries.length > 0;

  for (const entry of entries) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'entry-tile';
    tile.setAttribute('aria-label', `Open journal page for ${formatEntryDate(entry.date)}`);

    const page = document.createElement('img');
    page.className = 'tile-page';
    page.src = `/images/${colorImages[entry.background] || 'white'}.png`;
    page.alt = '';

    const mood = document.createElement('img');
    mood.className = 'tile-mood';
    mood.dataset.art = moodImages[entry.mood] || 3;
    mood.src = imageForMood(entry.mood);
    mood.alt = '';

    const date = document.createElement('span');
    date.className = 'tile-date';
    date.textContent = formatEntryDate(entry.date);

    const art = document.createElement('span');
    art.className = 'tile-art';
    const moodFrame = document.createElement('span');
    moodFrame.className = 'tile-mood-frame';
    moodFrame.append(mood);
    art.append(page, moodFrame);
    tile.append(art, date);
    tile.addEventListener('click', () => openEntry(entry._id));
    entryList.append(tile);
  }
}

function openEntry(id) {
  const entry = entries.find((item) => item._id === id);
  if (!entry) return;
  modalEntryId = id;
  document.querySelector('#modal-card').dataset.color = colorImages[entry.background] || 'white';
  const modalMood = document.querySelector('#modal-mood');
  modalMood.src = imageForMood(entry.mood);
  modalMood.dataset.art = moodImages[entry.mood] || 3;
  document.querySelector('#modal-date').textContent = formatEntryDate(entry.date);
  document.querySelector('#modal-sleep').textContent = `${entry.sleep_hours} hours ${entry.sleep_minutes} minutes`;
  document.querySelector('#modal-text').textContent = entry.text;
  entryModal.showModal();
}

function editEntry(id) {
  const entry = entries.find((item) => item._id === id);
  if (!entry) return;
  editingId = id;
  setDateFields(entry.date);
  entryForm.elements.sleep_hours.value = entry.sleep_hours;
  entryForm.elements.sleep_minutes.value = entry.sleep_minutes;
  entryForm.elements.text.value = entry.text;
  const mood = entryForm.querySelector(`input[name="mood"][value="${entry.mood}"]`);
  if (mood) mood.checked = true;
  else {
    const fallbackMood = { calm: 'smile', okay: 'neutral', tired: 'sleepy' }[entry.mood];
    const fallback = entryForm.querySelector(`input[name="mood"][value="${fallbackMood}"]`);
    if (fallback) fallback.checked = true;
  }
  const background = { mint: 'green', peach: 'orange', lavender: 'purple', sky: 'blue' }[entry.background] || entry.background;
  const color = entryForm.querySelector(`input[name="background"][value="${background}"]`);
  if (color) color.checked = true;
  saveButton.textContent = 'save changes';
  entryMessage.textContent = 'editing this log.';
  entryModal.close();
  entryForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetEntryForm() {
  editingId = null;
  entryForm.reset();
  const today = localDateParts();
  entryForm.elements.day.value = today.day;
  entryForm.elements.month.value = today.month;
  entryForm.elements.year.value = today.year;
  saveButton.textContent = 'save';
  entryMessage.textContent = '';
  entryMessage.classList.remove('error-message');
}

async function deleteEntry(id) {
  if (!window.confirm('Delete this journal page? This cannot be undone.')) return;
  archiveMessage.textContent = '';
  archiveMessage.classList.remove('error-message');
  try {
    await request(`/api/journal-entry?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (editingId === id) resetEntryForm();
    entryModal.close();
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
  const date = dateFromFields();
  if (!date) {
    entryMessage.textContent = 'Please enter a valid date.';
    entryMessage.classList.add('error-message');
    return;
  }
  saveButton.disabled = true;
  const data = {
    date,
    sleep_hours: Number(entryForm.elements.sleep_hours.value),
    sleep_minutes: Number(entryForm.elements.sleep_minutes.value),
    mood: entryForm.querySelector('input[name="mood"]:checked')?.value,
    text: entryForm.elements.text.value,
    background: entryForm.querySelector('input[name="background"]:checked')?.value,
  };
  try {
    await request(editingId ? `/api/journal-entry?id=${encodeURIComponent(editingId)}` : '/api/journal-entry', {
      method: editingId ? 'PUT' : 'POST',
      body: JSON.stringify(data),
    });
    resetEntryForm();
    entryMessage.textContent = 'your log is saved.';
    await loadEntries();
  } catch (error) {
    entryMessage.textContent = error.message;
    entryMessage.classList.add('error-message');
  } finally {
    saveButton.disabled = false;
  }
});

clearButton.addEventListener('click', resetEntryForm);

document.querySelector('#modal-close').addEventListener('click', () => entryModal.close());
document.querySelector('#modal-edit').addEventListener('click', () => editEntry(modalEntryId));
document.querySelector('#modal-delete').addEventListener('click', () => deleteEntry(modalEntryId));
entryModal.addEventListener('click', (event) => {
  if (event.target === entryModal) entryModal.close();
});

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
