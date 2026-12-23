const chitMessage = document.getElementById('chitMessage');
const reveal = document.getElementById('reveal');
const token = new URLSearchParams(window.location.search).get('token') || '';

async function openChit() {
  if (!/^[a-f0-9]{64}$/.test(token)) {
    chitMessage.textContent = 'This Secret Santa link is not valid. Please ask your parent or guardian to contact the Cultural Team.';
    return;
  }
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
  } catch (error) {
    chitMessage.textContent = error.message || 'We could not open this Secret Santa chit right now. Please try again shortly.';
  }
}

openChit();
