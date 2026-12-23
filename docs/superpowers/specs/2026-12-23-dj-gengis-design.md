# DJ Gengis y el jefe chistoso

Fecha: 2026-12-23 · Estado: aprobado en conversación (primera entrega)

## Intención

Los juguetes del pasillo (burbujas, botón «No» y latas) no gustan. En su lugar, un rincón de música con temas de
Ariel, amigo del dueño del portal y autor de la música de Bad Education, que aparece como **DJ Gengis**. Es el
contrapunto del jefe: uno quiere dormir y el otro no para la música.

## Primera entrega

- **Fuera** los tres juguetes, con sus estilos, sonidos, frases y tests. Se quedan el jefe, su tele y «Nosotros».
- **DJ Gengis** (`dj.js`, `dj-music.js`, `assets/dj-art.js`): en su cabina. Un toque pincha el siguiente tema y otro lo
  para; al acabar, sigue el siguiente. El faldón dice qué suena. Calla dentro de un juego y vuelve al salir. Apagar el
  sonido lo para. Nunca suena a la vez que el walkman. Cada tema se descarga al ponerlo. El jefe se queja (`music`).
- **Sin rocola:** se probó una junto a la cabina y el dueño la descartó.
- **El jefe** gana, al tocarlo, chistes malos conocidos, refranes mal dichos y frases de Los Simpson (doblaje de
  España). Un chiste puede ir en dos tiempos: `[pregunta, remate]`. No repite hasta haberlas dicho todas.

## El personaje

Dibujo propio en el estilo del salón, a partir de una foto de Ariel que no se publica: cresta corta, barba cerrada,
ojos cerrados de quien escucha, camiseta negra con octógono y su bajo con correa estampada. Lleva auriculares y capa de
conquistador. Caricatura cariñosa: ninguna broma sobre su físico ni rasgos étnicos exagerados.

## Enfoques

- Audio con `<audio>` (elegido): descarga progresiva, sin decodificar el tema entero en memoria.
- Audio con `AudioBuffer`: hará falta en la consola para el scratch, no aquí.

## Después

1. Consola de DJ en modo libre: hecha en `games/consola/`. Se probó antes un disco suelto y el dueño lo descartó: pedía
   una consola completa, con varios instrumentos y mejor diseño. 2. Modo sesión con público y récord.

## Permisos

El dueño confirmó el 2026-12-23 que Ariel acepta y que paga Suno. Su crédito y el enlace a su perfil van en «Nosotros».

## Archivada

El jefe como agente de IA real: Worker de Cloudflare, saldo prepago con tope, acciones de una lista cerrada y las
frases fijas como respaldo. Aparcada por decisión del dueño.
