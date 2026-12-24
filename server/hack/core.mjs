// API de mentira del hacker del salón. Es un reto CTF: los fallos (pase sin firma y documento
// oculto pero legible) son intencionados. No debe tener base de datos, estado ni APIs de Node:
// se ejecuta como Worker de Cloudflare y también se importa desde Node.

const PANEL_KEY = 'SALON{nunca_te_fies_del_cliente}';
const BOX_CODE = '73212';
const MAX_PASS_LENGTH = 512;

const DOCUMENTS = new Map([
  [
    '1',
    {
      titulo: 'Parte de averías',
      texto:
        'PARTE DE AVERÍAS. Esta semana han caído 7 palancas, 2 botones y 1 cristal. ' +
        'Nadie confiesa. Morry dice que ha sido "un virus".',
    },
  ],
  [
    '2',
    {
      titulo: 'Nota de la cafetera',
      texto:
        'NOTA DE LA CAFETERA. Cada café cuesta 3 fichas. El jefe se ha tomado 4 cafés ' +
        'y no ha pagado ni uno.',
    },
  ],
  [
    '3',
    {
      titulo: 'Récords de la semana',
      texto: 'RÉCORDS DE LA SEMANA. 1.º El jefe (con trampas). 2.º Morry. 3.º DJ Gengis.',
    },
  ],
]);

// No sale en la lista, pero se puede pedir: ese es el fallo del nivel 5.
const SECRET_DOCUMENT =
  'PRIVADO DEL JEFE. Si estás leyendo esto y no eres el jefe, mal vamos. ' +
  'La combinación de la caja son cuatro datos escritos seguidos, sin espacios: ' +
  '1) las palancas rotas del parte de averías; ' +
  '2) las fichas que cuesta un café; ' +
  '3) el puesto de Morry en los récords; ' +
  '4) las fichas que debo en total a la cafetera.';

const reply = (status, body) => ({ status, body });
const fail = (status, error) => reply(status, { error });

function isAdminPass(pass) {
  if (!pass || pass.length > MAX_PASS_LENGTH) return false;
  try {
    // Un "+" sin codificar en la URL llega como espacio.
    const data = JSON.parse(atob(pass.replaceAll(' ', '+')));
    return data?.admin === true;
  } catch {
    return false;
  }
}

export function handle(url, env) {
  const params = url.searchParams;

  switch (url.pathname) {
    case '/api/hack/pase':
      return reply(200, { pase: btoa(JSON.stringify({ usuario: 'invitado', admin: false })) });

    case '/api/hack/panel':
      return isAdminPass(params.get('pase'))
        ? reply(200, { clave: PANEL_KEY })
        : fail(403, 'Acceso denegado: este pase no es de administrador.');

    case '/api/hack/caja/documentos': {
      const id = params.get('id');
      if (id === null) {
        const documentos = [...DOCUMENTS].map(([key, { titulo }]) => ({ id: Number(key), titulo }));
        return reply(200, { documentos });
      }
      if (id === '0') return reply(200, { texto: SECRET_DOCUMENT });
      const found = DOCUMENTS.get(id);
      return found ? reply(200, { texto: found.texto }) : fail(404, 'Ese documento no existe.');
    }

    case '/api/hack/caja/abrir':
      if (!env?.HACK_FINAL) return fail(503, 'La caja fuerte está fuera de servicio.');
      return params.get('codigo') === BOX_CODE
        ? reply(200, { final: env.HACK_FINAL })
        : fail(403, 'Combinación incorrecta.');

    default:
      return fail(404, 'Aquí no hay nada.');
  }
}
