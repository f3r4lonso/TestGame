# Truco argentino: variante y motores web reutilizables

## ¿Qué especifica TestGame?

### Conclusión

La variante es **Truco argentino**. Encontré documentación de la baraja y sus datos, pero no una especificación separada del juego en el árbol de trabajo consultado ni en las rutas de `docs/` del historial alcanzable con `git log --all`.

### Hallazgos

- [`games/truco/README.md`](../../games/truco/README.md#orden-de-fuerza-en-truco-mayor--menor) identifica la variante, las 40 cartas y el orden de fuerza. [`games/truco/data/deck.json`](../../games/truco/data/deck.json) ya contiene sus datos; [`games/truco/assets/CREDITS.md`](../../games/truco/assets/CREDITS.md) documenta la licencia del arte. La búsqueda incluyó `docs/`, los Markdown del repositorio y las rutas rastreadas por Git.
- Reutilizar la baraja, jugar 1v1 primero contra el jefe y añadir después una partida en línea con un amigo son requisitos del encargo.

### Incógnitas

- La documentación localizada no decide Flor, objetivo de 15 o 30, cálculo de Falta Envido ni casos de pardas. Las decisiones de un motor externo no sustituyen ese documento.

## ¿Qué código web se puede reutilizar?

### Conclusión

**EmaSuriano/truco-coop** es el candidato más directo: núcleo TypeScript separado, 1v1 y MIT. **maxogod/Truco** también es MIT y 1v1, aunque sus reglas están más acopladas al cliente. Revisé archivos fuente y licencias en revisiones de GitHub, sin instalar ni ejecutar proyectos.

### Hallazgos

- **[EmaSuriano/truco-coop](https://github.com/EmaSuriano/truco-coop/tree/c785ece7550b926d81caec9b14d1fee8e17ddb1f)** — [MIT](https://github.com/EmaSuriano/truco-coop/blob/c785ece7550b926d81caec9b14d1fee8e17ddb1f/LICENSE). [`src/reducer.ts`](https://github.com/EmaSuriano/truco-coop/blob/c785ece7550b926d81caec9b14d1fee8e17ddb1f/src/reducer.ts) expone `createGameState`, `reducer` y `buildPub`; valida acciones de cartas, cantos y respuestas, resuelve pardas y admite semilla de reparto. Sus únicos imports son [`src/deck.ts`](https://github.com/EmaSuriano/truco-coop/blob/c785ece7550b926d81caec9b14d1fee8e17ddb1f/src/deck.ts) y [`src/config.ts`](https://github.com/EmaSuriano/truco-coop/blob/c785ece7550b926d81caec9b14d1fee8e17ddb1f/src/config.ts). Soporta 1v1 y 2v2, 15/30 puntos, sin Flor. El anfitrión mantiene las manos privadas y envía a cada invitado solo la suya. El transporte P2P y el almacén Zustand están en [`src/game.ts`](https://github.com/EmaSuriano/truco-coop/blob/c785ece7550b926d81caec9b14d1fee8e17ddb1f/src/game.ts), fuera del núcleo. El [README](https://github.com/EmaSuriano/truco-coop/blob/c785ece7550b926d81caec9b14d1fee8e17ddb1f/README.md) describe partidas entre personas; no encontré bot ni suite de reglas en el árbol inspeccionado.
- **[maxogod/Truco](https://github.com/maxogod/Truco/tree/b85603773571ffdbea2d8bc54b25737a93f5bf0b)** — [MIT](https://github.com/maxogod/Truco/blob/b85603773571ffdbea2d8bc54b25737a93f5bf0b/LICENSE). El 1v1 reparte reglas entre [`GameStateManager.ts`](https://github.com/maxogod/Truco/blob/b85603773571ffdbea2d8bc54b25737a93f5bf0b/truco-front/src/gameLogic/GameStateManager.ts) (puntaje y pardas), [`GameActionsManager.ts`](https://github.com/maxogod/Truco/blob/b85603773571ffdbea2d8bc54b25737a93f5bf0b/truco-front/src/gameLogic/GameActionsManager.ts) (cantos; importa `react-toastify`) y [`GameManager.ts`](https://github.com/maxogod/Truco/blob/b85603773571ffdbea2d8bc54b25737a93f5bf0b/truco-front/src/gameLogic/GameManager.ts) (orquestación ligada a Pusher). Su [guía](https://github.com/maxogod/Truco/blob/b85603773571ffdbea2d8bc54b25737a93f5bf0b/docs/RULES.md#flor) documenta Flor, pero [`GameAction.ts`](https://github.com/maxogod/Truco/blob/b85603773571ffdbea2d8bc54b25737a93f5bf0b/truco-front/src/gameLogic/type/GameAction.ts) no la enumera; no la contaría como implementada.
- **[p4bl1t0/truco-argento](https://github.com/p4bl1t0/truco-argento/tree/f325ef5f5e4e814345ebc6cce976db0c47b23d63)** — [GPL v3](https://github.com/p4bl1t0/truco-argento/blob/f325ef5f5e4e814345ebc6cce976db0c47b23d63/License.md). [`js/truco.js`](https://github.com/p4bl1t0/truco-argento/blob/f325ef5f5e4e814345ebc6cce976db0c47b23d63/js/truco.js) contiene envido, rondas y heurísticas contra la máquina; se mezcla con manipulación del DOM, sonido y botones. Variante útil para contrastar comportamientos del rival; importar el código tendría un coste de extracción y obligaciones de copyleft al distribuirlo.
- **[Cdantequera/truco1.0](https://github.com/Cdantequera/truco1.0/tree/0b66aa9ad4784bc9d250290d4f3f6c6078d3a754)** implementa lógica local en [`client/lib/engine/trucoEngine.ts`](https://github.com/Cdantequera/truco1.0/blob/0b66aa9ad4784bc9d250290d4f3f6c6078d3a754/client/lib/engine/trucoEngine.ts), un [bot de tres dificultades](https://github.com/Cdantequera/truco1.0/blob/0b66aa9ad4784bc9d250290d4f3f6c6078d3a754/client/lib/trucoBot.ts) y [otro motor en el servidor](https://github.com/Cdantequera/truco1.0/blob/0b66aa9ad4784bc9d250290d4f3f6c6078d3a754/server/src/engine/trucoEngine.ts). **[rdbergeruser-stack/Juego-Truco-Argentino](https://github.com/rdbergeruser-stack/Juego-Truco-Argentino/tree/217628350a7042f3441e84e6ba61513b533d6c6b)** también tiene [`src/game/trucoLogic.ts`](https://github.com/rdbergeruser-stack/Juego-Truco-Argentino/blob/217628350a7042f3441e84e6ba61513b533d6c6b/src/game/trucoLogic.ts), [`src/game/ai.ts`](https://github.com/rdbergeruser-stack/Juego-Truco-Argentino/blob/217628350a7042f3441e84e6ba61513b533d6c6b/src/game/ai.ts) y multijugador. No encontré licencia ni declaración en sus manifiestos: no son candidatos para copiar sin permiso.
- **[andycufari/ai-truco](https://github.com/andycufari/ai-truco/tree/12e0aa8e2e9a613ee64ccea81549868ef7f639fa)** declara MIT en [`package.json`](https://github.com/andycufari/ai-truco/blob/12e0aa8e2e9a613ee64ccea81549868ef7f639fa/package.json), sin archivo de licencia encontrado. Su [`truco-engine.js`](https://github.com/andycufari/ai-truco/blob/12e0aa8e2e9a613ee64ccea81549868ef7f639fa/src/game/truco-engine.js#L296-L323) asigna la baza empatada a mano directamente; no lo priorizaría para reutilizar las reglas de pardas.
- Dos falsos positivos: [baires/truco](https://github.com/baires/truco/blob/133881cc5ed4cec793bb765a1bc59c12bffe2fbe/README.md) es un anotador, aunque tenga `rules.ts`; [Codealo-Dev/juego-de-truco-argentino](https://github.com/Codealo-Dev/juego-de-truco-argentino/tree/4bcf0c8ed2b7031aeed55901f141ba93ae147f01) contiene el enunciado y una licencia MIT, pero no una implementación en esa revisión. [joacominatel/truco-arg](https://github.com/joacominatel/truco-arg) apareció en resultados, pero devolvió 404 y su código no pudo verificarse.

### Inferencias

- Para el jefe 1v1, el núcleo de `truco-coop` permite mantener la baraja existente: basta como dirección de integración un mapeo de palo/rango a los IDs y sprites locales. El bot sería una capa propia que elige entre acciones legales con su mano y la vista pública.
- Para un amigo en línea, el mismo núcleo se puede evaluar para ejecución autoritativa en el servidor de TestGame, con una vista pública y una mano por jugador. El proyecto fuente demuestra esa separación en un anfitrión P2P; la integración con el servidor vanilla de TestGame y el paso de TypeScript a JavaScript no están hechos.

### Incógnitas

- Falta comprobar las reglas del motor contra la especificación de TestGame, en particular Flor si se exige, Falta Envido, cadenas de cantos y secuencias de pardas. Esta revisión estática no certifica el comportamiento de esos casos.
