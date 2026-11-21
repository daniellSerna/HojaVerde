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
