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

const animatedSections = document.querySelectorAll('.activities, .secret-section, .dress-code, .register-section, .closing, .activity-card, .gift-note, .registration-form');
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
