// Estado del bucle en el que está el héroe: { map, tiles, creatures, lap }. Todo lo demás
// (héroe, mano, equipo, días, azar, contadores) pertenece a la partida.
export const loopOf = (state) => state.loops[state.loopIndex];
