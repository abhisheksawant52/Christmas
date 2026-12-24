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
let secretSantaDraw = [];
let secretSantaDrawHistory = [];
let drawWhatsAppRecipients = [];
let drawWhatsAppIndex = 0;
let drawWhatsAppSkipped = 0;

async function loadRegistrations() {
  const response = await fetch('/api/admin/registrations');
  if (response.status === 401) { dashboard.hidden = true; loginForm.hidden = false; return false; }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not load registrations. Please refresh.');
  registrations = result.registrations;
  renderRows();
  dashboard.hidden = false;
  try {
    if (!await loadSecretSantaDraw()) return false;
  } catch (error) {
    document.getElementById('drawStatus').textContent = error.message || 'Could not load the Secret Santa draw. Please refresh.';
  }
  return true;
}
async function loadSecretSantaDraw() {
  const response = await fetch('/api/admin/draw');
  if (response.status === 401) { dashboard.hidden = true; loginForm.hidden = false; return false; }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not load the Secret Santa draw.');
  secretSantaDraw = result.draw;
  secretSantaDrawHistory = result.history;
  renderSecretSantaDraw();
  renderSecretSantaDrawHistory();
  return true;
}
function renderSecretSantaDrawHistory() {
  const section = document.getElementById('drawHistorySection');
  const container = document.getElementById('drawHistory');
  document.getElementById('drawHistoryStatus').textContent = '';
  container.replaceChildren();
  section.hidden = secretSantaDrawHistory.length === 0;
  secretSantaDrawHistory.forEach((snapshot, index) => {
    const assignments = Array.isArray(snapshot.assignments) ? snapshot.assignments : [];
    const entry = document.createElement('div');
    entry.className = 'draw-history-entry';
    const details = document.createElement('details');
    details.className = 'draw-history-details';
    details.open = index === 0;
    const summary = document.createElement('summary');
    const resetAt = new Date(snapshot.resetAt);
    const resetLabel = Number.isNaN(resetAt.getTime())
      ? 'Previous draw'
      : `Reset ${new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(resetAt)}`;
    const sharedCount = assignments.filter(item => item.sharedAt).length;
    summary.textContent = `${resetLabel} · ${sharedCount} of ${assignments.length} links marked shared`;
    details.append(summary);

    const table = document.createElement('table');
    table.className = 'draw-history-table';
    const head = document.createElement('thead');
    const headingRow = document.createElement('tr');
    ['CHILD', 'ASSIGNED TO', 'WHATSAPP STATUS'].forEach(label => {
      const heading = document.createElement('th');
      heading.textContent = label;
      headingRow.append(heading);
    });
    head.append(headingRow);
    table.append(head);
    const body = document.createElement('tbody');
    assignments.forEach(item => {
      const row = document.createElement('tr');
      [item.giverName, item.recipientName, item.sharedAt ? 'Marked shared' : 'Not marked shared'].forEach(value => {
        const cell = document.createElement('td');
        cell.textContent = value || '—';
        row.append(cell);
      });
      body.append(row);
    });
    table.append(body);
    details.append(table);
    const deleteButton = document.createElement('button');
    deleteButton.className = 'admin-button draw-history-delete';
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.setAttribute('aria-label', `Delete ${resetLabel} history`);
    deleteButton.disabled = snapshot.id == null;
    deleteButton.addEventListener('click', () => deleteSecretSantaDrawHistory(snapshot.id, resetLabel, deleteButton));
    entry.append(details, deleteButton);
    container.append(entry);
  });
}
async function deleteSecretSantaDrawHistory(historyId, resetLabel, button) {
  if (!window.confirm(`Delete this archived draw from ${resetLabel}? This permanently removes its saved assignment names and sharing status. The current draw and other history entries will not be affected.`)) return;
  const status = document.getElementById('drawHistoryStatus');
  button.disabled = true;
  status.textContent = 'Deleting the selected draw history…';
  try {
    const response = await fetch(`/api/admin/draw?historyId=${encodeURIComponent(historyId)}`, { method: 'DELETE' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not delete the selected draw history.');
    secretSantaDrawHistory = secretSantaDrawHistory.filter(snapshot => String(snapshot.id) !== String(historyId));
    renderSecretSantaDrawHistory();
    status.textContent = 'The selected previous draw history was deleted.';
  } catch (error) {
    status.textContent = error.message || 'Could not delete the selected draw history. Please try again.';
    button.disabled = false;
  }
}
function renderSecretSantaDraw() {
  const drawRows = document.getElementById('drawRows');
  const drawLinksWrap = document.getElementById('drawLinksWrap');
  const generateDrawButton = document.getElementById('generateDrawButton');
  const resetDrawButton = document.getElementById('resetDrawButton');
  const startDrawWhatsAppQueue = document.getElementById('startDrawWhatsAppQueue');
  drawRows.replaceChildren();
  const assignments = new Map(secretSantaDraw.map(item => [String(item.giverRegistrationId), item]));
  const drawOutOfSync = secretSantaDraw.length > 0 &&
    (secretSantaDraw.length !== registrations.length || registrations.some(item => !assignments.has(String(item.id))));
  const pendingRegistrations = registrations.filter(item => {
    const assignment = assignments.get(String(item.id));
    return assignment && !assignment.sharedAt;
  });
  const pendingWithValidPhone = pendingRegistrations.filter(item => parentPhoneDigits(item.whatsapp));
  registrations.forEach(item => {
    const assignment = assignments.get(String(item.id));
    if (!assignment) return;
    const link = `${window.location.origin}/santa.html?token=${encodeURIComponent(assignment.token)}`;
    const row = document.createElement('tr');
    cell(row, item.childName);
    cell(row, item.whatsapp ? `+91 ${item.whatsapp}` : '—');
    const linkCell = document.createElement('td');
    const linkAnchor = document.createElement('a');
    linkAnchor.className = 'draw-link';
    linkAnchor.href = link;
    linkAnchor.target = '_blank';
    linkAnchor.rel = 'noopener noreferrer';
    linkAnchor.textContent = 'Open private link';
    linkCell.append(linkAnchor);
    row.append(linkCell);
    const actionCell = document.createElement('td');
    const shareButton = document.createElement('button');
    shareButton.type = 'button';
    shareButton.className = 'row-edit';
    shareButton.textContent = 'Share on WhatsApp';
    shareButton.disabled = drawOutOfSync || !parentPhoneDigits(item.whatsapp);
    shareButton.setAttribute('aria-label', `Share ${item.childName}'s Secret Santa link on WhatsApp`);
    shareButton.addEventListener('click', () => {
      const phone = parentPhoneDigits(item.whatsapp);
      const message = drawWhatsAppMessage(item, link);
      window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
      updateDrawShareStatus(item, true, shareButton, true);
    });
    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'row-edit';
    copyButton.textContent = 'Copy link';
    copyButton.disabled = drawOutOfSync;
    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(link);
        document.getElementById('drawStatus').textContent = `Copied ${item.childName}'s private link.`;
      } catch {
        document.getElementById('drawStatus').textContent = 'Could not copy the link. Open it and copy the address from your browser.';
      }
    });
    actionCell.append(shareButton, copyButton);

    const statusCell = document.createElement('td');
    const statusBadge = document.createElement('span');
    statusBadge.className = assignment.sharedAt ? 'draw-share-status is-shared' : 'draw-share-status is-pending';
    if (assignment.sharedAt) {
      const sharedAt = new Date(assignment.sharedAt);
      statusBadge.textContent = Number.isNaN(sharedAt.getTime())
        ? 'Shared'
        : `Shared · ${new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' }).format(sharedAt)}`;
    } else {
      statusBadge.textContent = 'Not shared';
    }
    const statusButton = document.createElement('button');
    statusButton.type = 'button';
    statusButton.className = 'row-edit draw-status-button';
    statusButton.textContent = assignment.sharedAt ? 'Mark to resend' : 'Mark shared';
    statusButton.disabled = drawOutOfSync;
    statusButton.setAttribute('aria-label', assignment.sharedAt
      ? `Mark ${item.childName}'s link to resend`
      : `Mark ${item.childName}'s link as shared`);
    statusButton.addEventListener('click', () => updateDrawShareStatus(item, !assignment.sharedAt, statusButton));
    statusCell.append(statusBadge, statusButton);

    row.append(statusCell);
    row.append(actionCell);
    drawRows.append(row);
  });
  const isDrawReady = secretSantaDraw.length > 0;
  startDrawWhatsAppQueue.disabled = !isDrawReady || drawOutOfSync || pendingWithValidPhone.length === 0;
  generateDrawButton.hidden = isDrawReady;
  resetDrawButton.hidden = !isDrawReady;
  drawLinksWrap.hidden = !isDrawReady;
  if (drawOutOfSync) {
    document.getElementById('drawStatus').textContent = 'The draw does not match the current guest list. Reset it and generate a new draw before sharing links.';
  } else if (isDrawReady) {
    const sharedCount = secretSantaDraw.filter(item => item.sharedAt).length;
    document.getElementById('drawStatus').textContent = `Private links are ready. ${sharedCount} of ${secretSantaDraw.length} marked shared.`;
  } else {
    document.getElementById('drawStatus').textContent = 'No draw has been generated yet.';
  }
  if (!drawWhatsAppRecipients.length) {
    document.getElementById('drawWhatsAppStatus').textContent = !isDrawReady
      ? 'Generate the draw first. WhatsApp opens one chat at a time; review and send each message yourself.'
      : drawOutOfSync
        ? 'Reset and regenerate the draw before sharing links.'
        : pendingRegistrations.length === 0
          ? 'All links are marked shared. Mark one “Mark to resend” to add it back to the queue.'
          : pendingWithValidPhone.length
            ? `${pendingWithValidPhone.length} pending link${pendingWithValidPhone.length === 1 ? '' : 's'} ready for WhatsApp. Children sharing a parent number receive separate messages.`
            : 'Pending links exist, but no valid parent mobile numbers are available.';
  }
}
function parentPhoneDigits(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(digits) ? digits : '';
}
async function updateDrawShareStatus(item, shared, button, openedFromWhatsApp = false) {
  if (button) button.disabled = true;
  const message = document.getElementById('drawStatus');
  message.textContent = openedFromWhatsApp
    ? `Saving ${item.childName}'s share status…`
    : `Saving ${item.childName}'s sharing status…`;
  try {
    const response = await fetch('/api/admin/draw', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ giverRegistrationId: String(item.id), shared })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not save this sharing status.');
    secretSantaDraw = secretSantaDraw.map(assignment =>
      String(assignment.giverRegistrationId) === String(item.id)
        ? { ...assignment, sharedAt: result.sharedAt }
        : assignment
    );
    renderSecretSantaDraw();
    message.textContent = shared
      ? `Marked ${item.childName}'s link as shared.`
      : `Marked ${item.childName}'s link to resend.`;
  } catch (error) {
    message.textContent = error.message || 'Could not save this sharing status.';
    if (openedFromWhatsApp) {
      document.getElementById('drawWhatsAppStatus').textContent =
        `WhatsApp was opened, but the checklist update failed: ${error.message || 'please try again.'}`;
    }
  } finally {
    if (button) button.disabled = false;
  }
}
function drawWhatsAppMessage(item, link) {
  const template = document.getElementById('drawMessage').value.trim() ||
    'Hello! Here is {childName}’s private Secret Santa link: {link}';
  const message = template
    .replaceAll('{childName}', item.childName)
    .replaceAll('{link}', link);
  return template.includes('{link}') ? message : `${message}\n${link}`;
}
function openNextDrawWhatsAppChat() {
  if (drawWhatsAppIndex >= drawWhatsAppRecipients.length) {
    const skippedMessage = drawWhatsAppSkipped
      ? ` ${drawWhatsAppSkipped} child${drawWhatsAppSkipped === 1 ? ' has' : 'ren have'} no valid parent number and were skipped.`
      : '';
    document.getElementById('drawWhatsAppStatus').textContent =
      `Opened all ${drawWhatsAppRecipients.length} parent chats. Review and send the messages in WhatsApp.${skippedMessage}`;
    finishDrawWhatsAppQueue();
    return;
  }
  const recipient = drawWhatsAppRecipients[drawWhatsAppIndex];
  const message = drawWhatsAppMessage(recipient, recipient.link);
  window.open(`https://wa.me/91${recipient.phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  drawWhatsAppIndex += 1;
  document.getElementById('drawWhatsAppStatus').textContent =
    `Opened chat ${drawWhatsAppIndex} of ${drawWhatsAppRecipients.length} for ${recipient.childName}. Review and send it, then open the next chat.`;
  document.getElementById('nextDrawWhatsAppChat').textContent =
    drawWhatsAppIndex < drawWhatsAppRecipients.length
      ? `Open next parent chat (${drawWhatsAppIndex + 1}/${drawWhatsAppRecipients.length})`
      : 'Finish sharing';
  const registration = registrations.find(item => String(item.id) === String(recipient.giverRegistrationId));
  if (registration) updateDrawShareStatus(registration, true, document.getElementById('nextDrawWhatsAppChat'), true);
}
function finishDrawWhatsAppQueue() {
  drawWhatsAppRecipients = [];
  drawWhatsAppIndex = 0;
  drawWhatsAppSkipped = 0;
  document.getElementById('startDrawWhatsAppQueue').hidden = false;
  document.getElementById('nextDrawWhatsAppChat').hidden = true;
  document.getElementById('stopDrawWhatsAppQueue').hidden = true;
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
document.getElementById('generateDrawButton').addEventListener('click', async event => {
  const button = event.currentTarget;
  if (registrations.length < 2) {
    document.getElementById('drawStatus').textContent = 'At least two children must be registered before you can create a draw.';
    return;
  }
  if (!window.confirm(`Generate one Secret Santa assignment for each of the ${registrations.length} registered children? Each child will be assigned someone else.`)) return;
  button.disabled = true;
  document.getElementById('drawStatus').textContent = 'Creating the draw…';
  try {
    const response = await fetch('/api/admin/draw', { method: 'POST' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not create the draw.');
    secretSantaDraw = result.draw;
    finishDrawWhatsAppQueue();
    renderSecretSantaDraw();
  } catch (error) {
    document.getElementById('drawStatus').textContent = error.message || 'Could not create the draw. Please try again.';
  } finally {
    button.disabled = false;
  }
});
document.getElementById('resetDrawButton').addEventListener('click', async event => {
  if (!window.confirm('Reset this Secret Santa draw? All links will stop working. The assignment names and sharing status will be saved in private admin history.')) return;
  const button = event.currentTarget;
  button.disabled = true;
  document.getElementById('drawStatus').textContent = 'Resetting the draw…';
  try {
    const response = await fetch('/api/admin/draw', { method: 'DELETE' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not reset the draw.');
    finishDrawWhatsAppQueue();
    secretSantaDraw = [];
    if (result.history) secretSantaDrawHistory = [result.history, ...secretSantaDrawHistory];
    renderSecretSantaDraw();
    renderSecretSantaDrawHistory();
    document.getElementById('drawStatus').textContent = result.history
      ? 'Draw reset. Previously shared links are invalid; assignment details are saved in private history below.'
      : 'Draw reset. Previously shared links are invalid.';
  } catch (error) {
    document.getElementById('drawStatus').textContent = error.message || 'Could not reset the draw. Please try again.';
  } finally {
    button.disabled = false;
  }
});
document.getElementById('startDrawWhatsAppQueue').addEventListener('click', () => {
  const assignments = new Map(secretSantaDraw.map(item => [String(item.giverRegistrationId), item]));
  const isDrawOutOfSync = secretSantaDraw.length !== registrations.length ||
    registrations.some(item => !assignments.has(String(item.id)));
  if (!secretSantaDraw.length || isDrawOutOfSync) {
    document.getElementById('drawWhatsAppStatus').textContent = 'Generate a draw that matches the current guest list before sharing.';
    return;
  }
  drawWhatsAppRecipients = [];
  drawWhatsAppSkipped = 0;
  registrations.forEach(item => {
    const assignment = assignments.get(String(item.id));
    if (!assignment || assignment.sharedAt) return;
    const phone = parentPhoneDigits(item.whatsapp);
    if (!phone) {
      drawWhatsAppSkipped += 1;
      return;
    }
    drawWhatsAppRecipients.push({
      childName: item.childName,
      giverRegistrationId: assignment.giverRegistrationId,
      phone,
      link: `${window.location.origin}/santa.html?token=${encodeURIComponent(assignment.token)}`
    });
  });
  if (!drawWhatsAppRecipients.length) {
    document.getElementById('drawWhatsAppStatus').textContent = drawWhatsAppSkipped
      ? 'Pending links have no valid parent mobile numbers.'
      : 'All links are marked shared. Mark one to resend to add it back to the queue.';
    return;
  }
  document.getElementById('startDrawWhatsAppQueue').hidden = true;
  document.getElementById('nextDrawWhatsAppChat').hidden = false;
  document.getElementById('stopDrawWhatsAppQueue').hidden = false;
  openNextDrawWhatsAppChat();
});
document.getElementById('nextDrawWhatsAppChat').addEventListener('click', openNextDrawWhatsAppChat);
document.getElementById('stopDrawWhatsAppQueue').addEventListener('click', () => {
  const openedCount = drawWhatsAppIndex;
  const totalCount = drawWhatsAppRecipients.length;
  finishDrawWhatsAppQueue();
  document.getElementById('drawWhatsAppStatus').textContent =
    `Sharing ended. Opened ${openedCount} of ${totalCount} parent chats; any opened drafts still need to be sent in WhatsApp.`;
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
  secretSantaDraw = [];
  dashboard.hidden = true;
  loginForm.hidden = false;
  document.getElementById('adminPassword').value = '';
});
loadRegistrations().then(isSignedIn => { if (isSignedIn) dashboard.hidden = false; }).catch(() => { loginForm.hidden = false; loginMessage.textContent = 'Could not connect to the database. Refresh and try again.'; });
setInterval(() => { if (!dashboard.hidden) loadRegistrations().catch(error => { document.getElementById('drawStatus').textContent = error.message || 'Could not refresh registrations and draw.'; }); }, 30000);
