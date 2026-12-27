// Catálogo de juegos del salón y su búsqueda.

export const CATEGORY_LABELS = {
  puzzle: 'Puzzle',
  mesa: 'Mesa',
  arcade: 'Arcade',
  cartas: 'Cartas',
};

// Orden de las zonas en el pasillo.
export const CATEGORY_ORDER = ['arcade', 'puzzle', 'mesa', 'cartas'];

export const games = [
  {
    id: 'mago',
    title: 'Mago Infinito',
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
    id: 'element-td',
    title: 'Element TD',
    desc: 'Construye torres elementales y defiende tu carril en 3D. Juega en solitario o en una sala de hasta cuatro personas.',
    category: 'arcade',
    players: '1-4',
    accent: '#6ecba6',
    featured: true,
    external: true,
    path: 'https://element-td-production-fccbddc2.up.railway.app/',
    tags: ['defensa de torre', 'estrategia', 'multijugador'],
  },
  {
    id: 'memory',
    title: 'Monstruomemo',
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
    desc: 'Juega contra la IA o con un amigo en el mismo equipo.',
    category: 'mesa',
    players: '1-2',
    accent: '#c9b37e',
    featured: false,
    external: true,
    path: 'https://f3r4lonso.github.io/ajedrez/games/chess/index.html',
    tags: ['estrategia', 'ia', 'online'],
  },
  {
    id: 'laberinto-arrakis',
    title: 'Laberinto de Arrakis',
    desc: 'Desliza las losetas, completa tus cartas y dirige al gusano. Juega contra bots o comparte el dispositivo.',
    category: 'mesa',
    players: '1-4',
    accent: '#d7ad72',
    featured: false,
    external: false,
    path: 'games/laberinto-arrakis/index.html',
    tags: ['laberinto', 'tablero', 'turnos'],
  },
  {
    id: 'go',
    title: 'Go',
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
    desc: 'Corta frutas y evita las bombas.',
    category: 'arcade',
    players: '1',
    accent: '#ff6b6b',
    featured: false,
    external: true,
    path: 'https://f3r4lonso.github.io/fruit-ninja/',
    tags: ['reflejos', 'raton', 'tactil'],
  },
  {
    id: 'arcanoel',
    title: 'Rompeladrillos',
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
    id: 'pacman',
    title: 'Pac-Man',
    desc: 'Come todos los puntos del laberinto y esquiva a los fantasmas. 12 niveles. Por Haole Zheng (MIT).',
    category: 'arcade',
    players: '1',
    accent: '#ffd23f',
    featured: false,
    external: false,
    path: 'games/pacman/index.html',
    tags: ['laberinto', 'fantasmas', 'clasico'],
  },
  {
    id: 'baker-woman',
    title: 'Baker Woman',
    desc: 'Una niña pastelera se abre paso por la cocina con pastelitos explosivos y derrota a sus rivales. Contra bots o de a dos. Adaptación de Bombergirl, de Matt Skala (MIT).',
    category: 'arcade',
    players: '1-2',
    accent: '#ff7a3d',
    featured: false,
    external: false,
    path: 'games/baker-woman/index.html',
    immersive: true, // en móvil: pantalla completa y sin barra superior
    tags: ['reposteria', 'laberinto', 'explosiones'],
  },
  {
    id: 'bad-education',
    title: 'Bad Education',
    desc: 'Novela visual de terror en un examen: responde bien las preguntas del profesor o no saldrás del aula. En español e inglés.',
    category: 'arcade',
    players: '1',
    accent: '#b9774a',
    featured: false,
    external: true,
    path: 'https://f3r4lonso.github.io/bad-education/',
    immersive: true,
    tags: ['novela visual', 'examen', 'terror'],
  },
  {
    id: 'mundial-2026',
    title: 'Mundial 2026',
    desc: 'Fútbol uno contra uno. Remata de cabeza contra el bot o comparte teclado con otra persona. En móvil, en horizontal y solo contra el bot.',
    category: 'arcade',
    players: '1-2',
    accent: '#4dc9b8',
    featured: false,
    external: true,
    path: 'https://f3r4lonso.github.io/mundial-2026/',
    immersive: true,
    tags: ['balón', 'gol', 'deportes'],
  },
  {
    id: 'tictactoe',
    title: 'Tres en raya',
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
    id: 'truco',
    title: 'Truco',
    desc: 'Desafía al jefe a un mano a mano de Truco argentino, a 15 o 30 puntos.',
    category: 'cartas',
    players: '1',
    accent: '#a4523b',
    featured: false,
    external: false,
    path: 'games/truco/index.html',
    place: 'lost', // en la caja de objetos perdidos, no en el pasillo
    tags: ['truco', 'envido', 'baraja española'],
  },
  {
    id: 'solitaire',
    title: 'Solitario',
    desc: 'Ordena las cartas por palo desde el As hasta el Rey.',
    category: 'cartas',
    players: '1',
    accent: '#f6dea4',
    featured: false,
    external: false,
    path: 'games/solitaire/index.html',
    place: 'lost',
    tags: ['cartas', 'paciencia', 'clasico'],
  },
];

// Máquinas del pasillo, por zonas. Los juegos con `place: 'lost'` están en la caja de objetos perdidos.
export function hallGames() {
  return CATEGORY_ORDER.flatMap((category) =>
    games.filter((game) => game.category === category && game.place !== 'lost'),
  );
}

export function playersLabel(players) {
  return players === '1' ? '1 jugador' : `${players} jugadores`;
}

// Minúsculas y sin tildes, para comparar textos.
export function normalize(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function searchGames({ query = '', filter = 'all' } = {}) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return games.filter((game) => {
    if (filter !== 'all' && game.category !== filter) return false;
    const haystack = normalize(
      [
        game.title,
        game.desc,
        CATEGORY_LABELS[game.category],
        playersLabel(game.players),
        ...game.tags,
      ].join(' '),
    );
    return terms.every((term) => haystack.includes(term));
  });
}
