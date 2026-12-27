// Las coordenadas se miden dentro de la ventana del mapa, incluso en el iframe.
export function setupZoom(viewport, button) {
  const board = viewport.firstElementChild;
  const pointers = new Map();
  let scale = 1;
  let dragged = false;

  function setZoom(next, x = .5, y = .5, anchorX = .5, anchorY = .5) {
    scale = Math.max(1, Math.min(3, next));
    board.style.setProperty('--zoom', `${scale * 100}%`);
    viewport.scrollLeft = board.offsetWidth * x - viewport.clientWidth * anchorX;
    viewport.scrollTop = board.offsetHeight * y - viewport.clientHeight * anchorY;
    button.textContent = scale > 1 ? 'Ver todo' : 'Ampliar';
  }

  function locate(target) {
    if (!target || !board.contains(target)) return;
    const map = board.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    setZoom(2, (rect.left + rect.width / 2 - map.left) / map.width,
      (rect.top + rect.height / 2 - map.top) / map.height);
  }

  button.addEventListener('click', () => setZoom(scale > 1 ? 1 : 2));
  viewport.addEventListener('pointerdown', event => {
    if (button.disabled || event.button !== 0 || pointers.size >= 2) return;
    dragged = pointers.size > 0;
    pointers.set(event.pointerId, event);
  });
  viewport.addEventListener('pointermove', event => {
    const prev = pointers.get(event.pointerId);
    if (!prev) return;
    const dx = event.clientX - prev.clientX;
    const dy = event.clientY - prev.clientY;
    if (!dragged && Math.hypot(dx, dy) < 6) return;
    if (!viewport.hasPointerCapture(event.pointerId)) viewport.setPointerCapture(event.pointerId);
    dragged = true;
    pointers.set(event.pointerId, event);
    if (pointers.size === 1) {
      viewport.scrollBy(-dx, -dy);
      return;
    }
    const other = [...pointers.values()].find(p => p !== event);
    const distance = p => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
    const rect = viewport.getBoundingClientRect();
    const x = other.clientX - rect.left;
    const y = other.clientY - rect.top;
    setZoom(scale * distance(event) / Math.max(1, distance(prev)),
      (viewport.scrollLeft + x) / board.offsetWidth, (viewport.scrollTop + y) / board.offsetHeight,
      x / rect.width, y / rect.height);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    document.addEventListener(type, event => pointers.delete(event.pointerId), true);
  }
  viewport.addEventListener('click', event => {
    if (dragged && event.detail) event.stopPropagation();
  }, true);
  return { locate, reset() {
    pointers.clear();
    setZoom(1);
  } };
}
