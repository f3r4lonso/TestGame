# Motor y bot de Truquito

Estos módulos provienen de [Truquito, revisión `c0dd2c8`](https://github.com/pedrolaino/truquito/tree/c0dd2c87ae2bdd2bbf64b42c13a06bf48309cde1), bajo la [licencia MIT](LICENSE). Incluyen `src/engine/{cards,game,rng}.ts`, `src/bots/{bot,estimate,medium}.ts` y `src/shared/config.ts`.

Los módulos se convirtieron a JavaScript ESM con `stripTypeScriptTypes(source, { mode: 'transform' })` de Node 24 y se cambiaron las extensiones de las importaciones internas a `.js`. No se incluyeron la interfaz, el transporte ni las cartas de Truquito. Este JavaScript se sirve tal cual y no requiere compilación del portal.
