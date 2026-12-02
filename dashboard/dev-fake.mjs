// Arranca el dashboard contra el cliente simulado (para Playwright y para ver la interfaz sin modelo).
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeDashboardServer } from './server.mjs';
import { makeFakeClient } from './fake-client.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.DASHBOARD_PORT || 4201);
const client = makeFakeClient();
client.root = root;
makeDashboardServer({ client, root, port }).listen(port, '127.0.0.1', () => {
  console.log(`Dashboard (simulado) en http://127.0.0.1:${port}`);
});
