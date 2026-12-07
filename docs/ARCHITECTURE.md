# Arquitectura de HojaVerde

## Decisiones MVP

- Monolito modular en NestJS.
- PostgreSQL/Prisma is the persistent source of truth. Memory repositories are
  selected explicitly for tests and isolated development only.
- Una sede por instalación en la primera versión.
- REST para comandos y consultas; Socket.IO para notificaciones y sincronización.
- REST es el contrato activo y la fuente de verdad; Socket.IO sigue planificado.
- TanStack Query como caché de datos del servidor en React Native.
- Expo Router para navegación y separación por rol.
- `packages/contracts` es la fuente compartida de tipos, enums y validaciones Zod.
- `WeeklyMenuItem.price` is the public amount; `cost` remains separate/internal.
- Staff sign in with username/password; the API issues role-bearing sessions.

## Persistencia y modos de datos

Los repositorios en memoria arrancan vacíos y se usan únicamente cuando el modo
mock se solicita de forma explícita o en pruebas con fixtures identificados como
QA. La app no precarga ni presenta datos sintéticos como datos comerciales.

Los módulos de aplicación dependen de interfaces de repositorio. El modo
PostgreSQL registra adaptadores Prisma; la configuración debe fallar claramente
si falta `DATABASE_URL`, nunca cambiar silenciosamente a memoria. El modo mock
usa las mismas interfaces y contratos.

No se ejecutan migraciones hasta comprobar la URL local configurada y el estado
de `prisma migrate status`. Las migraciones nuevas son aditivas y no deben
borrar ni sobrescribir datos. El servicio PostgreSQL local está activo; las
credenciales/base se configuran solo en `apps/api/.env` y nunca se guardan en
Git ni se comparten en el chat.

## Modelo de datos (MVP de una sede)

`WeeklyMenuItem` mantiene `cost` (nullable) y `price` como importes distintos.
La carta muestra `price`; `cost` se mantiene interno y no se utiliza como
fallback. Cada línea de pedido copia `name` a `itemNameSnapshot` y `price` a
`unitPriceSnapshot`, preservando el valor histórico aunque luego cambie el
producto. Categoría e imagen son opcionales para poder conservar registros
existentes; no se inventan categorías ni fotografías.

Relaciones:

- `Staff` tiene `username`, `passwordHash`, rol (`waiter`, `cook` o `manager`)
  y estado activo. Las sesiones JWT derivan el actor/rol de la cuenta autenticada.
- `MenuCategory` relaciona productos con categorías ordenables; los nombres se
  administran en la app y no se siembran con datos ficticios.
- `BusinessSettings` guarda datos reales del restaurante. Sus redes, horario,
  ubicación, historia y contacto quedan vacíos hasta que se proporcionen.
- `DiningZone` contiene cero o más `DiningTable`; la zona de una mesa es
  opcional. Tanto zona como mesa conservan `deletedAt` para borrado lógico.
- `Staff` (mesero) tiene cero o más `Order`; cada pedido requiere un mesero y
  puede referirse a una mesa. `tableId` es nullable.
- `Order` contiene cero o más `OrderItem` y cero o más `OrderEvent`.
- Cada `OrderItem` requiere su propio `status` y `version`. Tiene snapshot de
  nombre e importe público, puede referirse opcionalmente a
  `WeeklyMenuItem`, y puede tener cero o más eventos. El vínculo opcional deja
  conservar el snapshot si el producto se elimina físicamente.
- Un evento requiere pedido, puede señalar una línea y puede registrar actor
  opcional. Su `metadata` JSON es para información de auditoría.

Al ser una sola sede, no hay entidades `Restaurant`/`Location`, campos
`locationId` ni claves únicas compuestas por sede. `orderNo` e
`idempotencyKey` (cuando no es null) son únicos globalmente en esta instalación.
La asignación de números de pedido sigue pendiente; Prisma no define aquí una
secuencia de negocio.

Restricciones objetivo:

- UUID para entidades; `OrderEvent.id` es un entero grande autogenerado.
- `cost`, `price` y `unitPriceSnapshot`: `Decimal(12,2)`; importes no negativos.
- `quantity`: `Decimal(9,3)` mayor que cero; `capacity`, cuando existe, mayor
  que cero; `roundNo` y `version` mayores que cero.
- `Order.status`: `draft`, `submitted`, `in_progress`, `ready`, `served`,
  `closed`, `cancelled`.
- `OrderItem.status`: `pending`, `accepted`, `preparing`, `ready`, `served`,
  `cancelled`.
- `Staff.role`: `waiter`, `cook`, `manager`.
- Las reglas de transición y versión de líneas viven en el backend. Los `CHECK`
  y el índice parcial de colas no se declaran en este Prisma; deben incorporarse
  mediante SQL cuando se diseñe la migración.
- Índices ordinarios: estado/fecha de pedido, mesero, pedido en líneas,
  estación/estado/fecha de líneas y pedido/fecha descendente de eventos.

`database/schema.sql` se conserva sin cambios como referencia conceptual para
una futura arquitectura multi-sede. No es el modelo canónico del MVP: contiene
`restaurants`, `locations`, `location_staff`, `locationId`, menú
`menu_items`/`current_price` y unicidades e índices por sede. Su diseño de
`orders`, líneas con snapshots/estado/versionado y `order_events` inspira la
extensión MVP, pero requiere adaptación; en particular, el snapshot de línea
del MVP es `unitPriceSnapshot` tomado de `WeeklyMenuItem.price`, no del
`unit_price_snapshot` del SQL de referencia.

## Dominios

### Auth

Valida username/password, emite JWT y aplica roles (`waiter`, `cook`,
`manager`). El cliente no elige el actor del pedido ni el actor de auditoría;
el backend deriva ambos del token. No hay cuentas iniciales ni contraseñas de
demo: la cuenta de administración se aprovisiona mediante configuración local.

### Menu

Administra productos, categorías, precio público e imagen opcional. Los
endpoints públicos exponen solo productos disponibles y no eliminados.

### Orders

Propietario del ciclo de vida de pedidos y líneas. Controla claves de idempotencia, versiones esperadas y eventos de auditoría.

### Kitchen

Expone colas por estación y consume las transiciones autorizadas de preparación.

### Tables

Vincula pedidos con mesas y zonas dentro de una sede. Las mesas activas se
consultan desde el API; no se inventan mesas por defecto.

### Business settings

Expone configuración pública del restaurante y permite actualizarla solo a
administración. Mientras no existan datos reales, los campos permanecen vacíos.

## Estados

Pedido: `draft -> submitted -> in_progress -> ready -> served -> closed`, con `cancelled` como estado terminal permitido por reglas.

Línea: `pending -> accepted -> preparing -> ready -> served`, con `cancelled`
desde estados no terminales. La transición valida la versión esperada de esa
línea y registra un evento; no cambia el estado de otras líneas.

El estado y la versión de cada línea son independientes. El estado del pedido
conserva su propio ciclo de vida y no se deriva de las líneas.

## Comunicación

El móvil usa REST como fuente de verdad. La integración Socket.IO para invalidar
consultas y mostrar cambios inmediatos sigue pendiente; al implementarla, el
móvil revalidará las consultas contra REST al reconectar.

Los eventos incluyen `eventId`, `aggregateId`, `version` y `occurredAt` para permitir deduplicación y recuperación.
