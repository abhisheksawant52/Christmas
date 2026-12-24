const chitMessage = document.getElementById('chitMessage');
const reveal = document.getElementById('reveal');
const revealButton = document.getElementById('revealButton');
const revealAudio = document.getElementById('revealAudio');
const confettiBurst = document.getElementById('confettiBurst');
const secretConfirmButton = document.getElementById('secretConfirmButton');
const secretConfirmMessage = document.getElementById('secretConfirmMessage');
const token = new URLSearchParams(window.location.search).get('token') || '';
const confettiColors = ['#963a34', '#b28139', '#d9aa54', '#426d4d', '#f1d5a0'];

function playConfettiBurst() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fragment = document.createDocumentFragment();
  const pieceCount = 36;

  for (let index = 0; index < pieceCount; index += 1) {
    const piece = document.createElement('span');
    const angle = (index / pieceCount) * Math.PI * 2;
    const distance = 90 + Math.random() * 170;
    piece.className = index % 4 === 0 ? 'confetti-piece confetti-piece-round' : 'confetti-piece';
    piece.style.setProperty('--confetti-x', `${Math.cos(angle) * distance}px`);
    piece.style.setProperty('--confetti-y', `${Math.sin(angle) * distance}px`);
    piece.style.setProperty('--confetti-rotation', `${Math.random() * 720 - 360}deg`);
    piece.style.setProperty('--confetti-delay', `${Math.random() * 100}ms`);
    piece.style.setProperty('--confetti-color', confettiColors[index % confettiColors.length]);
    fragment.appendChild(piece);
  }

  confettiBurst.replaceChildren(fragment);
  window.setTimeout(() => confettiBurst.replaceChildren(), 1800);
}

function playRevealAudio() {
  try {
    revealAudio.currentTime = 0;
    return revealAudio.play().then(
      () => true,
      error => {
        console.error('Could not play the Secret Santa jingle-bell audio.', error);
        return false;
      }
    );
  } catch (error) {
    console.error('Could not start the Secret Santa jingle-bell audio.', error);
    return Promise.resolve(false);
  }
}

function stopRevealAudio() {
  revealAudio.pause();
  revealAudio.currentTime = 0;
}

async function openChit() {
  revealButton.disabled = true;
  revealButton.textContent = 'Opening your chit…';
  chitMessage.textContent = 'Opening your private Secret Santa chit…';
  const audioPlayback = playRevealAudio();
  try {
    const response = await fetch(`/api/draw?token=${encodeURIComponent(token)}`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'We could not open this Secret Santa chit right now. Please try again shortly.');
    document.getElementById('recipientName').textContent = result.recipientName;
    document.getElementById('recipientAge').textContent =
      Number.isInteger(result.age) && result.age >= 1 ? `Age ${result.age}` : 'Age unavailable';
    document.getElementById('recipientHome').textContent = `Godrej Nest · ${result.wing}-${result.flatNumber}`;
    reveal.hidden = false;
    playConfettiBurst();
    document.getElementById('chitTitle').textContent = 'The secret is revealed!';
    revealButton.hidden = true;
    chitMessage.textContent = 'Your child’s Secret Santa name is ready! Starting the jingle-bell tone…';
    audioPlayback.then(soundPlayed => {
      chitMessage.textContent = soundPlayed
        ? 'Your child’s Secret Santa name is ready. The jingle-bell tone will keep playing until you refresh this page.'
        : 'Your child’s name is ready, but the jingle-bell audio could not be played in this browser.';
    });
  } catch (error) {
    stopRevealAudio();
    chitMessage.textContent = error.message || 'We could not open this Secret Santa chit right now. Please try again shortly.';
    revealButton.disabled = false;
    revealButton.textContent = 'Try again';
  }
}

secretConfirmButton.addEventListener('click', () => {
  secretConfirmButton.hidden = true;
  secretConfirmMessage.hidden = false;
});

window.addEventListener('pagehide', stopRevealAudio);

if (/^[a-f0-9]{64}$/.test(token)) {
  revealButton.hidden = false;
  revealButton.addEventListener('click', openChit);
} else {
  chitMessage.textContent = 'This Secret Santa link is not valid. Please ask your parent or guardian to contact the Cultural Team.';
  revealButton.hidden = true;
}
