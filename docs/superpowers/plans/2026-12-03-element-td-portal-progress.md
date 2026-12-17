# SDD ledger — plan: docs/superpowers/plans/2026-12-03-element-td-portal.md

Pre-flight: Task 1 → Task 2. La URL HTTPS del servicio pasó a ser `https://element-td-production-fccbddc2.up.railway.app/`.

Ruling: Trabajar sobre la rama `salon-recreativo` pedida («aquí»), preservando cambios previos, y empaquetar el otro repositorio en una copia temporal de ejecución; un worktree limpio omitiría cambios del juego aún sin commit.

Task 1: Railway informa SUCCESS y `/healthz` responde `ok`. Pendiente verificar sala.

Task 2: Ruling: Añadir también enlace sin JS en `index.html` y actualizar otros tests de recuento; de lo contrario, se romperían el acceso alternativo y las comprobaciones del catálogo.

Task 2: RED en `node --test tests/portal/catalog.test.mjs`: no aparecía Element TD en Arcade y el catálogo aún tenía 15 juegos.

Task 1: complete. WSS público: dos clientes crean y comparten una sala y reciben el arranque.

Task 2: Ruling: Añadir arte SVG y color al mueble; sin ambos, los tests de arte y la inicialización de todo el salón fallan.

Task 2: GREEN de la integración con ocho pruebas Playwright y lint limpio. El nuevo juego no guarda récord en el portal: se actualiza el recuento correspondiente de siete a ocho. Permanece un test ajeno de sonido que importa un módulo aún ausente.

Task 2: Ruling: El HTML, CSS y JS en producción coinciden con la copia de despliegue previa y no usan el salón nuevo. Publicar una tarjeta Arcade en el diseño existente, no reemplazar el portal por el rediseño completo. El mueble queda en el catálogo local para cuando se publique el salón.

Final: La revisión indicó que faltaba un enlace alternativo al iframe y que un test de teclado dependía de un índice fijo. Ambos se comprobaron en rojo y se corrigieron. Playwright local: 10/10; lint limpio. En producción, el juego real y el enlace alternativo funcionan en dos tamaños y Ajedrez sigue devolviendo JSON.
