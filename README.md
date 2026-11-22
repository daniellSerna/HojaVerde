# HojaVerde

HojaVerde es una aplicación móvil para gestionar pedidos entre meseros y cocineros.

## Arquitectura inicial

- `apps/mobile`: React Native con Expo, Expo Router, TypeScript, TanStack Query y Socket.IO.
- `apps/api`: NestJS modular con REST, Socket.IO y PostgreSQL.
- `database/schema.sql`: modelo inicial recomendado para PostgreSQL.
- `docs/ARCHITECTURE.md`: decisiones y módulos del MVP.

## Desarrollo

```powershell
npm install
npm run mobile:start
npm run api:start
```

Los roles iniciales son mesero, cocinero y encargado. La primera versión tiene una sola sede, sin inventario.

## Menú semanal (API)

La API del menú usa PostgreSQL mediante Prisma. Desde `apps/api`, configura
`DATABASE_URL`, ejecuta `npx prisma migrate deploy` y luego `npx prisma generate`.
La migración inicial está en `apps/api/prisma/migrations`; no incluye platos ni
otros datos de negocio.

Las rutas administrativas requieren el encabezado `x-admin-token`, comparado
con `ADMIN_API_TOKEN`. Sin ese secreto configurado, las rutas administrativas
fallan cerradas (503). Configura un secreto fuerte antes de habilitarlas.

- `POST /menu/admin`: crear (las entradas comienzan como borradores no disponibles).
- `GET /menu/admin` y `GET /menu/admin/:id`: listar y consultar para administración.
- `PATCH /menu/admin/:id`: actualizar.
- `DELETE /menu/admin/:id`: desactivar y marcar como eliminada (soft delete).
- `GET /menu/public?date=YYYY-MM-DD`: listar solo entradas disponibles y no eliminadas.

La entrada contiene `name`, `cost` (opcional), `price`, `description`,
`available` y `date`. Cada registro conserva `createdAt`, `updatedAt` y
`deletedAt`; el estado por defecto oculta borradores del menú público.

## Sitio público móvil

La app móvil abre la carta pública y la pantalla «Conócenos». Configura el contenido sin
añadir nombres, platos ni datos de contacto de ejemplo en `apps/mobile/.env`:

```dotenv
EXPO_PUBLIC_API_URL=
EXPO_PUBLIC_COMPANY_NAME=
EXPO_PUBLIC_WELCOME_MESSAGE=
EXPO_PUBLIC_INSTAGRAM_URL=
EXPO_PUBLIC_FACEBOOK_URL=
EXPO_PUBLIC_TIKTOK_URL=
EXPO_PUBLIC_LOCATION=
EXPO_PUBLIC_LOCATION_URL=
```

La carta consulta `GET {EXPO_PUBLIC_API_URL}/menu/public`. La API debe devolver
una lista (o `{ "items": [...] }`) con `id`, `name`, `cost`, `price` o `current_price`,
`description` y `available: true` (también se acepta `active: true`). La app descarta
cualquier plato que no esté marcado disponible o que no incluya nombre, costo y
descripción. Sin API configurada se muestra el estado de error y no se usan datos locales
de muestra.
