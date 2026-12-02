# Diseño visual: Element TD

## Objetivo
Hacer que cada partida se lea de un vistazo como una defensa elemental 3D: terreno táctil y rico, elementos distinguibles, ataques contundentes y HUD integrado, sin sacrificar la lectura táctica ni el rendimiento en navegador.

## No objetivos
- Cambiar reglas, balance, controles, simulación, mapa o protocolo multijugador.
- Añadir modelos/sonidos/archivos externos, dependencias o un sistema de partículas general nuevo.
- Alterar las 189 parcelas de construcción ni la forma fiel del carril.

## Base y restricciones
La escena usa Three.js local, terreno de 22×30 tiles, geometría procedural, mallas instanciadas, sombras PCF y efectos temporales existentes (proyectiles, haces, anillos, texto y estallidos). Las torres ya usan formas/materiales por arquetipo y elemento; las criaturas tienen seis siluetas elementales e indicadores de estado. El HUD DOM usa marco piedra/oro con acentos elementales.

Conservar primitivas, materiales y pools existentes como primera opción. Mantener el mapa legible desde los ángulos y distancias actuales; ningún detalle debe confundirse con parcela, carril, enemigo o selección. El color no será el único código de elemento/estado. Respetar móvil y coste de render. Todo parámetro numérico nuevo o ajustado debe ser una constante nombrada (p. ej. `PATH_ROUGHNESS`, `IMPACT_DURATION`, `HUD_ELEMENT_ACCENT`).

## Aproximación
Mejorar escena y HUD existentes con cambios procedurales acotados, sin rehacerlos ni introducir assets. Prioridad: (1) legibilidad del terreno/casillas y carril, (2) identidad elemental consistente, (3) feedback de impacto que comunique disparo/daño sin tapar la acción; hitos y HUD completan la dirección.

## Dirección por área
1. **Terreno y camino:** añadir variación de superficie de baja amplitud, determinista por coordenada; conservar parcelas 1×1 con borde continuo y contraste claro. Diferenciar camino de césped/muros mediante color, rugosidad y detalles planos. No desplazar ni inclinar tiles. Preferir instancing/materiales compartidos.
2. **Identidad elemental:** mantener el color `EINFO` como acento y reforzarlo con forma/motivo/silueta procedural, coherente entre torre, criatura, proyectil/efecto e interfaz. En torres mixtas, mostrar elementos secundarios como acentos separados. Estados (aturdido, ralentizado, vulnerabilidad, daño periódico) deben distinguirse también mediante forma/icono.
3. **Impacto de ataques:** distinguir lanzamiento, impacto y efecto persistente usando VFX/pools existentes. Añadir destello/onda breve y partículas limitadas al impacto; reforzar retroceso/emisión de torre y reacción del objetivo. AOE debe tener centro/alcance claros. Sin flash de pantalla ni efectos que oculten barras de vida o parcelas.
4. **Camino, portal y santuario:** entrada verde y salida/objetivo rojo, cada uno con forma distinta y rótulo/símbolo. Añadir marcas direccionales discontinuas sutiles en el carril, sin invadir casillas ni confundirse con selección/rangos. Animación lenta, no estroboscópica.
5. **HUD elemental:** conservar piedra/oro como base y usar color elemental como acento en tarjetas, torre seleccionada y próximos enemigos, acompañado de nombre/símbolo. Unificar jerarquía, estados y contraste en recursos, oleadas, panel y cartas. Mantener objetivos táctiles y adaptación móvil; no depender de emoji para información esencial.

## Valores de partida ajustables
- Variación de luminosidad del suelo: máximo ±4% entre tiles.
- Geometría decorativa añadida: máximo 2 instancias por tile de camino; ninguna luz dinámica por tile.
- Impacto: 0,18–0,35 s; máximo 8 fragmentos por impacto; pool y límite global simultáneo como constantes.
- Pulso de portal/santuario: ciclo de 2,5–4 s, variación de escala ≤8%, sin parpadeo abrupto.
- Contraste texto/fondo del HUD: al menos 4.5:1; señalización importante conserva forma o etiqueta.
- Mantener pixel ratio máximo 2 y no aumentar sombras de 2048² sin medir.

## Criterios de aceptación
- A zoom mínimo/máximo se distinguen césped construible, camino, muros, torres y rango; cada una de las 189 parcelas sigue siendo identificable.
- Se distinguen los seis elementos en torres/criaturas y UI sin depender solo del color; los estados alterados tampoco se confunden.
- Disparo, impacto directo y área de efecto se reconocen inmediatamente y no ocultan sostenidamente enemigo, barra, casilla o HUD.
- Portal y santuario se distinguen por ubicación, forma y señal, incluso en móvil y escala de grises.
- HUD legible y controles utilizables en móvil, sin bloquear zonas necesarias para colocar torres.
- Sin errores de consola; comprobar móvil y escritorio. En dispositivo de referencia, el coste visual nuevo no reduce el FPS promedio más de 10% durante 60 s de oleada con efectos.
- Valores visuales ajustables agrupados en constantes nombradas, no dispersos como literales.

## Riesgos y mitigaciones
- **Ruido visual:** probar vista alejada y combate concurrido; reducir densidad/opacidad antes que sumar detalle.
- **Coste GPU/CPU de VFX:** límite simultáneo, geometría/materiales reutilizados y medición móvil; no crear luces puntuales por efecto.
- **Color no accesible:** añadir icono, patrón, forma o texto y comprobar en escala de grises.
- **Raycast alterado por terreno:** conservar plano y límites de parcelas; decoración no interactiva.
- **HUD tapa el tablero en móvil:** probar orientación vertical y evitar cubrir carril o zonas de colocación.
