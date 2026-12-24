const chitMessage = document.getElementById('chitMessage');
const reveal = document.getElementById('reveal');
const revealButton = document.getElementById('revealButton');
const secretConfirmButton = document.getElementById('secretConfirmButton');
const secretConfirmMessage = document.getElementById('secretConfirmMessage');
const revealSoundOption = document.getElementById('revealSoundOption');
const playRevealSound = document.getElementById('playRevealSound');
const token = new URLSearchParams(window.location.search).get('token') || '';

function prepareRevealSound() {
  if (!playRevealSound.checked || typeof window.AudioContext !== 'function') return null;
  try {
    const context = new window.AudioContext();
    const ready = context.resume().then(
      () => true,
      error => {
        console.error('Could not enable the Secret Santa reveal chime.', error);
        return false;
      }
    );
    return { context, ready };
  } catch (error) {
    console.error('Could not prepare the Secret Santa reveal chime.', error);
    return null;
  }
}

function playRevealChime(context) {
  const startTime = context.currentTime;
  [659.25, 783.99, 1046.5].forEach((frequency, index) => {
    const noteStart = startTime + index * 0.12;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(0.1, noteStart + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.42);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + 0.45);
  });
}

function closeRevealAudio(context, delay = 0) {
  window.setTimeout(() => {
    if (context.state === 'closed') return;
    context.close().catch(error => console.error('Could not close the reveal audio context.', error));
  }, delay);
}

async function openChit() {
  revealButton.disabled = true;
  revealButton.textContent = 'Opening your chit…';
  chitMessage.textContent = 'Opening your private Secret Santa chit…';
  const sound = prepareRevealSound();
  try {
    const response = await fetch(`/api/draw?token=${encodeURIComponent(token)}`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'We could not open this Secret Santa chit right now. Please try again shortly.');
    document.getElementById('recipientName').textContent = result.recipientName;
    document.getElementById('recipientAge').textContent =
      Number.isInteger(result.age) && result.age >= 1 ? `Age ${result.age}` : 'Age unavailable';
    document.getElementById('recipientHome').textContent = `Godrej Nest · ${result.wing}-${result.flatNumber}`;
    reveal.hidden = false;
    document.getElementById('chitTitle').textContent = 'The secret is revealed!';
    revealButton.hidden = true;
    revealSoundOption.hidden = true;
    let soundPlayed = false;
    if (sound?.context && await sound.ready) {
      try {
        playRevealChime(sound.context);
        soundPlayed = true;
        closeRevealAudio(sound.context, 850);
      } catch (error) {
        console.error('Could not play the Secret Santa reveal chime.', error);
        closeRevealAudio(sound.context);
      }
    } else if (sound?.context) {
      closeRevealAudio(sound.context);
    }
    chitMessage.textContent = playRevealSound.checked && !soundPlayed
      ? 'Your child’s name is ready, but the chime could not play in this browser.'
      : 'Your child’s Secret Santa name is ready!';
  } catch (error) {
    chitMessage.textContent = error.message || 'We could not open this Secret Santa chit right now. Please try again shortly.';
    if (sound?.context) closeRevealAudio(sound.context);
    revealButton.disabled = false;
    revealButton.textContent = 'Try again';
  }
}

secretConfirmButton.addEventListener('click', () => {
  secretConfirmButton.hidden = true;
  secretConfirmMessage.hidden = false;
});

if (/^[a-f0-9]{64}$/.test(token)) {
  revealButton.hidden = false;
  revealSoundOption.hidden = false;
  revealButton.addEventListener('click', openChit);
} else {
  chitMessage.textContent = 'This Secret Santa link is not valid. Please ask your parent or guardian to contact the Cultural Team.';
  revealButton.hidden = true;
  revealSoundOption.hidden = true;
}
