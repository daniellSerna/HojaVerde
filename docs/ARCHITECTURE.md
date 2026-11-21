# Arquitectura de HojaVerde

## Decisiones MVP

- Monolito modular en NestJS.
- PostgreSQL como almacén principal y SQLite solo en pruebas locales.
- Una sede por instalación en la primera versión.
- REST para comandos y consultas.
- Socket.IO para notificaciones y sincronización.
- TanStack Query como caché de datos del servidor en React Native.
- Expo Router para navegación y separación por rol.

## Dominios

### Auth

Gestiona sesiones, roles y membresías por sede.

### Menu

Administra productos disponibles y sus precios activos.

### Orders

Propietario del ciclo de vida de pedidos y líneas. Controla claves de idempotencia, versiones esperadas y eventos de auditoría.

### Kitchen

Expone colas por estación y consume las transiciones autorizadas de preparación.

### Tables

Vincula pedidos con mesas y zonas dentro de una sede.

## Estados

Pedido: `draft -> submitted -> in_progress -> ready -> served -> closed`, con `cancelled` como estado terminal permitido por reglas.

Línea: `pending -> accepted -> preparing -> ready -> served`, con `cancelled` para excepciones.

Toda transición debe validar versión esperada, rol, sede y estado actual. La mutación y su evento de auditoría deben ocurrir en una transacción.

## Comunicación

El móvil usa REST como fuente de verdad. Los eventos Socket.IO invalidan consultas y muestran cambios inmediatos. Al reconectar, el móvil vuelve a suscribirse y revalida las consultas contra REST.

Los eventos incluyen `eventId`, `aggregateId`, `version` y `occurredAt` para permitir deduplicación y recuperación.
