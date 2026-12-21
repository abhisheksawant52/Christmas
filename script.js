const form = document.getElementById('registrationForm');
const success = document.getElementById('formSuccess');
const storageKey = 'godrejNestChristmasRegistrations2026';

// Soft, low density snowfall adds a little movement without blocking clicks.
const snowCanvas = document.querySelector('.snowfall');
const snowContext = snowCanvas?.getContext('2d');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (snowCanvas && snowContext && !reduceMotion) {
  let flakes = [];
  let width = 0;
  let height = 0;
  const resizeSnow = () => {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    snowCanvas.width = Math.round(width * scale);
    snowCanvas.height = Math.round(height * scale);
    snowContext.setTransform(scale, 0, 0, scale, 0, 0);
    flakes = Array.from({ length: Math.min(65, Math.floor(width / 20)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1 + Math.random() * 2.3,
      speed: 0.5 + Math.random() * 1.1,
      drift: (Math.random() - 0.5) * 0.45
    }));
  };
  const drawSnow = () => {
    snowContext.clearRect(0, 0, width, height);
    snowContext.fillStyle = 'rgba(255,255,255,.78)';
    for (const flake of flakes) {
      snowContext.beginPath();
      snowContext.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      snowContext.fill();
      flake.y += flake.speed;
      flake.x += flake.drift;
      if (flake.y > height + 5) { flake.y = -5; flake.x = Math.random() * width; }
      if (flake.x < -5) flake.x = width + 5;
      if (flake.x > width + 5) flake.x = -5;
    }
    requestAnimationFrame(drawSnow);
  };
  resizeSnow();
  window.addEventListener('resize', resizeSnow, { passive: true });
  drawSnow();
}

function getRegistrations() {
  try {
    const records = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

function showExportButton() {
  let button = document.getElementById('exportRegistrations');
  if (button) return;
  button = document.createElement('button');
  button.id = 'exportRegistrations';
  button.className = 'export-button';
  button.type = 'button';
  button.textContent = 'Download registrations CSV';
  button.addEventListener('click', exportRegistrations);
  success.after(button);
}

function exportRegistrations() {
  const rows = getRegistrations();
  if (!rows.length) return;
  const columns = ['Child full name', 'Age', 'Wing and flat', 'Mother WhatsApp', 'Registered at'];
  const values = rows.map(row => [row.childName, row.age, row.wingFlat, row.whatsapp, row.registeredAt]);
  const escapeCsv = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const csv = [columns, ...values].map(row => row.map(escapeCsv).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'godrej-nest-secret-santa-registrations.csv';
  link.click();
  URL.revokeObjectURL(url);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const data = new FormData(form);
  const registration = {
    childName: String(data.get('childName')).trim(),
    age: Number(data.get('age')),
    wingFlat: String(data.get('wingFlat')).trim(),
    whatsapp: String(data.get('whatsapp')).trim(),
    registeredAt: new Date().toISOString()
  };
  const registrations = getRegistrations();
  registrations.push(registration);

  try {
    localStorage.setItem(storageKey, JSON.stringify(registrations));
  } catch {
    success.textContent = 'This browser could not save the registration. Please check available storage and try again.';
    success.classList.add('show');
    return;
  }

  success.textContent = `Thank you! ${registration.childName} is on the Secret Santa list. You can download the registrations CSV on this device.`;
  success.classList.add('show');
  showExportButton();
  form.reset();
});

if (getRegistrations().length) showExportButton();
