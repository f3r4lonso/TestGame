// Cada misión conserva el mismo número en la carta, el tablero y la loseta extra.
const missions = new Map([
  ['Agua de Vida', '01-agua'], ['Aguja maula', '02-aguja'],
  ['Anillo de los Atreides', '03-anillo'], ['Baliza de la Cofradía', '04-baliza'],
  ['Caja del dolor', '05-caja'], ['Catalejo', '06-catalejo'],
  ['Cosechadora', '07-cosechadora'], ['Cuchillo crys', '08-cuchillo'],
  ['Depósito de agua', '09-deposito'], ['Destiltraje', '10-traje'],
  ['Escudo Holtzman', '11-escudo'], ['Especia melange', '12-especia'],
  ['Estación de especia', '13-estacion'], ['Gancho de jinete', '14-gancho'],
  ['Gom jabbar', '15-punzon'], ['Manual de supervivencia', '16-manual'],
  ['Mapa de Arrakis', '17-mapa'], ['Martilleador', '18-martillo'],
  ['Ornitóptero', '19-ornitoptero'], ['Pistola láser', '20-laser'],
  ['Sello de un sietch', '21-sello'], ['Sonda fremen', '22-sonda'],
  ['Trampa de viento', '23-trampa'], ['Trono imperial', '24-trono'],
]);

export const goalNumber = goal => missions.get(goal).slice(0, 2);
export const goalIcon = goal => `./assets/icons/icon-${goalNumber(goal)}.png`;
export const cardArt = goal => `./assets/cards/${missions.get(goal)}.webp`;
export const portraits = ['p1-navegante', 'p2-mecanica', 'p3-guia', 'p4-cartografa'];
