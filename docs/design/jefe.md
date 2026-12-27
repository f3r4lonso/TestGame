# El jefe en el salón: frases y tiempos

Autoría de diseño de juego. Las frases salen tal cual en `games/portal/boss-lines.js`. Si cambia una, cambia la otra.

## Tono

- Un viejo golfo de barra de bar que nunca maduró: cuenta chistes malísimos muy convencido y solo le hacen gracia a él.
  Socarrón, no payaso: nada de disfraces ni bobadas infantiles.
- Vago. Se queja de la siesta, del ruido, del trabajo y de la butaca. Nunca de quien juega.
- Es el mecánico del salón. Por eso va lleno de aceite de motor y polvo, con su trapo y su llave inglesa.
- Está cansado por dos culpables: DJ Gengis no lo deja dormir y el hacker rompe las máquinas que él arregla. Protesta de
  los dos con cariño.
- Feo y sucio de trabajar, sin dar asco: ni mocos, ni babas, ni olores.
- Absurdo, no cruel: la lógica del jefe es siempre un poco torcida («Cobro por mirar»).
- Frases cortas, en español y de tú. Una o dos oraciones, 80 caracteres como máximo.
- Ni insultos ni apodos para quien juega. Nada sobre grupos reales de personas, aspecto físico ajeno ni salud.
- Sin emojis ni onomatopeyas escritas de forma que un lector de pantalla las deletree.

## Reglas de tiempo

| Regla                                                            | Valor                                                                                           |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Hueco entre bocadillos                                           | 4000 ms (`BUBBLE_GAP_MS`). Los temas que lo molestan dentro del hueco, nada                     |
| Tocarlo a él (`poke`)                                            | Siempre contesta, sin esperar el hueco                                                          |
| Sacar o guardar la Pokédex en la caja (`pokedex`, `pokedexBack`) | Siempre contestan, como `poke`. Salen en el bocadillo de la caja                                |
| Abrir la caja o sacar un objeto (`lost-open`, `lost-*`)          | Siempre contestan, como `poke`                                                                  |
| Repetición                                                       | No repite una frase hasta haber dicho todas las de su fuente                                    |
| Chiste en dos tiempos                                            | La pregunta 1,8 s (`PUNCHLINE_MS`) y después el remate; un lector de pantalla lo oye de una vez |
| Bocadillo                                                        | Visible unos 3 s y se va solo                                                                   |
| Vuelve a dormirse                                                | Unos 6 s sin que nadie lo moleste; cada molestia reinicia la cuenta                             |
| Fuera de la vista                                                | Su queja sale en un bocadillo en el borde de la pantalla                                        |

## Frases por fuente

### `poke`: se le toca a él o a su nariz

Suyas:

1. ¿Eh? Estaba cerrando los ojos por dentro.
2. Cinco minutitos más. Los de antes no cuentan.
3. Yo no he sido. Fue mi IA.
4. Esta butaca no se levanta sola. Yo tampoco.
5. Mmm… soñaba con una siesta mejor que esta.
6. Otro toque y cobro la butaca por horas.
7. Sí, sí, trabajo. Mira cómo trabajo.
8. Ya voy. Ya voy. Bueno, no voy.
9. Maduro el lunes. No digo qué lunes.
10. Este chiste es más viejo que yo. Y ya es decir.
11. Mi madre dice que ya cambiaré. Lleva cincuenta años diciéndolo.
12. Me sé otro peor. Siempre me sé otro peor.
13. Yo de joven era igual. De vago, digo.
14. Anoche el DJ, esta mañana el hacker. ¿Y yo cuándo duermo?
15. El hacker las rompe y yo las arreglo. Adivina quién madruga.
16. Llevo tres noches sin pegar ojo. Gracias, Gengis.
17. Esto no es mugre, es aceite de motor. Del bueno.
18. ¿Que si está arreglada? Hace menos ruido. Eso es arreglada.
19. Me han sobrado dos tornillos. Siempre sobran dos tornillos.

Chistes malos conocidos (los puntos suspensivos separan pregunta y remate). No se inventan:

1. ¿Cuáles son las vacas más perezosas? … Vacaciones.
2. ¿Qué hace un pez? … Nada.
3. Van dos y se cae el del medio.
4. ¿Qué le dice un techo a otro? … Techo de menos.
5. ¿Qué hace una abeja en el gimnasio? … Zum-ba.
6. ¿Cómo se llama un oso sin dientes? … Un osito de goma.
7. ¿Cómo se dice pañuelo en japonés? … Saka-moko.
8. ¿Cuál es el animal más antiguo? … La cebra, que está en blanco y negro.
9. ¿Está Agustín? … No, estoy incomodín.
10. ¿Qué le dice una impresora a otra? … ¿Esa hoja es tuya o es impresión mía?
11. ¿Cómo se despiden los químicos? … Ácido un placer.
12. ¿Por qué el tomate no toma café? … Porque toma té.
13. ¿Qué le dice una iguana a su hermana gemela? … Somos iguanitas.
14. ¿Qué hace un perro con un taladro? … Taladrando.
15. ¿Por qué las focas miran hacia arriba? … Porque ahí están los focos.
16. ¿Cuál es el café más peligroso? … El ex-preso.
17. ¿Qué le dice un jaguar a otro? … Jaguar you?
18. ¿Qué le dice el 1 al 10? … Para ser como yo, tienes que ser sin-cero.
19. ¿Cuál es el colmo de un electricista? … Que no le sigan la corriente.
20. ¿Cómo se dice veterinario en inglés? … Dog-tor.

Refranes mal dichos:

1. Camarón que se duerme, no se le miran los dientes.
2. A quien madruga, buena sombra le cobija.
3. Más vale pájaro en mano que cuchara de palo.
4. Siempre hay un tuerto para un descosido.
5. Dime con quién andas y el olmo te dará peras.
6. A río revuelto, calumnia, que algo queda.
7. El que madruga encuentra todo cerrado.
8. Ni lo sé ni falta que me importa.

Los Simpson, con el doblaje de España:

1. A la grande la llamo Mordiscos.
2. La moraleja es: no os esforcéis.
3. Multiplícate por cero.
4. Nucelar. La palabra es nucelar.
5. Era mi primerito día.
6. Yo no he sido.

### `music`: DJ Gengis pone un tema

Se queja de la música o de DJ Gengis con cariño, nunca de quien la pide.

1. Conquista el botón de apagar.
2. Baja eso. Mi siesta no tiene estribillo.
3. Ese Gengis no descansa nunca. Qué mala influencia.
4. Qué ritmo. Casi muevo un pie. Casi.
5. Yo también pincho. Sobre todo planes.
6. La música amansa a las fieras. A mí me desvela.
7. Otro tema y cobro entrada al silencio.
8. Eso es un temazo. Para otro salón.
9. Toda la noche con el bum, bum. Y mañana, a arreglar máquinas.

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

### `hack`: se acepta el reto de Morry

Protesta porque le hackean el local. Se queja de Morry y del lío, nunca de quien juega. No contesta siempre: respeta el
hueco entre bocadillos, como `music`. Qué se hackea y los textos de Morry: `docs/design/hacker.md`.

1. ¿Que me hackean el local? Con lo que cuesta no cuidarlo.
2. Morry, ese enchufe lo pago yo.
3. Hackead bajito, que estoy en mi descanso.
4. Si os lleváis algo, que sea el trabajo pendiente.
5. Mi caja fuerte no se toca. Ni yo la toco, por pereza.
6. Otro reto. En este salón se trabaja demasiado.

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

## DJ Gengis

El contrapunto del jefe: fiestero, incansable y convencido de que todo mejora subiendo el volumen. Habla de la pista como
un conquistador y presume de bajo. Se pica con el jefe, nunca con quien juega. Está inspirado en Ariel, amigo del salón y
autor de la música: nada de bromas sobre su físico. Las frases van en `games/portal/dj-lines.js`, 80 caracteres como máximo.

Un toque pincha el siguiente tema y otro lo para. La primera vez presenta cada tema:

- `empty-room`: Una habitación vacía. La lleno en dos compases.
- `tick-tock`: Tictac. Eso no es un reloj, es el ritmo.
- `pixelated-panic`: ¡Pánico en píxeles! Que tiemble la butaca.
- `victory-fades`: Esta es de ganar despacio. Manos arriba, con calma.

Después, al ponerlo (`play`):

1. ¡Esta noche conquistamos la pista!
2. Vengo del bajo. De ahí saco los graves.
3. Tú pide. Del volumen me encargo yo.
4. El jefe duerme. Me lo tomo como un reto.
5. Mi imperio llega hasta donde llegan los altavoces.
6. Conquisté medio salón. El otro medio es una butaca.
7. Si no tiembla el suelo, es que falta bajo.

Al pararlo (`stop`):

1. ¿Silencio? Eso lo ha pedido el jefe.
2. Pausa. Los imperios también descansan.
3. Paro, pero la pista sigue siendo mía.
4. Qué silencio. Oigo roncar la butaca.
5. Cinco minutos y vuelvo a conquistar.
6. Tengo otro preparado. Tú avisa.

Detrás de la consola (`games/consola/lines.js`), primero enseña, en este orden:

1. Dale a Play en el plato rojo. Así empieza todo.
2. Ahora Play en el verde. Yo te cuadro el ritmo.
3. Mueve el crossfader y pasa de un tema a otro.
4. Agarra un disco y muévelo adelante y atrás.
5. Elige un ritmo. Cumbia, house, lo que pida la pista.
6. Toca los pads encima. Aquí no se desafina.
7. Pulsa Grabar y toca. Se repetirá solo.

Y después da consejos:

- Ya sabes más que yo. No se lo digas al jefe.
- Quita los graves un momento y devuélvelos de golpe.
- Un Loop, un Eco y el otro plato. Eso es conquistar.
- El filtro a la derecha, una Subida y a soltarlo todo.
- Si no tiembla el suelo, es que falta bajo.
