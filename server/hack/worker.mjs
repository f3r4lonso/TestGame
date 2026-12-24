// Worker de Cloudflare del hacker del salón: la lógica está en core.mjs; aquí solo HTTP y CORS.
import { handle } from './core.mjs';

const ORIGINS = [
  'https://f3r4lonso.github.io',
  'https://sorrymyaididit.com',
  'https://www.sorrymyaididit.com',
];

function isAllowed(origin, env) {
  const extra = String(env?.ORIGINS ?? '')
    .split(',')
    .map((item) => item.trim());
  return Boolean(origin) && [...ORIGINS, ...extra].includes(origin);
}

export default {
  fetch(request, env) {
    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Origin',
    };
    const origin = request.headers.get('Origin');
    if (isAllowed(origin, env)) headers['Access-Control-Allow-Origin'] = origin;

    let result;
    if (request.method === 'GET') {
      result = handle(new URL(request.url), env);
    } else {
      headers.Allow = 'GET';
      result = { status: 405, body: { error: 'Método no permitido.' } };
    }
    return new Response(JSON.stringify(result.body), { status: result.status, headers });
  },
};
