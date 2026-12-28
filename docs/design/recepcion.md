# La entrada: quién atiende

Al cargar la página se sortea quién está tras el mostrador: el jefe, DJ Gengis o Morry, a partes iguales. Durante esa
visita atiende siempre el mismo. Los textos salen tal cual en `games/portal/desk-lines.js`: si cambia uno, cambia el otro.

- Los tres siguen el mismo guion: no hacen caso, al segundo timbrazo atienden, piden el nombre, lo apuntan del revés y
  dejan pasar. Cambian la voz, el dibujo y el motivo para no hacer caso.
- El jefe duerme, DJ Gengis no oye con los cascos y Morry mira su pantalla.
- Tono del jefe y de DJ Gengis: `docs/design/jefe.md`. El de Morry: `docs/design/hacker.md`.
- Para ver a uno concreto: `sessionStorage.setItem('sma_portal_desk', 'dj')` (o `boss`, `hacker`) y recargar.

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

## Morry, el hacker

- **Al llegar:** Morry solo mira su pantalla. Toca el timbre.
- **Primer timbrazo:** Un momento, estoy entrando en la NASA. O en su web.
- **Segundo timbrazo:** He hackeado la recepción. Bueno, estaba abierta. ¿Nombre?
- **Sin nombre:** Eso está más vacío que mi agenda. Escribe un nombre.
- **Al volver del salón:** ¿Identidad nueva? Muy de hacker. Cámbiala o pasa.
- **Timbre mientras espera el nombre:** Detecto un timbre. Soy buenísimo. / Más flojo, que se despierta el gato. / Escribe tu nombre. No miro. Bueno, miro.
- **Timbre con el nombre dado:** Acceso concedido. Pasa. / La puerta ya está hackeada. Se empuja.
- **Nariz, sin hacer caso:** Intruso en la nariz. Sigo tecleando. / Esa tecla no es mía.
- **Nariz, atento:** Eso no reinicia nada. Ya lo probé. / Contraseña incorrecta. / Nariz protegida. Más o menos.
- **Ya te conoce:** Lola. Lo sabía antes de que entraras. Lo pone aquí. Pasa.
- **Apunta el nombre:** Te cifro: «aloL». Nadie sabrá que eres «Lola». Pasa.
- **Nombre que se lee igual del revés:** «ana», cifrado, da «ana». Mi mejor fallo. Pasa.
