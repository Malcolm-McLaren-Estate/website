const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const netlify = !local && !location.hostname.endsWith('github.io');

const send = (form) => (netlify
  ? fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(new FormData(form)).toString(),
  })
  : fetch(form.action, {
    method: 'POST',
    body: new FormData(form),
    headers: { Accept: 'application/json' },
  }));

document.querySelectorAll('.contact-form').forEach((form) => {
  const status = form.querySelector('.contact-form__status');
  const message = form.querySelector('.contact-form__input--message');

  const fit = () => {
    message.style.height = 'auto';
    message.style.height = `${message.scrollHeight + message.offsetHeight - message.clientHeight}px`;
  };

  const sent = status.textContent;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const button = form.querySelector('.contact-form__send');
    button.disabled = true;

    try {
      const response = await send(form);
      if (!response.ok) throw new Error(response.status);
      form.reset();
      fit();
      status.textContent = sent;
    } catch {
      status.textContent = 'Sorry, the message could not be sent. Please try again or write to the address below.';
    }

    status.hidden = false;
    button.disabled = false;
  });

  form.addEventListener('input', () => {
    status.hidden = true;
    fit();
  });
});
