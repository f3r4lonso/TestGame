// Mensaje de apoyo a quienes hicieron posible el salón: estrellas en GitHub y redes sociales.
// Son enlaces normales que se abren en otra pestaña: darle la estrella es decisión de cada persona.
import { SOCIAL_LINKS } from './config.js';

export const SUPPORT_MESSAGE = [
  'Este salón se hizo con cariño, y varias de sus máquinas existen porque alguien compartió su código gratis para que otros pudieran jugar y aprender.',
  'Si te divertiste, regálales una estrella en GitHub: es gratis, toma un segundo y les dice que su trabajo sirve. Cada estrella les da ganas de seguir creando. ¡Gracias por jugar!',
];

// Quienes crearon los juegos que usamos. `repo` es "dueño/nombre" en GitHub.
export const CREATORS = [
  { who: 'Haole Zheng (mumuy)', work: 'Pac-Man', repo: 'mumuy/pacman' },
  {
    who: 'Matt Skala',
    work: 'Baker Woman, adaptación de Bombergirl',
    repo: 'MattSkala/html5-bombergirl',
  },
];

// Quien pone la música: DJ Gengis en el salón, Ariel fuera de él.
export const MUSICIAN = {
  who: 'DJ Gengis (Ariel)',
  work: 'La música del salón y de Bad Education',
  url: 'https://suno.com/@monstergengis',
};

// Los repositorios del salón.
export const OURS = [
  { who: 'El salón', work: 'Sorry, My AI Did It', repo: 'f3r4lonso/TestGame' },
  { who: 'Mago Infinito', work: 'Defensa de torres', repo: 'f3r4lonso/mago-infinito' },
  { who: 'Corta Frutas', work: 'Reflejos', repo: 'f3r4lonso/fruit-ninja' },
  { who: 'Monstruomemo', work: 'Memoria', repo: 'f3r4lonso/monstruomemo' },
  { who: 'Ajedrez', work: 'Estrategia', repo: 'f3r4lonso/ajedrez' },
];

export const githubUrl = (repo) => `https://github.com/${repo}`;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// Enlace con aspecto de botón. Solo https, y sin darle a la página nueva acceso a esta.
function link(url, text, label) {
  const anchor = node('a', 'push push-plain support-link', text);
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.setAttribute('aria-label', `${label} (se abre en una pestaña nueva)`);
  return anchor;
}

function creditRow({ who, work }, anchor) {
  const row = node('li', 'support-row');
  const text = node('span', 'support-name');
  text.append(node('strong', '', who), ` · ${work}`);
  row.append(text, anchor);
  return row;
}

function musicList() {
  const list = node('ul', 'support-list');
  const anchor = link(MUSICIAN.url, 'Escuchar en Suno', `Escuchar a ${MUSICIAN.who} en Suno`);
  list.append(creditRow(MUSICIAN, anchor));
  return list;
}

function repoList(items) {
  const list = node('ul', 'support-list');
  for (const item of items) {
    const label = `Dar una estrella a ${item.who} en GitHub`;
    list.append(creditRow(item, link(githubUrl(item.repo), '★ Dar estrella', label)));
  }
  return list;
}

// Redes con dirección https puesta en config.js; las que están vacías no se muestran.
export function socialLinks(links = SOCIAL_LINKS) {
  return links.filter(({ url }) => typeof url === 'string' && url.startsWith('https://'));
}

// Fragmento para el papel «Nosotros».
export function createSupport() {
  const section = document.createDocumentFragment();
  section.append(node('h3', 'paper-subtitle', 'Apoya a quienes lo hicieron posible'));
  for (const paragraph of SUPPORT_MESSAGE) section.append(node('p', '', paragraph));

  section.append(node('h4', 'support-heading', 'Creadores de los juegos'), repoList(CREATORS));
  section.append(node('h4', 'support-heading', 'La música'), musicList());
  section.append(node('h4', 'support-heading', 'Y si te gustó el salón'), repoList(OURS));

  const social = socialLinks();
  if (social.length > 0) {
    section.append(node('h4', 'support-heading', 'Síguenos y deja tu like'));
    const row = node('div', 'support-social');
    for (const { label, url } of social) {
      row.append(link(url, label, `Abrir ${label} del salón`));
    }
    section.append(row);
  }
  return section;
}
