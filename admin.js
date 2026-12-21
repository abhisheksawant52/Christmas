const loginForm = document.getElementById('loginForm');
const dashboard = document.getElementById('dashboard');
const rows = document.getElementById('registrationRows');
const count = document.getElementById('registrationCount');
const empty = document.getElementById('emptyState');
const loginMessage = document.getElementById('loginMessage');
const childEditor = document.getElementById('childEditor');
let registrations = [];
let whatsappRecipients = [];
let whatsappIndex = 0;

async function loadRegistrations() {
  const response = await fetch('/api/admin/registrations');
  if (response.status === 401) { dashboard.hidden = true; loginForm.hidden = false; return false; }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not load registrations. Please refresh.');
  registrations = result.registrations;
  renderRows();
  return true;
}
function cell(row, value) {
  const td = document.createElement('td');
  td.textContent = value;
  row.append(td);
}
function renderRows() {
  rows.replaceChildren();
  registrations.forEach((item, index) => {
    const row = document.createElement('tr');
    cell(row, String(index + 1).padStart(2, '0'));
    cell(row, item.childName);
    cell(row, item.age === '' || item.age == null ? '—' : String(item.age));
    cell(row, item.wing);
    cell(row, item.flatNumber);
    cell(row, item.whatsapp ? `+91 ${item.whatsapp}` : '—');
    const registeredAt = item.registeredAt ? new Date(item.registeredAt) : null;
    cell(row, registeredAt && !Number.isNaN(registeredAt.getTime())
      ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(registeredAt)
      : '—');
    const actionCell = document.createElement('td');
    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'row-edit';
    editButton.textContent = 'Edit';
    editButton.setAttribute('aria-label', `Edit ${item.childName}`);
    editButton.addEventListener('click', () => openEditor(item));
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'row-delete';
    deleteButton.textContent = 'Delete';
    deleteButton.setAttribute('aria-label', `Delete ${item.childName}`);
    deleteButton.addEventListener('click', () => removeRegistration(item, deleteButton));
    actionCell.append(editButton, deleteButton);
    row.append(actionCell);
    rows.append(row);
  });
  count.textContent = `${registrations.length} ${registrations.length === 1 ? 'child' : 'children'} registered`;
  empty.hidden = registrations.length > 0;
  document.getElementById('lastUpdated').textContent = `Updated ${new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(new Date())}`;
}
function openEditor(item = null) {
  childEditor.reset();
  document.getElementById('editorMessage').textContent = '';
  document.getElementById('editChildId').value = item?.id || '';
  document.getElementById('editorTitle').textContent = item ? `Edit ${item.childName}` : 'Add a child';
  document.getElementById('editChildName').value = item?.childName || '';
  document.getElementById('editAge').value = item?.age || '';
  document.getElementById('editWing').value = item?.wing || '';
  document.getElementById('editFlatNumber').value = item?.flatNumber || '';
  document.getElementById('editWhatsapp').value = item?.whatsapp || '';
  childEditor.hidden = false;
  document.getElementById('editChildName').focus();
}
function closeEditor() {
  childEditor.hidden = true;
  childEditor.reset();
  document.getElementById('editorMessage').textContent = '';
}
async function removeRegistration(item, button) {
  const childLabel = item.childName ? `“${item.childName}”` : 'this child';
  if (!window.confirm(`Delete ${childLabel} from the Christmas registration list? This cannot be undone.`)) return;
  button.disabled = true;
  try {
    const response = await fetch('/api/admin/registrations', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not delete this child.');
    await loadRegistrations();
  } catch (error) {
    document.getElementById('lastUpdated').textContent = error.message || 'Could not delete this child. Please try again.';
  } finally {
    button.disabled = false;
  }
}
loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginMessage.textContent = '';
  const response = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: document.getElementById('adminPassword').value }) });
  const result = await response.json();
  if (!response.ok) { loginMessage.textContent = result.error || 'Sign in failed.'; return; }
  loginForm.hidden = true;
  dashboard.hidden = false;
  try { await loadRegistrations(); } catch (error) { document.getElementById('lastUpdated').textContent = error.message; }
});
document.getElementById('refreshButton').addEventListener('click', async () => {
  try { await loadRegistrations(); } catch (error) { document.getElementById('lastUpdated').textContent = error.message || 'Could not refresh. Try again.'; }
});
document.getElementById('addChildButton').addEventListener('click', () => openEditor());
const whatsappMessage = document.getElementById('whatsappMessage');
const whatsappStatus = document.getElementById('whatsappStatus');
const startWhatsAppQueue = document.getElementById('startWhatsAppQueue');
const nextWhatsAppChat = document.getElementById('nextWhatsAppChat');
const stopWhatsAppQueue = document.getElementById('stopWhatsAppQueue');
function openNextWhatsAppChat() {
  if (whatsappIndex >= whatsappRecipients.length) {
    whatsappStatus.textContent = 'All parent chats have been opened. Send any remaining messages in WhatsApp.';
    nextWhatsAppChat.hidden = true;
    return;
  }
  const phone = whatsappRecipients[whatsappIndex];
  const url = `https://wa.me/91${phone}?text=${encodeURIComponent(whatsappMessage.value.trim())}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  whatsappIndex += 1;
  whatsappStatus.textContent = `Opened chat ${whatsappIndex} of ${whatsappRecipients.length}. Review and send it in WhatsApp, then open the next chat.`;
  nextWhatsAppChat.textContent = whatsappIndex < whatsappRecipients.length ? `Open next chat (${whatsappIndex + 1}/${whatsappRecipients.length})` : 'Finish';
}
startWhatsAppQueue.addEventListener('click', () => {
  const message = whatsappMessage.value.trim();
  if (!message) { whatsappStatus.textContent = 'Write a message first.'; whatsappMessage.focus(); return; }
  whatsappRecipients = [...new Set(registrations.map(item => String(item.whatsapp || '').replace(/\D/g, '')).filter(phone => /^[6-9]\d{9}$/.test(phone)))];
  whatsappIndex = 0;
  if (!whatsappRecipients.length) { whatsappStatus.textContent = 'No valid parent mobile numbers are available.'; return; }
  startWhatsAppQueue.hidden = true;
  nextWhatsAppChat.hidden = false;
  stopWhatsAppQueue.hidden = false;
  openNextWhatsAppChat();
});
nextWhatsAppChat.addEventListener('click', openNextWhatsAppChat);
stopWhatsAppQueue.addEventListener('click', () => {
  whatsappRecipients = [];
  whatsappIndex = 0;
  startWhatsAppQueue.hidden = false;
  nextWhatsAppChat.hidden = true;
  stopWhatsAppQueue.hidden = true;
  whatsappStatus.textContent = 'WhatsApp message queue ended.';
});
whatsappMessage.addEventListener('input', () => { if (whatsappRecipients.length) whatsappStatus.textContent = 'Message updated. It will be used for the next chat you open.'; });
document.getElementById('closeEditorButton').addEventListener('click', closeEditor);
document.getElementById('cancelEditorButton').addEventListener('click', closeEditor);
childEditor.addEventListener('submit', async event => {
  event.preventDefault();
  if (!childEditor.reportValidity()) return;
  const data = new FormData(childEditor);
  const id = String(data.get('id') || '');
  const payload = {
    childName: String(data.get('childName')).trim(),
    age: Number(data.get('age')),
    wing: String(data.get('wing')).trim(),
    flatNumber: String(data.get('flatNumber')).trim(),
    whatsapp: String(data.get('whatsapp')).trim()
  };
  const saveButton = childEditor.querySelector('button[type="submit"]');
  const message = document.getElementById('editorMessage');
  saveButton.disabled = true;
  message.textContent = 'Saving to the database…';
  try {
    const response = await fetch('/api/admin/registrations', {
      method: id ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { ...payload, id: Number(id) } : payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not save this child.');
    closeEditor();
    await loadRegistrations();
  } catch (error) {
    message.textContent = error.message || 'Could not save this child. Please try again.';
  } finally {
    saveButton.disabled = false;
  }
});
document.getElementById('printButton').addEventListener('click', () => {
  const now = new Date();
  document.getElementById('printCount').textContent = `${registrations.length} ${registrations.length === 1 ? 'child' : 'children'} registered`;
  document.getElementById('printPrepared').textContent = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit'
  }).format(now);
  const originalTitle = document.title;
  document.title = 'Godrej-Nest-Christmas-2026-Kids-List';
  window.addEventListener('afterprint', () => { document.title = originalTitle; }, { once: true });
  window.print();
});
document.getElementById('csvButton').addEventListener('click', () => {
  const columns = ['Child full name', 'Age', 'Wing', 'Flat number', 'Parent or guardian WhatsApp', 'Registered at'];
  const escapeCsv = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const csv = [columns, ...registrations.map(item => [item.childName, item.age, item.wing, item.flatNumber, item.whatsapp, item.registeredAt])]
    .map(row => row.map(escapeCsv).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'godrej-nest-secret-santa-registrations.csv';
  link.click();
  URL.revokeObjectURL(url);
});
document.getElementById('logoutButton').addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' });
  registrations = [];
  dashboard.hidden = true;
  loginForm.hidden = false;
  document.getElementById('adminPassword').value = '';
});
loadRegistrations().then(isSignedIn => { if (isSignedIn) dashboard.hidden = false; }).catch(() => { loginForm.hidden = false; loginMessage.textContent = 'Could not connect to the database. Refresh and try again.'; });
setInterval(() => { if (!dashboard.hidden) loadRegistrations().catch(() => {}); }, 30000);
