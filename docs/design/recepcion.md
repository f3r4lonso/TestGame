# La entrada: quién atiende

Al cargar la página se sortea quién está tras el mostrador: el jefe o DJ Gengis, a partes iguales. Durante esa
visita atiende siempre el mismo. Los textos salen tal cual en `games/portal/desk-lines.js`: si cambia uno, cambia el otro.

- Los dos siguen el mismo guion: no hacen caso, al segundo timbrazo atienden, piden el nombre, lo apuntan del revés y
  dejan pasar. Cambian la voz, el dibujo y el motivo para no hacer caso.
- El jefe duerme y DJ Gengis no oye con los cascos.
- Tono de los dos: `docs/design/jefe.md`.
- Para ver a uno concreto: `sessionStorage.setItem('sma_portal_desk', 'dj')` (o `boss`) y recargar.

## El jefe

- **Al llegar:** Está dormido. Toca el timbre.
- **Primer timbrazo:** Mmm… cinco minutitos más.
- **Segundo timbrazo:** ¿Qué? Está cerrado. Bueno, no. ¿Nombre?
- **Sin nombre:** Sin nombre no hay ficha. Escribe uno, que las reglas no las hago yo.
- **Al volver del salón:** Otra vez despierto. Cambia el nombre o pasa, pero sin ruido.
- **Timbre mientras espera el nombre:** Ya te oí. / Se gasta el timbre, ¿eh? / Escribe tu nombre y déjame dormir.
- **Timbre con el nombre dado:** Que ya puedes pasar. / Otro timbrazo y me jubilo.
- **Nariz, sin hacer caso:** Mmm… eso no es el timbre. / Zzz… la nariz no… zzz.
- **Nariz, atento:** Cuidado, que es de la buena. / Esa nariz no es un botón. Bueno, un poco. / Cobro extra por eso. / Ay.
- **Ya te conoce:** Ah, Lola. Pasa, que se me enfría la siesta.
- **Apunta el nombre:** Apunté «aloL». ¿Era «Lola»? Uf, corregir. Hala, pasa.
- **Nombre que se lee igual del revés:** Apunté «ana». Del revés sale igual. Qué ahorro. Hala, pasa.

## DJ Gengis

- **Al llegar:** DJ Gengis no oye nada con los cascos. Toca el timbre.
- **Primer timbrazo:** Buen agudo. Dale otra vez, que lo grabo.
- **Segundo timbrazo:** El jefe duerme y pincho yo. ¿Qué nombre pongo en el cartel?
- **Sin nombre:** Un cartel sin nombre no llena la pista. Escribe el tuyo.
- **Al volver del salón:** ¿Nombre artístico nuevo? Cámbialo o pasa a la pista.
- **Timbre mientras espera el nombre:** Ese timbre va a tempo. / Otro así y te doy un bolo. / Escribe tu nombre, que entra el estribillo.
- **Timbre con el nombre dado:** La pista es tuya. Pasa. / Eso ya es un solo de timbre. Pasa.
- **Nariz, sin hacer caso:** Eso no es el volumen. / Ahí no se sube el bajo.
- **Nariz, atento:** Mi nariz no lleva graves. / Suena bien, pero no va a tempo. / Eso no viene en la mesa de mezclas.
- **Ya te conoce:** ¡Lola! La pista te esperaba. Pasa, que subo el bajo.
- **Apunta el nombre:** Pongo «aloL». Perdón, giré el disco al revés. «Lola», ¡a la pista!
- **Nombre que se lee igual del revés:** «ana» suena igual con el disco al revés. ¡Temazo! A la pista.
