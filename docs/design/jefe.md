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
| Sacar o guardar la Pokédex en la caja (`pokedex`, `pokedexBack`)    | Siempre contestan, como `poke`. Salen en el bocadillo de la caja                                |
| Abrir la caja o sacar un objeto (`lost-open`, `lost-*`)             | Siempre contestan, como `poke`                                                                  |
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

### `pokedex`: sacan de la caja de objetos perdidos el aparato de Pablo

El aparato es de Pablo, que se lo dejó; el jefe lo custodia en la caja. Salen en el bocadillo de la caja y no cambian el
sueño del jefe de la butaca; aun así, ninguna dice si está dormido o despierto. No nombran el aparato por su marca. Ni
estas ni las de `pokedexBack` deletrean onomatopeyas (`zzz`, `mmm`, `ejem`…): lo comprueba
`tests/portal/boss-brain.test.mjs`.

1. Eso es de Pablo. Se lo dejó en la butaca de al lado.
2. Los bichos de Pablo. Mira, pero no los cambies de sitio.
3. Pablo vuelve a por él cualquier día. Cualquier año.
4. Úsalo bien, que luego Pablo me pide cuentas.
5. Sin gastarle la pila, que no es mío y no hay recambio.
6. Cinco minutitos y a la caja. O diez.
7. ¿Quién toca la libreta de bichos de Pablo? Hay cola.

### `pokedexBack`: lo guardan en la caja

1. A la caja, que Pablo lo quiere entero.
2. Gracias. Ahora sí puedo seguir sin hacer nada.
3. Devuelto sin un rasguño. Te contrato… mañana.
4. Tú sabes más bichos que Pablo. No se lo digas.
5. Bien guardado. Si viene Pablo, yo no he visto nada.

## Caja de objetos perdidos

Todas estas fuentes contestan siempre, como `poke`. Pueden aludir al dueño, nunca burlarse de él. Siguen la misma regla
que `pokedex`: sin onomatopeyas deletreables y sin decir si el jefe está dormido o despierto. Tampoco nombran marcas.

### `lost-open`: se abre la caja

1. La caja de lo que nadie reclama. Igual que mis horas extra.
2. Lo que se deja aquí, aquí se queda. Como yo.
3. Mira, pero si algo es tuyo, trae pruebas. Y un recibo.
4. Ahí dentro hay más historia que en mi currículum.
5. Objetos perdidos. Los encuentro yo, sin levantarme.

### `lost-truco`: sacan el mazo del Tato

1. El mazo del Tato. Decía que con él no perdía nunca. Aquí está.
2. Ese mazo canta envido solo. Por eso el Tato lo dejó.
3. El Tato juraba que el ancho de espadas le guiñaba un ojo.
4. Se juega de a dos. Yo hago de rival, pero desde la butaca.
5. Si ves al Tato, dile que le debo un truco. Que no pienso pagar.

### `lost-solitaire`: sacan la baraja de la abuela Beba

1. La baraja de la abuela Beba. Con ella no se hacen trampas.
2. La abuela Beba ganaba siempre. Al solitario, que tiene mérito.
3. Esas cartas huelen a colonia y a tarde de domingo.
4. Se juega solo, como trabajo yo. Pero tú con ganas.
5. Ordénalas bien, que la abuela Beba lo nota desde lejos.

### `lost-cubo`: sacan el cubo del gaspacho

1. El cubo del gaspacho. Se lo olvidó una vez y aquí sigue.
2. El gaspacho dijo que volvía. Lo dijo una vez, eso sí.
3. Seis caras y ninguna en orden. Me cae bien ese cubo.
4. Si lo arreglas, no se lo digas al gaspacho. Le quitas la ilusión.
5. Gíralo tú, que a mí me cansa solo mirarlo.

### `lost-eight`: sacan la bola de Madame Zulema

1. La bola de Madame Zulema. Lo vio todo menos que se la dejaba.
2. Madame Zulema no vio venir que la perdería. Ni yo, la verdad.
3. Pregúntale algo. Si acierta, la factura va a Madame Zulema.
4. Agítala con fe. Yo la agito con pereza y responde igual.
5. Dice el futuro. El mío ya lo sé: butaca.

### `lost-maze`: sacan el laberinto del Minotauro

1. El laberinto del Minotauro. Ni él encontraba la salida.
2. El Minotauro lo dejó aquí. Dice que se perdía dentro.
3. Inclina despacio. Las prisas no sacan a nadie de un laberinto.
4. Si sale la bolita, avisa. Yo llevo años sin salir de aquí.
5. Muchos pasillos y una bolita. Como el salón, pero sin mí.

### `lost-walkman`: sacan el reproductor de cintas del Morry

1. Los cascos del Morry. Dice que suenan mejor que la radio.
2. El Morry lo dejó con la cinta puesta. Tiene buen gusto.
3. Súbele, que yo con música trabajo igual. O sea, nada.
4. Si se enreda la cinta, un boli y paciencia. Yo pongo el boli.
5. El Morry vendrá a por él cuando acabe la cara B.

### Respuestas de la bola 8

Van en `games/portal/lost/eight-ball.js`. Son exactamente 20, con la voz del jefe, de 60 caracteres como máximo para
que quepan en el triángulo: 7 síes, 6 noes y 7 evasivas. No son bocadillos del jefe: no pasan por `boss-brain` ni por
`BUBBLE_GAP_MS`.

1. Sí. Y ahora déjame en paz.
2. Seguro que sí. Lo firmo mañana.
3. Claro. Hasta yo lo veo venir.
4. Sí, pero no se lo cuentes a nadie.
5. Parece que sí. No me hagas mirar más.
6. Todo apunta a que sí. Yo apunto a la butaca.
7. Sin duda. Bueno, con una duda pequeñita.
8. No. Y no insistas, que me canso.
9. Ni de broma.
10. Mejor no. Créeme, lo digo por pereza.
11. Lo veo negro. Y eso que soy optimista.
12. No. Pregúntame algo más fácil.
13. Ni hoy ni mañana. Pasado, tampoco.
14. Pregunta luego. Estoy en mi descanso.
15. La bola dice que depende. Yo digo que también.
16. No sé. Agítala tú, que yo no tengo fuerzas.
17. Vuelve cuando abra la ventanilla. No abre.
18. Eso es mucho futuro para un martes.
19. Las aguas están turbias. Como mi café.
20. Quizás. Tal vez. Puede. Elige la que quieras.

## Frases de los juguetes

Los mensajes del botón «No» (la tarjeta de encima) no son del jefe. Son del cartel y van en `toys.js`. Se encadenan en
orden y empiezan en «Prohibido tocar.».
