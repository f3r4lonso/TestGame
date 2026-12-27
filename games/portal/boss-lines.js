// Frases del jefe. Tono y reglas de tiempo: docs/design/jefe.md (si cambia una, cambia la otra).

// Chistes malos de toda la vida. En dos tiempos: [pregunta, remate].
const badJokes = [
  ['¿Cuáles son las vacas más perezosas?', 'Vacaciones.'],
  ['¿Qué hace un pez?', 'Nada.'],
  'Van dos y se cae el del medio.',
  ['¿Qué le dice un techo a otro?', 'Techo de menos.'],
  ['¿Qué hace una abeja en el gimnasio?', 'Zum-ba.'],
  ['¿Cómo se llama un oso sin dientes?', 'Un osito de goma.'],
  ['¿Cómo se dice pañuelo en japonés?', 'Saka-moko.'],
  ['¿Cuál es el animal más antiguo?', 'La cebra, que está en blanco y negro.'],
  ['¿Está Agustín?', 'No, estoy incomodín.'],
  ['¿Qué le dice una impresora a otra?', '¿Esa hoja es tuya o es impresión mía?'],
  ['¿Cómo se despiden los químicos?', 'Ácido un placer.'],
  ['¿Por qué el tomate no toma café?', 'Porque toma té.'],
  ['¿Qué le dice una iguana a su hermana gemela?', 'Somos iguanitas.'],
  ['¿Qué hace un perro con un taladro?', 'Taladrando.'],
  ['¿Por qué las focas miran hacia arriba?', 'Porque ahí están los focos.'],
  ['¿Cuál es el café más peligroso?', 'El ex-preso.'],
  ['¿Qué le dice un jaguar a otro?', 'Jaguar you?'],
  ['¿Qué le dice el 1 al 10?', 'Para ser como yo, tienes que ser sin-cero.'],
  ['¿Cuál es el colmo de un electricista?', 'Que no le sigan la corriente.'],
  ['¿Cómo se dice veterinario en inglés?', 'Dog-tor.'],
];

const brokenSayings = [
  'Camarón que se duerme, no se le miran los dientes.',
  'A quien madruga, buena sombra le cobija.',
  'Más vale pájaro en mano que cuchara de palo.',
  'Siempre hay un tuerto para un descosido.',
  'Dime con quién andas y el olmo te dará peras.',
  'A río revuelto, calumnia, que algo queda.',
  'El que madruga encuentra todo cerrado.',
  'Ni lo sé ni falta que me importa.',
];

// Los Simpson, doblaje de España.
const simpsonsQuotes = [
  'A la grande la llamo Mordiscos.',
  'La moraleja es: no os esforcéis.',
  'Multiplícate por cero.',
  'Nucelar. La palabra es nucelar.',
  'Era mi primerito día.',
  'Yo no he sido.',
];

export const bossLines = {
  // Se le toca a él o a su nariz.
  poke: [
    '¿Eh? Estaba cerrando los ojos por dentro.',
    'Cinco minutitos más. Los de antes no cuentan.',
    'Yo no he sido. Fue mi IA.',
    'Esta butaca no se levanta sola. Yo tampoco.',
    'Mmm… soñaba con una siesta mejor que esta.',
    'Otro toque y cobro la butaca por horas.',
    'Sí, sí, trabajo. Mira cómo trabajo.',
    'Ya voy. Ya voy. Bueno, no voy.',
    'Maduro el lunes. No digo qué lunes.',
    'Este chiste es más viejo que yo. Y ya es decir.',
    'Mi madre dice que ya cambiaré. Lleva cincuenta años diciéndolo.',
    'Me sé otro peor. Siempre me sé otro peor.',
    'Yo de joven era igual. De vago, digo.',
    'Anoche el DJ, esta mañana el hacker. ¿Y yo cuándo duermo?',
    'El hacker las rompe y yo las arreglo. Adivina quién madruga.',
    'Llevo tres noches sin pegar ojo. Gracias, Gengis.',
    'Esto no es mugre, es aceite de motor. Del bueno.',
    '¿Que si está arreglada? Hace menos ruido. Eso es arreglada.',
    'Me han sobrado dos tornillos. Siempre sobran dos tornillos.',
    ...badJokes,
    ...brokenSayings,
    ...simpsonsQuotes,
  ],
  // DJ Gengis pone un tema.
  music: [
    'Conquista el botón de apagar.',
    'Baja eso. Mi siesta no tiene estribillo.',
    'Ese Gengis no descansa nunca. Qué mala influencia.',
    'Qué ritmo. Casi muevo un pie. Casi.',
    'Yo también pincho. Sobre todo planes.',
    'La música amansa a las fieras. A mí me desvela.',
    'Otro tema y cobro entrada al silencio.',
    'Eso es un temazo. Para otro salón.',
    'Toda la noche con el bum, bum. Y mañana, a arreglar máquinas.',
  ],
  // Se acepta el reto de Morry.
  hack: [
    '¿Que me hackean el local? Con lo que cuesta no cuidarlo.',
    'Morry, ese enchufe lo pago yo.',
    'Hackead bajito, que estoy en mi descanso.',
    'Si os lleváis algo, que sea el trabajo pendiente.',
    'Mi caja fuerte no se toca. Ni yo la toco, por pereza.',
    'Otro reto. En este salón se trabaja demasiado.',
  ],
  // Sacan de la caja de objetos perdidos el aparato de Pablo. Valen para el jefe dormido y el despierto.
  pokedex: [
    'Eso es de Pablo. Se lo dejó en la butaca de al lado.',
    'Los bichos de Pablo. Mira, pero no los cambies de sitio.',
    'Pablo vuelve a por él cualquier día. Cualquier año.',
    'Úsalo bien, que luego Pablo me pide cuentas.',
    'Sin gastarle la pila, que no es mío y no hay recambio.',
    'Cinco minutitos y a la caja. O diez.',
    '¿Quién toca la libreta de bichos de Pablo? Hay cola.',
  ],
  // Lo guardan en la caja.
  pokedexBack: [
    'A la caja, que Pablo lo quiere entero.',
    'Gracias. Ahora sí puedo seguir sin hacer nada.',
    'Devuelto sin un rasguño. Te contrato… mañana.',
    'Tú sabes más bichos que Pablo. No se lo digas.',
    'Bien guardado. Si viene Pablo, yo no he visto nada.',
  ],
  // Caja de objetos perdidos: se abre la caja.
  'lost-open': [
    'La caja de lo que nadie reclama. Igual que mis horas extra.',
    'Lo que se deja aquí, aquí se queda. Como yo.',
    'Mira, pero si algo es tuyo, trae pruebas. Y un recibo.',
    'Ahí dentro hay más historia que en mi currículum.',
    'Objetos perdidos. Los encuentro yo, sin levantarme.',
  ],
  // Sacan el mazo del Tato.
  'lost-truco': [
    'El mazo del Tato. Decía que con él no perdía nunca. Aquí está.',
    'Ese mazo canta envido solo. Por eso el Tato lo dejó.',
    'El Tato juraba que el ancho de espadas le guiñaba un ojo.',
    'Se juega de a dos. Yo hago de rival, pero desde la butaca.',
    'Si ves al Tato, dile que le debo un truco. Que no pienso pagar.',
  ],
  // Sacan la baraja de la abuela Beba.
  'lost-solitaire': [
    'La baraja de la abuela Beba. Con ella no se hacen trampas.',
    'La abuela Beba ganaba siempre. Al solitario, que tiene mérito.',
    'Esas cartas huelen a colonia y a tarde de domingo.',
    'Se juega solo, como trabajo yo. Pero tú con ganas.',
    'Ordénalas bien, que la abuela Beba lo nota desde lejos.',
  ],
  // Sacan el cubo del gaspacho.
  'lost-cubo': [
    'El cubo del gaspacho. Se lo olvidó una vez y aquí sigue.',
    'El gaspacho dijo que volvía. Lo dijo una vez, eso sí.',
    'Seis caras y ninguna en orden. Me cae bien ese cubo.',
    'Si lo arreglas, no se lo digas al gaspacho. Le quitas la ilusión.',
    'Gíralo tú, que a mí me cansa solo mirarlo.',
  ],
  // Sacan la bola de Madame Zulema.
  'lost-eight': [
    'La bola de Madame Zulema. Lo vio todo menos que se la dejaba.',
    'Madame Zulema no vio venir que la perdería. Ni yo, la verdad.',
    'Pregúntale algo. Si acierta, la factura va a Madame Zulema.',
    'Agítala con fe. Yo la agito con pereza y responde igual.',
    'Dice el futuro. El mío ya lo sé: butaca.',
  ],
  // Sacan el laberinto del Minotauro.
  'lost-maze': [
    'El laberinto del Minotauro. Ni él encontraba la salida.',
    'El Minotauro lo dejó aquí. Dice que se perdía dentro.',
    'Inclina despacio. Las prisas no sacan a nadie de un laberinto.',
    'Si sale la bolita, avisa. Yo llevo años sin salir de aquí.',
    'Muchos pasillos y una bolita. Como el salón, pero sin mí.',
  ],
  // Sacan el reproductor de cintas del Morry.
  'lost-walkman': [
    'Los cascos del Morry. Dice que suenan mejor que la radio.',
    'El Morry lo dejó con la cinta puesta. Tiene buen gusto.',
    'Súbele, que yo con música trabajo igual. O sea, nada.',
    'Si se enreda la cinta, un boli y paciencia. Yo pongo el boli.',
    'El Morry vendrá a por él cuando acabe la cara B.',
  ],
};
