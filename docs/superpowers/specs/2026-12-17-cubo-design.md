# Puzles: El cubo del jefe

## Objetivo y decisiones

Abrir la sección de puzles con un cubo 3×3 que se pueda examinar y resolver. El usuario quiere verlo en la interfaz como la Pokédex, sin intervención del personaje, y jugar en un proyecto independiente. Eligió Three.js. Los detalles siguientes son propuestas de diseño.

## Enfoques

- **Three.js (elegido):** perspectiva, iluminación y selección precisa de piezas en 3D a cambio de una dependencia y WebGL. Cargar una versión fija local con su licencia solo dentro de `games/cubo/`, sin tocar `games/vendor/` ni añadir un proceso de compilación.
- **CSS 3D:** menos peso y sin dependencia, pero exige resolver a mano la selección y la profundidad de las piezas en movimiento.

## Del salón al puzle

Un botón con un pequeño cubo isométrico de colores, accesible como «Puzles: El cubo del jefe», se ve en la barra tanto en la entrada como en el pasillo. Convive con la Pokédex en móvil. Mientras haya un solo puzle, abre directamente el visor habitual con `games/cubo/index.html`. Usar un color propio para el visor. Al volver se recupera el foco. Sin máquina adicional, diálogo del jefe ni menú intermedio.

Al cerrar, respetar el estado de la entrada: el pasillo solo vuelve a estar activo si ya se había entrado. Omitir la actualización del marcador de máquina para este acceso.

## Partida

En español, con el cubo grande centrado sobre fondo oscuro, tres caras a la vista y seis colores clásicos. Empieza resuelto para practicar. Arrastrar el fondo rota la vista; arrastrar una pieza gira su capa un cuarto de vuelta en la dirección del gesto. Admitir ratón y dedo, también en capas centrales. Ofrecer controles de teclado e instrucciones visibles. No contar cambios de vista. Respetar movimiento reducido.

«Mezclar» inicia un reto con una secuencia legal aleatoria que no termina resuelta. «Reiniciar» restaura esa mezcla, o el estado resuelto en práctica. «Deshacer» invierte el último giro del jugador sin deshacer la mezcla. Cada giro manual o deshecho suma uno. El tiempo empieza con el primer giro del reto. Al quedar cada cara de un solo color, parar, anunciar el resultado y guardar el mejor tiempo local si es posible. En práctica no hay récord. Cerrar descarta la partida. Sin cuentas, clasificación remota ni solucionador.

Solo el primer intento de cada mezcla cuenta para récord. Reiniciar pone tiempo y movimientos a cero y marca el reintento como práctica. Tras resolver, el resultado queda fijo y se puede seguir jugando en práctica; «Mezclar» abre otro reto.

## Implementación y aceptación

Separar el estado discreto de las piezas de la escena. Aplicar cada giro una vez, sin acumular errores de precisión ni solapar animaciones. Si no hay WebGL, mostrar un aviso legible. Quedan a criterio del equipo los materiales, las teclas, la duración de los giros y la organización de módulos.

Verificar giros inversos, cuatro giros iguales, mezcla reversible, victoria y reinicio. Probar apertura, manipulación y regreso en escritorio y móvil, también con la Pokédex presente, y juego directo en pestaña. Comprobar consola, lint, pruebas del portal y presupuesto inicial inferior a 300 KB sin descargar Three.js al visitar el salón.
