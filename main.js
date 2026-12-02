/* ============================================================
   Sorry, My AI Did It Game Studio - Portal principal (reglas clasicas)
   ============================================================ */

const games = [
  {
    id: 'mago',
    title: 'Mago Infinito',
    icon: '🧙',
    desc: 'Defiende tus torres por oleadas con un equipo de 4 heroes o en solitario. Habilidades, objetos, dragon y dos mapas. Version beta.',
    meta: ['Defensa de torre', '1-4 heroes', 'Beta'],
    featured: true,
    path: 'https://f3r4lonso.github.io/mago-infinito/'
  },
  {
    id: 'memory',
    title: 'Monstruomemo',
    icon: '🧠',
    desc: 'Encuentra parejas de monstruos, usa poderes y desbloquea niveles en la Tierra y el espacio.',
    players: '1',
    featured: true,
    path: 'https://f3r4lonso.github.io/monstruomemo/'
  },
  {
    id: 'chess',
    title: 'Ajedrez',
    icon: '♔',
    desc: 'Juega contra la IA o con un amigo en el mismo equipo.',
    players: '1-2',
    path: 'games/chess/index.html'
  },
  {
    id: 'go',
    title: 'Go',
    icon: '●',
    desc: 'Territorio y captura. Dos jugadores por turnos en el mismo equipo.',
    players: '2',
    path: 'games/go/index.html'
  },
  {
    id: 'checkers',
    title: 'Damas',
    icon: '◆',
    desc: 'Capturas obligatorias y promocion a dama. Dos jugadores en el mismo equipo.',
    players: '2',
    path: 'games/checkers/index.html'
  },
  {
    id: 'tetris',
    title: 'Bloques',
    icon: '■',
    desc: 'Encaja piezas y completa lineas.',
    players: '1',
    path: 'games/tetris/index.html'
  },
  {
    id: 'fruitninja',
    title: 'Corta Frutas',
    icon: '🍉',
    desc: 'Corta frutas y evita las bombas.',
    players: '1',
    path: 'games/fruitninja/index.html'
  },
  {
    id: 'arcanoel',
    title: 'Rompeladrillos',
    icon: '◉',
    desc: 'Destruye todos los bloques con la bola.',
    players: '1',
    path: 'games/arcanoel/index.html'
  },
  { id: 'minesweeper', title: 'Buscaminas', icon: '💣', desc: 'Encuentra todas las casillas seguras y marca las minas.', players: '1', path: 'games/minesweeper/index.html' },
  { id: '2048', title: '2048', icon: '🔢', desc: 'Combina fichas iguales hasta llegar a 2048.', players: '1', path: 'games/2048/index.html' },
  { id: 'snake', title: 'La Serpiente', icon: '🐍', desc: 'Come, crece y evita chocar contra ti mismo.', players: '1', path: 'games/snake/index.html' },
  { id: 'tictactoe', title: 'Tres en raya', icon: '⭕', desc: 'Alinea tres símbolos antes que tu rival. Juega contra la CPU o con otra persona.', players: '1-2', path: 'games/tictactoe/index.html' },
  { id: 'connect4', title: 'Conecta 4', icon: '🔴', desc: 'Conecta cuatro fichas en horizontal, vertical o diagonal.', players: '2', path: 'games/connect4/index.html' },
  { id: 'battleship', title: 'Batalla naval', icon: '🚢', desc: 'Encuentra la flota rival en este duelo local por turnos.', players: '2', path: 'games/battleship/index.html' },
  { id: 'solitaire', title: 'Solitario', icon: '🃏', desc: 'Ordena las cartas por palo desde el As hasta el Rey.', players: '1', path: 'games/solitaire/index.html' }
];

function renderGames() {
  const grid = document.getElementById('games-list');
  if (!grid) return;

  grid.innerHTML = games.map(g => `
    <article class="game-card${g.featured ? ' featured' : ''}" data-game="${g.id}">
      <div class="card-image" data-icon="${g.icon}"></div>
      <div class="card-content">
        ${g.featured ? '<span class="badge-star">⭐ Juego estrella</span>' : ''}
        <h3>${g.title}</h3>
        <p>${g.desc}</p>
        <div class="card-meta">
          ${g.meta
            ? g.meta.map(m => `<span>${m}</span>`).join('')
            : `<span>${g.players} ${g.players === '1' ? 'jugador' : 'jugadores'}</span><span>Navegador</span>`}
        </div>
        <button class="btn-play">JUGAR</button>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('click', () => {
      const gameId = card.dataset.game;
      loadGame(gameId);
    });
  });
}

function loadGame(gameId) {
  const game = games.find(g => g.id === gameId);
  if (!game) return;

  const overlay = document.getElementById('game-overlay');
  const container = document.getElementById('game-container');
  const backBtn = document.getElementById('btn-back');

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  container.innerHTML = `
    <iframe
      src="${game.path}"
      title="${game.title}"
      allow="fullscreen"
    ></iframe>
  `;

  backBtn.onclick = () => {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    container.innerHTML = '';
  };
}

function initNav() {
  const navBtns = document.querySelectorAll('.nav-btn');
  const sections = document.querySelectorAll('.section');

  navBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = btn.dataset.section;

      navBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      sections.forEach(sec => {
        sec.classList.remove('active');
        if (sec.id === `section-${target}`) {
          sec.classList.add('active');
        }
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function initFullscreen() {
  const btn = document.getElementById('btn-fullscreen');
  btn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderGames();
  initNav();
  initFullscreen();
});
