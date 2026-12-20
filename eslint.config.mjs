import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default [
  {
    ignores: [
      'node_modules/**',
      'pokedex/**', // tiene su propia configuración de ESLint
      'games/vendor/**', // código de terceros
      'games/cubo/lib/**', // distribución de Three.js
      'games/truco/assets/**', // cartas e imágenes (assets)
      'games/truco/data/**', // datos generados por las herramientas de truco
      'games/truco/truquito/**', // distribución de terceros: motor y bot de Truquito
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
    // Bad Education: globales compartidas entre sus scripts
    files: ['games/bad-education/*.js'],
    languageOptions: {
      globals: {
        Story: 'readonly',
        Questions: 'readonly',
        LegacyQuestions: 'readonly',
        Exam: 'readonly',
        Sound: 'readonly',
        Figures: 'readonly',
      },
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
    // Clientes de ajedrez, cubo y chat: módulos ES
    files: ['games/online/room-chat.js', 'games/chess/*.js', 'games/cubo/*.js', 'games/truco/*.js'],
    languageOptions: { sourceType: 'module' },
  },
  {
    // Portal: módulos ES del navegador
    files: ['main.js', 'games/portal/**/*.js'],
    languageOptions: { sourceType: 'module' },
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
