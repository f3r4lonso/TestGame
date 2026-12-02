/* ============================================================
   Sorry, My AI Did It Game Studio - Portal principal (reglas clasicas)
   ============================================================ */

const CATEGORY_LABELS = {
  puzzle: 'Puzzle',
  mesa: 'Mesa',
  arcade: 'Arcade',
  cartas: 'Cartas',
};

const games = [
  {
    id: 'mago',
    title: 'Mago Infinito',
    icon: '🧙',
    desc: 'Defiende tus torres por oleadas con un equipo de 4 heroes o en solitario. Habilidades, objetos, dragon y dos mapas. Version beta.',
    category: 'arcade',
    players: '1-4',
    accent: '#fbc531',
    featured: true,
    external: true,
    path: 'https://f3r4lonso.github.io/mago-infinito/',
    tags: ['defensa de torre', 'cooperativo', 'beta'],
  },
  {
    id: 'memory',
    title: 'Monstruomemo',
    icon: '🧠',
    desc: 'Encuentra parejas de monstruos, usa poderes y desbloquea niveles en la Tierra y el espacio.',
    category: 'puzzle',
    players: '1',
    accent: '#a55eea',
    featured: true,
    external: true,
    path: 'https://f3r4lonso.github.io/monstruomemo/',
    tags: ['memoria', 'parejas', 'monstruos'],
  },
  {
    id: 'chess',
    title: 'Ajedrez',
    icon: '♔',
    desc: 'Juega contra la IA o con un amigo en el mismo equipo.',
    category: 'mesa',
    players: '1-2',
    accent: '#c9b37e',
    featured: false,
    external: false,
    path: 'games/chess/index.html',
    tags: ['estrategia', 'ia', 'online'],
  },
  {
    id: 'go',
    title: 'Go',
    icon: '●',
    desc: 'Territorio y captura. Dos jugadores por turnos en el mismo equipo.',
    category: 'mesa',
    players: '2',
    accent: '#e0a86e',
    featured: false,
    external: false,
    path: 'games/go/index.html',
    tags: ['estrategia', 'tablero', 'turnos'],
  },
  {
    id: 'checkers',
    title: 'Damas',
    icon: '◆',
    desc: 'Capturas obligatorias y promocion a dama. Dos jugadores en el mismo equipo.',
    category: 'mesa',
    players: '2',
    accent: '#ff8a65',
    featured: false,
    external: false,
    path: 'games/checkers/index.html',
    tags: ['tablero', 'turnos', 'clasico'],
  },
  {
    id: 'tetris',
    title: 'Bloques',
    icon: '■',
    desc: 'Encaja piezas y completa lineas.',
    category: 'puzzle',
    players: '1',
    accent: '#00d9ff',
    featured: false,
    external: false,
    path: 'games/tetris/index.html',
    tags: ['piezas', 'arcade', 'record'],
  },
  {
    id: 'fruitninja',
    title: 'Corta Frutas',
    icon: '🍉',
    desc: 'Corta frutas y evita las bombas.',
    category: 'arcade',
    players: '1',
    accent: '#ff6b6b',
    featured: false,
    external: false,
    path: 'games/fruitninja/index.html',
    tags: ['reflejos', 'raton', 'tactil'],
  },
  {
    id: 'arcanoel',
    title: 'Rompeladrillos',
    icon: '◉',
    desc: 'Destruye todos los bloques con la bola.',
    category: 'arcade',
    players: '1',
    accent: '#4dd0e1',
    featured: false,
    external: false,
    path: 'games/arcanoel/index.html',
    tags: ['bola', 'pala', 'clasico'],
  },
  {
    id: 'minesweeper',
    title: 'Buscaminas',
    icon: '💣',
    desc: 'Encuentra todas las casillas seguras y marca las minas.',
    category: 'puzzle',
    players: '1',
    accent: '#f7cb82',
    featured: false,
    external: false,
    path: 'games/minesweeper/index.html',
    tags: ['logica', 'minas', 'clasico'],
  },
  {
    id: '2048',
    title: '2048',
    icon: '🔢',
    desc: 'Combina fichas iguales hasta llegar a 2048.',
    category: 'puzzle',
    players: '1',
    accent: '#ffd794',
    featured: false,
    external: false,
    path: 'games/2048/index.html',
    tags: ['numeros', 'deslizar', 'record'],
  },
  {
    id: 'snake',
    title: 'La Serpiente',
    icon: '🐍',
    desc: 'Come, crece y evita chocar contra ti mismo.',
    category: 'arcade',
    players: '1',
    accent: '#d6ef9d',
    featured: false,
    external: false,
    path: 'games/snake/index.html',
    tags: ['serpiente', 'reflejos', 'clasico'],
  },
  {
    id: 'tictactoe',
    title: 'Tres en raya',
    icon: '⭕',
    desc: 'Alinea tres símbolos antes que tu rival. Juega contra la CPU o con otra persona.',
    category: 'mesa',
    players: '1-2',
    accent: '#ffdab7',
    featured: false,
    external: false,
    path: 'games/tictactoe/index.html',
    tags: ['cpu', 'turnos', 'clasico'],
  },
  {
    id: 'connect4',
    title: 'Conecta 4',
    icon: '🔴',
    desc: 'Conecta cuatro fichas en horizontal, vertical o diagonal.',
    category: 'mesa',
    players: '2',
    accent: '#ff7778',
    featured: false,
    external: false,
    path: 'games/connect4/index.html',
    tags: ['fichas', 'turnos', 'clasico'],
  },
  {
    id: 'battleship',
    title: 'Batalla naval',
    icon: '🚢',
    desc: 'Encuentra la flota rival en este duelo local por turnos.',
    category: 'mesa',
    players: '2',
    accent: '#9ef3de',
    featured: false,
    external: false,
    path: 'games/battleship/index.html',
    tags: ['flota', 'turnos', 'clasico'],
  },
  {
    id: 'solitaire',
    title: 'Solitario',
    icon: '🃏',
    desc: 'Ordena las cartas por palo desde el As hasta el Rey.',
    category: 'cartas',
    players: '1',
    accent: '#f6dea4',
    featured: false,
    external: false,
    path: 'games/solitaire/index.html',
    tags: ['cartas', 'paciencia', 'clasico'],
  },
];

const state = {
  filter: 'all',
  query: '',
};

let overlayOpen = false;
let lastFocused = null;
let previousBodyOverflow = '';

const escapeHTML = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );

const normalize = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

function playersLabel(players) {
  if (players === '1') return '1 jugador';
  return `${players} jugadores`;
}

function matchesFilters(game) {
  const category = CATEGORY_LABELS[game.category] || game.category;
  if (state.filter !== 'all' && game.category !== state.filter) return false;
  if (!state.query) return true;

  const haystack = normalize(
    [game.title, game.desc, category, playersLabel(game.players), ...(game.tags || [])].join(' '),
  );
  return normalize(state.query)
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

function gameCard(game) {
  const category = CATEGORY_LABELS[game.category] || game.category;
  const label = `Jugar a ${game.title}. ${category}. ${playersLabel(game.players)}. ${game.desc}`;

  return `
    <article
      class="game-card${game.featured ? ' featured' : ''}"
      data-game="${escapeHTML(game.id)}"
      data-category="${escapeHTML(game.category)}"
      role="button"
      tabindex="0"
      aria-label="${escapeHTML(label)}"
      style="--game-accent: ${escapeHTML(game.accent)}"
    >
      <div class="card-icon" aria-hidden="true">${escapeHTML(game.icon)}</div>
      <div class="card-content">
        <div class="card-badges">
          <span class="badge-category">${escapeHTML(category)}</span>
          ${game.external ? '<span class="badge-external">Externo</span>' : ''}
          ${game.featured ? '<span class="badge-star">★ Estrella</span>' : ''}
        </div>
        <h3>${escapeHTML(game.title)}</h3>
        <p>${escapeHTML(game.desc)}</p>
        <div class="card-meta">
          <span>${escapeHTML(playersLabel(game.players))}</span>
          <span>${game.external ? 'Web externa' : 'En el portal'}</span>
        </div>
        <span class="btn-play" aria-hidden="true">Jugar</span>
      </div>
    </article>
  `;
}

function renderGames() {
  const grid = document.getElementById('games-list');
  if (!grid) return;

  const visible = games.filter(matchesFilters);
  grid.innerHTML = visible.length
    ? visible.map(gameCard).join('')
    : `<p class="games-empty">No hay juegos que coincidan con esa búsqueda. Prueba con otra palabra o categoría.</p>`;

  updateGamesCount(visible.length);
}

function updateGamesCount(visibleCount) {
  const count = document.getElementById('games-count');
  if (!count) return;

  if (visibleCount === games.length) {
    count.textContent = `${games.length} juegos disponibles`;
  } else {
    count.textContent = `${visibleCount} de ${games.length} juegos`;
  }
}

function updateHeroStats() {
  if (!games.length) return;

  const playerCounts = games
    .flatMap((game) => String(game.players).split('-'))
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value));
  const minPlayers = Math.min(...playerCounts);
  const maxPlayers = Math.max(...playerCounts);
  const players = minPlayers === maxPlayers ? String(maxPlayers) : `${minPlayers}-${maxPlayers}`;
  const values = {
    games: String(games.length),
    players,
    categories: String(new Set(games.map((game) => game.category)).size),
  };

  document.querySelectorAll('[data-stat]').forEach((element) => {
    const value = values[element.dataset.stat];
    if (value !== undefined) element.textContent = value;
  });
}

function initSearch() {
  const input = document.getElementById('games-search');
  if (!input) return;

  const onSearch = () => {
    state.query = input.value;
    renderGames();
  };

  input.addEventListener('input', onSearch);
  input.addEventListener('search', onSearch);
}

function initFilters() {
  const chips = document.querySelectorAll('.chip[data-filter]');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.filter = chip.dataset.filter || 'all';
      chips.forEach((other) => {
        const active = other === chip;
        other.classList.toggle('active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      renderGames();
    });
  });
}

function initCards() {
  const grid = document.getElementById('games-list');
  if (!grid) return;

  grid.addEventListener('click', (event) => {
    const card = event.target.closest('.game-card');
    if (!card) return;
    openGame(card.dataset.game, card);
  });

  grid.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('.game-card');
    if (!card || event.target !== card) return;
    event.preventDefault();
    openGame(card.dataset.game, card);
  });
}

function openGame(gameId, trigger) {
  const game = games.find((entry) => entry.id === gameId);
  const overlay = document.getElementById('game-overlay');
  const container = document.getElementById('game-container');
  if (!game || !overlay || !container) return;

  lastFocused = trigger instanceof HTMLElement ? trigger : document.activeElement;
  previousBodyOverflow = document.body.style.overflow;

  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  overlayOpen = true;

  const title = document.getElementById('overlay-title');
  if (title) title.textContent = game.title;

  const openTab = document.getElementById('btn-open-tab');
  if (openTab) {
    openTab.href = game.path;
    openTab.hidden = false;
  }

  container.innerHTML = `
    <div class="overlay-loading" role="status">
      <span class="spinner" aria-hidden="true"></span>
      <span>Cargando ${escapeHTML(game.title)}…</span>
    </div>
    <iframe
      src="${escapeHTML(game.path)}"
      title="${escapeHTML(game.title)}"
      allow="fullscreen"
      loading="eager"
    ></iframe>
  `;

  const iframe = container.querySelector('iframe');
  const loader = container.querySelector('.overlay-loading');
  if (iframe) {
    iframe.addEventListener('load', () => loader?.remove(), { once: true });
  }

  document.getElementById('btn-back')?.focus({ preventScroll: true });
}

function closeGame() {
  const overlay = document.getElementById('game-overlay');
  const container = document.getElementById('game-container');
  if (!overlay || !overlayOpen) return;

  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  overlayOpen = false;
  document.body.style.overflow = previousBodyOverflow;

  if (container) container.innerHTML = '';

  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }

  if (lastFocused && document.contains(lastFocused)) {
    lastFocused.focus({ preventScroll: true });
  }
  lastFocused = null;
}

function initOverlay() {
  document.getElementById('btn-back')?.addEventListener('click', closeGame);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && overlayOpen) {
      event.preventDefault();
      closeGame();
    }
  });

  const overlayFullscreen = document.getElementById('btn-overlay-fullscreen');
  overlayFullscreen?.addEventListener('click', () => {
    const overlay = document.getElementById('game-overlay');
    if (!overlay) return;

    if (!document.fullscreenElement) {
      const request = overlay.requestFullscreen?.();
      if (request) request.catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', () => {
    const button = document.getElementById('btn-overlay-fullscreen');
    if (!button) return;
    const active = !!document.fullscreenElement;
    button.setAttribute('aria-pressed', String(active));
    button.title = active ? 'Salir de pantalla completa' : 'Pantalla completa';
  });
}

function initHero() {
  const catalogButton = document.getElementById('hero-catalog');
  catalogButton?.addEventListener('click', () => {
    const target = document.getElementById('games-list');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('games-search')?.focus({ preventScroll: true });
  });

  const featuredButton = document.getElementById('hero-featured');
  const featured = games.find((game) => game.featured);
  if (!featuredButton) return;

  if (!featured) {
    featuredButton.hidden = true;
    return;
  }

  featuredButton.textContent = `Jugar a ${featured.title}`;
  featuredButton.addEventListener('click', () => openGame(featured.id, featuredButton));
}

function initNav() {
  const navBtns = document.querySelectorAll('.nav-btn[data-section]');
  const sections = document.querySelectorAll('.section');

  navBtns.forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      const target = button.dataset.section;

      navBtns.forEach((other) => {
        const active = other === button;
        other.classList.toggle('active', active);
        if (active) other.setAttribute('aria-current', 'page');
        else other.removeAttribute('aria-current');
      });

      sections.forEach((section) => {
        section.classList.toggle('active', section.id === `section-${target}`);
      });

      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function initFullscreen() {
  const button = document.getElementById('btn-fullscreen');
  if (!button) return;

  button.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      const request = document.documentElement.requestFullscreen?.();
      if (request) request.catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });
}

function init() {
  updateHeroStats();
  renderGames();
  initSearch();
  initFilters();
  initCards();
  initHero();
  initOverlay();
  initNav();
  initFullscreen();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
