// Recortes del catálogo original de Dungeons Loop, compartidos por la mano y Admin.
const ART = {
  nido: 'carta-07.webp',
  cementerio: 'carta-01.webp',
  guarida: 'actual-01.webp',
  pantano: 'carta-05.webp',
  campamento: 'actual-02.webp',
  cripta: 'actual-03.webp',
  altar: 'actual-04.webp',
  torre: 'actual-05.webp',
  posada: 'actual-06.webp',
  santuario: 'actual-07.webp',
  faro: 'carta-12.webp',
  baliza: 'carta-27.webp',
  roca: 'carta-17.webp',
  montana: 'carta-18.webp',
  pradera: 'carta-24.webp',
  bosque: 'carta-19.webp',
  lago: 'actual-08.webp',
  desierto: 'carta-22.webp',
  dunas: 'carta-23.webp',
  ruinas: 'carta-06.webp',
  arrabal: 'carta-25.webp',
  tormenta: 'carta-26.webp',
  hoguera2: 'actual-09.webp',
  caserio: 'carta-02.webp',
  arboleda: 'carta-03.webp',
  trigal: 'carta-04.webp',
  mansion: 'carta-08.webp',
  campo: 'carta-09.webp',
  arbol: 'carta-10.webp',
  archivo: 'carta-11.webp',
  // Farol de senda: sin ilustración propia todavía (la del faro ya la usa el Faro)
  fragua: 'carta-13.webp',
  reloj: 'carta-14.webp',
  empalizada: 'carta-15.webp',
  caldero: 'carta-16.webp',
  zarzal: 'carta-20.webp',
  rio: 'carta-21.webp',
  tridente: 'carta-28.webp',
  rueda: 'carta-29.webp',
  cofre: 'carta-30.webp',
  corazon: 'carta-31.webp',
  losa: 'carta-32.webp',
  jardin: 'carta-33.webp',
  arnes: 'carta-34.webp',
};

const DIR = new URL('./assets/cards/', import.meta.url);

export function cardArt(id) {
  if (!Object.hasOwn(ART, id)) return null;
  const img = document.createElement('img');
  img.className = 'card-art';
  img.alt = ''; // El botón ya incluye el nombre de la carta.
  img.draggable = false;
  img.src = new URL(ART[id], DIR).href;
  return img;
}
