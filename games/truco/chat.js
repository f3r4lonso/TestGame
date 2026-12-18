// Conversación local. Escribir un canto en el chat nunca ejecuta una jugada.
export function mountChat(panel, toggle) {
  const narrow = matchMedia('(max-width: 860px)');
  const list = panel.querySelector('#messages');
  const input = panel.querySelector('input');
  const play = panel.previousElementSibling;
  const replies = [
    'Estoy pensando. Desde aquí parece una siesta.',
    'La butaca dice que te vigile.',
    '¿Otra pista? Ya te he enseñado el dorso.',
    'Por cada mano me tomo cinco minutos de descanso.',
  ];
  let next = 0;

  function show(open) {
    panel.hidden = narrow.matches && !open;
    play.inert = narrow.matches && open;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) list.scrollTop = list.scrollHeight;
  }
  function close() {
    show(false);
    toggle.focus();
  }
  toggle.addEventListener('click', () => {
    show(true);
    input.focus();
  });
  panel.querySelector('#close-chat').addEventListener('click', close);
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && narrow.matches) close();
  });
  narrow.addEventListener('change', () => show(false));

  function post(author, text) {
    const row = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = author;
    row.append(name, document.createTextNode(text));
    row.className = author === 'Jefe' ? 'boss' : author === 'Tú' ? 'mine' : 'system';
    const follow = list.scrollHeight - list.scrollTop - list.clientHeight < 36;
    list.append(row);
    if (list.childElementCount > 150) list.firstElementChild.remove();
    if (follow || author === 'Tú') list.scrollTop = list.scrollHeight;
  }

  panel.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    post('Tú', text);
    let reply;
    if (/\b(hola|buenas|hey)\b/i.test(text))
      reply = '¡Buenas! Me has pillado trabajando. Qué raro.';
    else if (/truco|envido|quiero/i.test(text))
      reply = 'Usa los botones para cantar. Aquí solo charlamos.';
    else if (/sueño|siesta|dorm/i.test(text)) reply = 'Tengo los ojos abiertos por contrato.';
    else reply = replies[next++ % replies.length];
    post('Jefe', reply);
    input.focus();
  });

  return {
    post,
    reset() {
      show(false);
      list.replaceChildren();
      input.value = '';
      post('Jefe', 'Una partida y me vuelvo a la butaca.');
    },
  };
}
