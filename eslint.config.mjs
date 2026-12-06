import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default [
  {
    ignores: [
      'node_modules/**',
      'pokedex/**', // tiene su propia configuración de ESLint
      'games/vendor/**', // código de terceros
      'games/truco/assets/**', // cartas e imágenes (assets)
      'games/truco/data/**', // datos generados por las herramientas de truco
      'server/data/**',
      'ajedrez/**', // repositorio independiente con su propia copia del juego
      'copy-standalone.*', // scripts sueltos de extracción de juegos
      '*.cjs', // scripts sueltos en la raíz (ninguno forma parte del portal)
      'test-fix.js',
      'playwright-report/**',
      'test-results/**',
      '.superpowers/**',
      '.playwright-mcp/**',
    ],
  },
  js.configs.recommended,
  {
    // Código del navegador: portal y juegos
    files: ['main.js', 'games/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        ...globals.browser,
        // Globales compartidas entre scripts (se cargan con <script> en cada juego)
        Scores: 'readonly',
        GoEngine: 'readonly',
        RapidDraughts: 'readonly',
      },
    },
    rules: {
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      // Algunos juegos usan una variable propia llamada `history`
      'no-redeclare': ['error', { builtinGlobals: false }],
      'no-global-assign': 'off',
    },
  },
  {
    // Web Worker de la IA de Go
    files: ['games/**/ai-worker.js'],
    languageOptions: {
      globals: { ...globals.worker, GoEngine: 'readonly', RapidDraughts: 'readonly' },
    },
  },
  {
    // Cliente del chat: módulo ES
    files: ['games/online/room-chat.js', 'games/chess/online.js'],
    languageOptions: { sourceType: 'module' },
  },
  {
    // Portal: módulos ES del navegador
    files: ['main.js', 'games/portal/**/*.js'],
    languageOptions: { sourceType: 'module' },
  },
  {
    // Senda Eterna: módulos ES (la simulación también corre en Node)
    files: ['games/senda/**/*.js'],
    languageOptions: { sourceType: 'module' },
  },
  {
    // Senda Eterna 3D: módulos ES (la simulación también corre en Node)
    files: ['games/senda3d/**/*.js'],
    languageOptions: { sourceType: 'module' },
  },
  {
    // Interfaz y render de Senda 3D (navegador); la simulación de `sim/` sigue sin globales de navegador
    files: ['games/senda3d/*.js'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // Herramientas del portal: se ejecutan con Node
    files: ['games/portal/tools/*.mjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
  {
    // Interfaz del dashboard: módulo ES del navegador
    files: ['dashboard/public/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
    },
  },
  {
    // Servidor y tests: Node con módulos ES
    files: ['server/**/*.mjs', 'dashboard/*.mjs', 'tests/**/*.mjs', '*.config.mjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },
    },
    rules: {
      // room-chat.mjs filtra caracteres de control a propósito
      'no-control-regex': 'off',
    },
  },
  prettier,
];
