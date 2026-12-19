// Ajustes del salón recreativo.

// Pokédex de Pablo, que se abre desde la caja de objetos perdidos. Con false no está en la caja ni se descarga.
export const POKEDEX_ENABLED = true;

// Unidades UTF-16, el mismo límite que aplica games/scores.js.
export const NAME_MAX = 14;

// Duración máxima de la entrada en una máquina.
export const ENTER_MS = 900;

// Tiempo mínimo entre bocadillos del jefe.
export const BUBBLE_GAP_MS = 4000;

// Redes sociales del salón. Pon aquí la dirección completa (https://...) de cada cuenta:
// las que estén vacías no se muestran en el papel «Nosotros».
export const SOCIAL_LINKS = [
  { id: 'instagram', label: 'Instagram', url: '' },
  { id: 'facebook', label: 'Facebook', url: '' },
  { id: 'tiktok', label: 'TikTok', url: '' },
];
