# Element TD en el portal

Añadir el juego existente como máquina de Arcade, para jugar en solitario o crear salas de hasta cuatro personas sin salir del portal.

**Enfoque aprobado:** alojar Element TD como segundo servicio en el proyecto Railway existente y abrir su URL HTTPS en el reproductor actual. El servicio conserva su propio WebSocket. Un alojamiento estático no serviría para las salas y fusionar ambos servidores no es necesario.

No añadir tarjeta ni activar un plan de pago. No modificar las reglas de Element TD, el backend de Ajedrez ni el dominio del portal. Verificar la navegación desde el portal y la creación de una sala pública de prueba.
