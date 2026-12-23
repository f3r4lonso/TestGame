// Quién atiende la entrada y qué dice. Texto: docs/design/recepcion.md (si cambia uno, cambia el otro).
// Los dos siguen el mismo guion: no hacen caso, dos timbrazos, piden el nombre y lo apuntan a su manera.
// `wrote(name, wrong)` recibe también el nombre del revés, o `null` si se lee igual.

export const desks = {
  boss: {
    away: 'El jefe, dormido tras el mostrador',
    here: 'El jefe, medio despierto tras el mostrador',
    grunt: 'grumble',
    asleep: 'Está dormido. Toca el timbre.',
    firstRing: 'Mmm… cinco minutitos más.',
    ask: '¿Qué? Está cerrado. Bueno, no. ¿Nombre?',
    empty: 'Sin nombre no hay ficha. Escribe uno, que las reglas no las hago yo.',
    edit: 'Otra vez despierto. Cambia el nombre o pasa, pero sin ruido.',
    ringAsking: ['Ya te oí.', 'Se gasta el timbre, ¿eh?', 'Escribe tu nombre y déjame dormir.'],
    ringDone: ['Que ya puedes pasar.', 'Otro timbrazo y me jubilo.'],
    noseAway: ['Mmm… eso no es el timbre.', 'Zzz… la nariz no… zzz.'],
    noseHere: [
      'Cuidado, que es de la buena.',
      'Esa nariz no es un botón. Bueno, un poco.',
      'Cobro extra por eso.',
      'Ay.',
    ],
    known: (name) => `Ah, ${name}. Pasa, que se me enfría la siesta.`,
    wrote: (name, wrong) =>
      wrong
        ? `Apunté «${wrong}». ¿Era «${name}»? Uf, corregir. Hala, pasa.`
        : `Apunté «${name}». Del revés sale igual. Qué ahorro. Hala, pasa.`,
  },
  dj: {
    away: 'DJ Gengis, con los cascos puestos tras el mostrador',
    here: 'DJ Gengis, atento tras el mostrador',
    grunt: 'pop',
    asleep: 'DJ Gengis no oye nada con los cascos. Toca el timbre.',
    firstRing: 'Buen agudo. Dale otra vez, que lo grabo.',
    ask: 'El jefe duerme y pincho yo. ¿Qué nombre pongo en el cartel?',
    empty: 'Un cartel sin nombre no llena la pista. Escribe el tuyo.',
    edit: '¿Nombre artístico nuevo? Cámbialo o pasa a la pista.',
    ringAsking: [
      'Ese timbre va a tempo.',
      'Otro así y te doy un bolo.',
      'Escribe tu nombre, que entra el estribillo.',
    ],
    ringDone: ['La pista es tuya. Pasa.', 'Eso ya es un solo de timbre. Pasa.'],
    noseAway: ['Eso no es el volumen.', 'Ahí no se sube el bajo.'],
    noseHere: [
      'Mi nariz no lleva graves.',
      'Suena bien, pero no va a tempo.',
      'Eso no viene en la mesa de mezclas.',
    ],
    known: (name) => `¡${name}! La pista te esperaba. Pasa, que subo el bajo.`,
    wrote: (name, wrong) =>
      wrong
        ? `Pongo «${wrong}». Perdón, giré el disco al revés. «${name}», ¡a la pista!`
        : `«${name}» suena igual con el disco al revés. ¡Temazo! A la pista.`,
  },
};
