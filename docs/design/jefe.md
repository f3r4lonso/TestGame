# El jefe en el salón: frases y tiempos

Autoría de diseño de juego. Las frases salen tal cual en `games/portal/boss-lines.js`. Si cambia una, cambia la otra.

## Tono

- Vago y gruñón. Se queja de la siesta, del ruido, del trabajo y de la butaca. Nunca de quien juega.
- Absurdo, no cruel: la lógica del jefe es siempre un poco torcida («Cobro por mirar»).
- Frases cortas, en español y de tú. Una o dos oraciones, 80 caracteres como máximo.
- Ni insultos ni apodos para quien juega. Nada sobre grupos reales de personas, aspecto físico ajeno ni salud.
- Sin emojis ni onomatopeyas escritas de forma que un lector de pantalla las deletree.

## Reglas de tiempo

| Regla                                                               | Valor                                                                                           |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Hueco entre bocadillos                                              | 4000 ms (`BUBBLE_GAP_MS`). Los juguetes que lo molestan dentro del hueco, nada                  |
| Tocarlo a él (`poke`)                                               | Siempre contesta, sin esperar el hueco                                                          |
| Sacar o devolver el aparato del bolsillo (`pokedex`, `pokedexBack`) | Siempre contestan, como `poke`. Dormido murmura y sigue dormido; despierto protesta y la sujeta |
| Repetición                                                          | Nunca la misma frase dos veces seguidas para la misma fuente                                    |
| Bocadillo                                                           | Visible unos 3 s y se va solo                                                                   |
| Vuelve a dormirse                                                   | Unos 6 s sin que nadie lo moleste; cada molestia reinicia la cuenta                             |
| Fuera de la vista                                                   | Su queja sale en un bocadillo en el borde de la pantalla                                        |

## Frases por fuente

### `poke`: se le toca a él o a su nariz

1. ¿Eh? Estaba cerrando los ojos por dentro.
2. Cinco minutitos más. Los de antes no cuentan.
3. Yo no he sido. Fue mi IA.
4. Esta butaca no se levanta sola. Yo tampoco.
5. Mmm… soñaba con una siesta mejor que esta.
6. Otro toque y cobro la butaca por horas.
7. Sí, sí, trabajo. Mira cómo trabajo.
8. Ya voy. Ya voy. Bueno, no voy.

### `forbidden`: se pulsa el botón «No»

1. Pone «No». Es una sugerencia muy clara.
2. Ese botón se toca con el pensamiento, no con el dedo.
3. Lo pone en rojo y todo. Y con letras gordas.
4. Cada pulsación me quita un cacho de siesta.
5. Un día lo quito y me quedo sin excusas.
6. Ese botón no hace nada. Como yo, pero con más luz.
7. Prohibido tocar. Prohibido despertarme. Prohibido todo, vaya.

### `cans`: se golpea la máquina de latas

1. Esa máquina ya cobra sola. Yo cobro por mirar.
2. Una lata menos. Y yo sin cena.
3. Con cuidado. Luego hay que barrer y no seré yo.
4. Qué ruido. Mi siesta tenía reservada la tarde.
5. Si se atasca, se atasca. No es mi turno.
6. Las latas caen solas. Pregúntale a la gravedad.
7. ¡Clonc! Mis oídos se han ido de baja.

### `pokedex`: le sacan el aparato del bolsillo

Valen para el jefe dormido (murmura) y para el despierto (protesta), así que ninguna dice en qué estado está. No nombran
el aparato por su marca. Ni estas ni las de `pokedexBack` deletrean onomatopeyas (`zzz`, `mmm`, `ejem`…): lo comprueba
`tests/portal/boss-brain.test.mjs`.

1. Eh… eso estaba en mi bolsillo. Bueno, llévatelo.
2. Ahí guardo mis bichos. Trátalos con cariño.
3. Úsalo bien. Yo solo lo uso de pisapapeles.
4. Mi bolsillo y yo teníamos un trato. Ya no.
5. Sin gastarle la pila, que no hay recambio.
6. Cinco minutitos y me lo devuelves. O diez.
7. ¿Quién toca mi libreta de bichos? Hay cola.

### `pokedexBack`: se lo devuelven

1. Ah, mi aparato. Se echaba de menos. Un poco.
2. Gracias. Ahora sí puedo seguir sin hacer nada.
3. Al bolsillo, que ahí está calentito.
4. Devuelto sin un rasguño. Te contrato… mañana.
5. Tú sabes más bichos que yo. Quédate con la fama.

## Frases de los juguetes

Los mensajes del botón «No» (la tarjeta de encima) no son del jefe. Son del cartel y van en `toys.js`. Se encadenan en
orden y empiezan en «Prohibido tocar.».
