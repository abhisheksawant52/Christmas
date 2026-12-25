const form = document.getElementById('registrationForm');
const success = document.getElementById('formSuccess');
const submitButton = form.querySelector('button[type="submit"]');
const registrationDialog = document.getElementById('registrationDialog');
const registrationDialogTitle = document.getElementById('registrationDialogTitle');
const registrationDialogMessage = document.getElementById('registrationDialogMessage');
const registrationDialogIcon = document.getElementById('registrationDialogIcon');
const registrationDialogArt = document.getElementById('registrationDialogArt');
const registrationDialogClose = document.getElementById('registrationDialogClose');

function openRegistrationDialog({ duplicate = false, title, message }) {
  registrationDialogTitle.textContent = title;
  registrationDialogMessage.textContent = message;
  registrationDialogIcon.textContent = duplicate ? '!' : '✓';
  registrationDialogArt.classList.toggle('is-error', duplicate);
  registrationDialogArt.classList.toggle('is-success', !duplicate);
  if (!registrationDialog.open) registrationDialog.showModal();
  if (!reduceMotion) {
    registrationDialogArt.animate(
      [
        { transform: 'scale(.4) rotate(-12deg)', opacity: 0 },
        { transform: 'scale(1.12) rotate(4deg)', opacity: 1, offset: 0.7 },
        { transform: 'scale(1) rotate(0deg)', opacity: 1 }
      ],
      { duration: 650, easing: 'cubic-bezier(.2,.75,.25,1)' }
    );
  }
  registrationDialogClose.focus();
}

registrationDialogClose.addEventListener('click', () => registrationDialog.close());
registrationDialog.addEventListener('click', event => {
  if (event.target === registrationDialog) registrationDialog.close();
});

// Soft, low density snowfall adds a little movement without blocking clicks.
const snowCanvas = document.querySelector('.snowfall');
const snowContext = snowCanvas?.getContext('2d');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const publicRegistrationNames = document.getElementById('publicRegistrationNames');
const publicRegistrationCount = document.getElementById('publicRegistrationCount');
const publicRegistrationCountLabel = document.getElementById('publicRegistrationCountLabel');
const publicRegistrationStatus = document.getElementById('publicRegistrationStatus');
const publicRegistrationSearch = document.getElementById('publicRegistrationSearch');
const clearRegistrationSearch = document.getElementById('clearRegistrationSearch');
const heroCountdown = document.getElementById('heroCountdown');
const countdownTitle = heroCountdown.querySelector('.hero-countdown-title');
const registrationClosedNotice = document.getElementById('registrationClosedNotice');
const countdownElements = {
  days: document.getElementById('countdownDays'),
  hours: document.getElementById('countdownHours'),
  minutes: document.getElementById('countdownMinutes'),
  seconds: document.getElementById('countdownSeconds')
};
const countdownMessage = document.getElementById('countdownMessage');
const registrationIsClosed = true;
const registrationDeadline = Date.parse('2026-12-26T00:00:00+05:30');
const eventStart = Date.parse('2026-12-27T16:00:00+05:30');
let lastDisplayedNames = null;
let registeredNames = [];
let lastCountdownState = null;

function updateCountdownUnit(unit, value) {
  const element = countdownElements[unit];
  const displayValue = String(value).padStart(2, '0');
  if (element.textContent === displayValue) return;

  element.textContent = displayValue;
  if (!reduceMotion) {
    element.animate(
      [
        { transform: 'perspective(220px) rotateX(-76deg) translateY(3px)', opacity: 0.45 },
        { transform: 'perspective(220px) rotateX(0) translateY(0)', opacity: 1 }
      ],
      { duration: 360, easing: 'cubic-bezier(.2,.75,.25,1)' }
    );
  }
}

function updateRegistrationCountdown() {
  const now = Date.now();
  const registrationClosed = registrationIsClosed || now >= registrationDeadline;
  const eventStarted = now >= eventStart;
  const countdownState = eventStarted ? 'event' : registrationClosed ? 'closed' : 'open';
  const stateMessage = eventStarted
    ? 'Registration is closed. The Christmas event has started.'
    : registrationClosed
      ? 'Registration has closed. The countdown now shows time until the Christmas event.'
      : '';
  if (lastCountdownState !== countdownState) {
    registrationClosedNotice.hidden = !registrationClosed;
    countdownMessage.textContent = stateMessage;
    lastCountdownState = countdownState;
  }
  const title = eventStarted ? 'Event underway' : registrationClosed ? 'Event starts in' : 'Time left';
  if (countdownTitle.textContent !== title) countdownTitle.textContent = title;

  if (eventStarted) {
    Object.keys(countdownElements).forEach(unit => updateCountdownUnit(unit, 0));
    heroCountdown.setAttribute('aria-label', 'Registration is closed. The Christmas event has started.');
    return;
  }

  const target = registrationClosed ? eventStart : registrationDeadline;
  const remaining = target - now;
  const seconds = Math.floor(remaining / 1000);
  const units = {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60
  };
  for (const [unit, value] of Object.entries(units)) {
    updateCountdownUnit(unit, value);
  }
  const messagePrefix = registrationClosed
    ? 'Registration closed. Time until the event starts'
    : 'Time remaining to register';
  heroCountdown.setAttribute('aria-label', `${messagePrefix}: ${units.days} days, ${units.hours} hours, ${units.minutes} minutes, ${units.seconds} seconds.`);
}

function renderRegistrationNames(animateEntries = true) {
  if (publicRegistrationNames.getAttribute('aria-busy') === 'true') return;
  const searchTerm = publicRegistrationSearch.value.trim().toLowerCase();
  const visibleNames = registeredNames.filter(name => name.toLowerCase().includes(searchTerm));
  publicRegistrationNames.replaceChildren();

  if (visibleNames.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'roster-empty-state';
    emptyItem.textContent = registeredNames.length === 0 ? 'No registrations yet.' : 'No names found. Try a different search.';
    publicRegistrationNames.append(emptyItem);
    return;
  }

  visibleNames.forEach((name, index) => {
    const item = document.createElement('li');
    if (!searchTerm) {
      item.textContent = name;
    } else {
      let start = 0;
      const lowerName = name.toLowerCase();
      let matchIndex = lowerName.indexOf(searchTerm, start);
      while (matchIndex !== -1) {
        item.append(document.createTextNode(name.slice(start, matchIndex)));
        const match = document.createElement('mark');
        match.className = 'search-match';
        match.textContent = name.slice(matchIndex, matchIndex + searchTerm.length);
        item.append(match);
        start = matchIndex + searchTerm.length;
        matchIndex = lowerName.indexOf(searchTerm, start);
      }
      item.append(document.createTextNode(name.slice(start)));
    }
    item.style.setProperty('--roster-index', String(Math.min(index, 12)));
    if (!animateEntries) item.classList.add('no-entrance');
    publicRegistrationNames.append(item);
  });
}

function updateSearchClearButton() {
  clearRegistrationSearch.hidden = publicRegistrationSearch.value.length === 0;
}

function renderPublicRegistrations(names) {
  if (JSON.stringify(names) === lastDisplayedNames) return;
  lastDisplayedNames = JSON.stringify(names);
  registeredNames = names;

  const previousCount = publicRegistrationCount.textContent;
  publicRegistrationCount.textContent = names.length.toLocaleString('en-IN');
  publicRegistrationCountLabel.textContent = names.length === 1 ? 'child registered' : 'children registered';
  if (!reduceMotion && previousCount !== publicRegistrationCount.textContent) {
    publicRegistrationCount.animate(
      [{ transform: 'scale(.75)', opacity: 0.45 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }],
      { duration: 500, easing: 'cubic-bezier(.2,.75,.25,1)' }
    );
  }
  renderRegistrationNames();
}

async function loadPublicRegistrations() {
  try {
    const response = await fetch('/api/registration-summary');
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not load the registration list.');
    if (!Array.isArray(result.registrations) || result.registrations.some(item => typeof item.childName !== 'string')) {
      throw new Error('The registration list response was invalid.');
    }
    publicRegistrationNames.setAttribute('aria-busy', 'false');
    renderPublicRegistrations(result.registrations.map(item => item.childName.trim()).filter(Boolean));
    publicRegistrationStatus.textContent = '';
  } catch (error) {
    publicRegistrationStatus.textContent = error.message || 'Could not load registered names. Please try again shortly.';
    publicRegistrationNames.setAttribute('aria-busy', 'false');
    if (lastDisplayedNames === null) {
      publicRegistrationNames.replaceChildren();
      const errorItem = document.createElement('li');
      errorItem.textContent = 'Names are temporarily unavailable.';
      publicRegistrationNames.append(errorItem);
    }
  }
}

publicRegistrationSearch.addEventListener('input', () => {
  updateSearchClearButton();
  renderRegistrationNames(false);
});
clearRegistrationSearch.addEventListener('click', () => {
  publicRegistrationSearch.value = '';
  updateSearchClearButton();
  renderRegistrationNames(false);
  publicRegistrationSearch.focus();
});
updateRegistrationCountdown();
window.setInterval(updateRegistrationCountdown, 1000);
loadPublicRegistrations();
window.setInterval(loadPublicRegistrations, 30000);

const eventDetailsSection = document.getElementById('event-details');
const eventCopyButton = document.getElementById('copyEventDetails');
const eventCopyStatus = document.getElementById('eventCopyStatus');
const eventShareLink = document.getElementById('shareEvent');
const eventDetailLines = Array.from(eventDetailsSection.querySelectorAll(':scope > div:not(.event-actions)'), item => {
  const label = item.querySelector('small').textContent.trim();
  const values = Array.from(item.querySelectorAll('p strong, p span'), value => value.textContent.trim()).join(' ');
  return `${label}: ${values}`;
});
const eventPageUrl = new URL(window.location.href);
eventPageUrl.hash = '';
const eventShareText = [
  'Join us for the Godrej Nest Christmas Celebration!',
  ...eventDetailLines,
  'Secret Santa and Treasure Hunt',
  'Register by 25 December 2026.',
  eventPageUrl.toString()
].join('\n');
eventShareLink.href = `https://wa.me/?text=${encodeURIComponent(eventShareText)}`;

function copyTextWithFallback(text) {
  const copyField = document.createElement('textarea');
  copyField.value = text;
  copyField.setAttribute('readonly', '');
  copyField.style.position = 'fixed';
  copyField.style.opacity = '0';
  document.body.append(copyField);
  copyField.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    copyField.remove();
  }
  return copied;
}

eventCopyButton.addEventListener('click', async () => {
  let copied = false;
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(eventShareText);
      copied = true;
    } catch {
      copied = copyTextWithFallback(eventShareText);
    }
  } else {
    copied = copyTextWithFallback(eventShareText);
  }
  eventCopyStatus.textContent = copied
    ? 'Event details copied. Paste them into a message to share.'
    : 'Could not copy the details. Please try again or share on WhatsApp.';
});

form.addEventListener('invalid', event => {
  const field = event.target;
  if (!(field instanceof HTMLInputElement) && !(field instanceof HTMLSelectElement)) return;
  field.classList.remove('field-error-shake');
  void field.offsetWidth;
  field.classList.add('field-error-shake');
}, true);

function clearFieldErrorAnimation(event) {
  const field = event.target;
  if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
    field.classList.remove('field-error-shake');
  }
}

form.addEventListener('input', clearFieldErrorAnimation);
form.addEventListener('change', clearFieldErrorAnimation);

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

const parallaxOrnaments = document.querySelectorAll('.hero-art .ornament[data-parallax]');
if (parallaxOrnaments.length > 0 && !reduceMotion) {
  let parallaxFrame = 0;
  const updateOrnamentParallax = () => {
    const scrollOffset = Math.min(window.scrollY, 1600);
    parallaxOrnaments.forEach(ornament => {
      const depth = Number(ornament.dataset.parallax);
      ornament.style.setProperty('--ornament-scroll-y', `${scrollOffset * depth}px`);
    });
    parallaxFrame = 0;
  };
  window.addEventListener('scroll', () => {
    if (parallaxFrame === 0) parallaxFrame = window.requestAnimationFrame(updateOrnamentParallax);
  }, { passive: true });
  updateOrnamentParallax();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const data = new FormData(form);
  const registration = {
    childName: String(data.get('childName')).trim(),
    age: Number(data.get('age')),
    wing: String(data.get('wing')).trim(),
    flatNumber: String(data.get('flatNumber')).trim(),
    whatsapp: String(data.get('whatsapp')).trim(),
    registeredAt: new Date().toISOString()
  };
  success.textContent = 'Saving your registration…';
  success.classList.add('show');
  submitButton.disabled = true;
  fetch('/api/registrations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registration)
  }).then(async response => {
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error || 'Could not save registration. Please try again.');
      error.status = response.status;
      error.duplicate = Boolean(result.duplicate);
      throw error;
    }
    success.textContent = `Thank you! ${result.childName} is on the Secret Santa list.`;
    form.reset();
    loadPublicRegistrations();
    openRegistrationDialog({
      title: 'Registration complete!',
      message: `Thank you! ${result.childName} has been registered for the Secret Santa celebration.`
    });
  }).catch(error => {
    success.textContent = error.message || 'Could not reach the registration service. Please try again.';
    success.classList.add('show');
    if (error.duplicate || error.status === 409) {
      openRegistrationDialog({
        duplicate: true,
        title: 'Already registered',
        message: error.message || 'This child is already registered for the Secret Santa event.'
      });
    }
  }).finally(() => {
    submitButton.disabled = false;
  });
});

const animatedSections = document.querySelectorAll('.public-registration, .event-strip, .activities, .secret-section, .dress-code, .register-section, .closing, .activity-card, .gift-note, .registration-form');
if (!reduceMotion && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
  animatedSections.forEach(section => {
    section.classList.add('reveal-ready');
    revealObserver.observe(section);
  });
}
