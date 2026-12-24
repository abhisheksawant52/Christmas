const chitMessage = document.getElementById('chitMessage');
const reveal = document.getElementById('reveal');
const revealButton = document.getElementById('revealButton');
const secretConfirmButton = document.getElementById('secretConfirmButton');
const secretConfirmMessage = document.getElementById('secretConfirmMessage');
const token = new URLSearchParams(window.location.search).get('token') || '';

async function openChit() {
  revealButton.disabled = true;
  revealButton.textContent = 'Opening your chit…';
  chitMessage.textContent = 'Opening your private Secret Santa chit…';
  try {
    const response = await fetch(`/api/draw?token=${encodeURIComponent(token)}`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'We could not open this Secret Santa chit right now. Please try again shortly.');
    document.getElementById('recipientName').textContent = result.recipientName;
    document.getElementById('recipientAge').textContent =
      Number.isInteger(result.age) && result.age >= 1 ? `Age ${result.age}` : 'Age unavailable';
    document.getElementById('recipientHome').textContent = `Godrej Nest · ${result.wing}-${result.flatNumber}`;
    chitMessage.textContent = 'Your child’s Secret Santa name is ready!';
    reveal.hidden = false;
    document.getElementById('chitTitle').textContent = 'The secret is revealed!';
    revealButton.hidden = true;
  } catch (error) {
    chitMessage.textContent = error.message || 'We could not open this Secret Santa chit right now. Please try again shortly.';
    revealButton.disabled = false;
    revealButton.textContent = 'Try again';
  }
}

secretConfirmButton.addEventListener('click', () => {
  secretConfirmButton.hidden = true;
  secretConfirmMessage.hidden = false;
});

if (/^[a-f0-9]{64}$/.test(token)) {
  revealButton.addEventListener('click', openChit);
} else {
  chitMessage.textContent = 'This Secret Santa link is not valid. Please ask your parent or guardian to contact the Cultural Team.';
  revealButton.hidden = true;
}
