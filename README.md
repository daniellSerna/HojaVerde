# HojaVerde

HojaVerde es una aplicación móvil para gestionar pedidos entre meseros y cocineros.

## Arquitectura inicial

- `apps/mobile`: React Native con Expo, Expo Router, TypeScript, TanStack Query y Socket.IO.
- `apps/api`: NestJS modular con REST; PostgreSQL/Prisma para datos persistentes y modo mock explícito para pruebas.
- `packages/contracts`: contratos Zod/TypeScript compartidos por móvil y API.
- `apps/api/prisma/schema.prisma`: modelo PostgreSQL del MVP con productos, categorías, personal, mesas, pedidos y estados independientes por línea.
- `database/schema.sql`: referencia conceptual anterior para una arquitectura multi-sede, no canónica para el MVP de una sede.
- `docs/ARCHITECTURE.md`: decisiones y módulos del MVP.

## Desarrollo

En la primera ejecución, copia las plantillas locales:

```powershell
Copy-Item apps\api\.env.example apps\api\.env
Copy-Item apps\mobile\.env.example apps\mobile\.env
npm install
```

Configura `DATABASE_URL`, `JWT_SECRET` y las credenciales locales de la cuenta
inicial de administración solo cuando se vaya a aprovisionar en
`apps\api\.env`. No inventes valores para la base existente, no compartas
secretos en el chat y no subas `.env`. `JWT_SECRET` debe tener al menos 32
caracteres. PostgreSQL es el modo persistente; los adaptadores en memoria se
seleccionan explícitamente con `DATA_MODE=mock` para pruebas y empiezan vacíos.

Antes de conectar la API, confirma que `DATABASE_URL` apunta a la base correcta
y revisa el estado de las migraciones:

```powershell
npm.cmd exec --workspace apps/api -- prisma migrate status --schema prisma\schema.prisma
```

No ejecutes `migrate deploy` hasta revisar el estado y confirmar que las
migraciones aditivas son apropiadas para esa base. Para crear el primer manager,
configura localmente `BOOTSTRAP_MANAGER_USERNAME`,
`BOOTSTRAP_MANAGER_DISPLAY_NAME`, `BOOTSTRAP_MANAGER_PASSWORD` y
`BOOTSTRAP_MANAGER_CONFIRM=YES`; luego ejecuta una sola vez:

```powershell
npm.cmd run bootstrap:manager --workspace apps/api
```

Este comando es optativo, no se ejecuta al iniciar la API y falla si ya existe
cualquier cuenta de personal. Retira después las credenciales de bootstrap del
archivo `.env`.

Inicia Expo Go desde la raíz del monorepo:

```powershell
npm.cmd run mobile:start
```

El script comprueba PostgreSQL, inicia la API si no está activa y espera a que
la consulta del menú responda antes de iniciar Metro. Configura la dirección
LAN de la API para Expo Go en un teléfono físico e imprime la URL/QR de Expo.
Si se necesita iniciar la API por separado, puede ejecutarse:

```powershell
npm.cmd run api:start
```

El script selecciona la IPv4 privada de la red activa, evitando que Expo
publique `localhost` o una dirección de una VPN. `npm.cmd run mobile:android`
intenta además abrir un emulador Android.

No ejecutes `npx.cmd expo start` sin opciones desde la raíz del monorepo: Expo
tomaría el proyecto equivocado y el bundle fallaría al resolver `App`. Si
prefieres invocar Expo directamente, indica el proyecto móvil:

```powershell
npx.cmd expo start --project-dir apps\mobile --host lan
```

El teléfono y el ordenador deben estar conectados a la misma red local. Abre
el QR que imprime Metro o la URL `exp://<IP-LAN-del-ordenador>:8081` que muestra
el script; no uses
`localhost` ni `127.0.0.1` desde el teléfono. Mantén la terminal de Metro
abierta mientras usas Expo Go.

## APK de Android con EAS

El perfil APK independiente está configurado en `apps/mobile/eas.json`. Antes
de compilar por primera vez, inicia sesión y vincula el proyecto móvil a una
cuenta de Expo:

```powershell
cd apps\mobile
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest init
```

Configura `EXPO_PUBLIC_API_URL` en el entorno `production` de EAS con la URL
HTTPS pública de la API desplegada. No uses la dirección `10.0.2.2` del
emulador en una versión distribuible ni subas archivos `.env`. Después genera
el APK firmado:

```powershell
npx.cmd eas-cli@latest build --profile production-apk --platform android
```

EAS administra las credenciales de firma; descarga el APK desde el enlace del
artefacto de compilación. Para futuras versiones, incrementa `version` y
`android.versionCode` en `apps\mobile\app.json` y repite el comando.

Para generar un APK de preview que use la API NestJS en la red local, conecta
el equipo y el teléfono a la misma red Wi-Fi y ejecuta desde la raíz:

```powershell
npm.cmd run mobile:start -- -BuildApk
```

El script detecta la IPv4 privada activa, comprueba
`http://<IPv4>:3000/menu/public`, actualiza `EXPO_PUBLIC_API_URL` únicamente en
el entorno EAS `preview` y compila el perfil APK `preview-lan`. No modifica el
entorno EAS `production`, que sigue reservado para la URL HTTPS pública. Para
que el teléfono llegue a la API, permite conexiones entrantes al puerto TCP
3000 en la red privada de Windows y mantén NestJS y PostgreSQL activos.

El perfil LAN usa HTTP sin cifrar y habilita tráfico cleartext solo para ese
perfil de preview. Úsalo únicamente en una red local de confianza; no reutilices
esta APK en redes públicas. La compilación firmada se instala directamente en
Android habilitando temporalmente «Instalar aplicaciones desconocidas» para el
navegador o gestor de archivos usado para descargar el APK.

## Contratos y datos

Los tipos, estados y validaciones compartidos están en `packages/contracts`.
Frontend consume REST y no implementa transiciones de pedido; backend es el único
responsable de validar y cambiar estados.

Ejecuta las pruebas de API sin conectar una base de datos:

```powershell
npm run api:test
npm run api:test:e2e
```

Para el emulador Android, `apps/mobile/.env.example` usa
`http://10.0.2.2:3000`. Al ejecutar `npm.cmd run mobile:start`, el script
reemplaza esa dirección con la IP LAN del ordenador para que Expo Go en un
teléfono físico pueda acceder a la API; mantén ambos dispositivos en la misma
red Wi-Fi.

El personal inicia sesión con usuario y contraseña; el API valida las
credenciales y asigna los permisos desde el rol guardado, no desde el cliente.
No se incluyen cuentas ni contraseñas de demostración.

- `POST /menu/admin`: crear (las entradas comienzan como borradores no disponibles).
- `GET /menu/admin` y `GET /menu/admin/:id`: listar y consultar para administración.
- `PATCH /menu/admin/:id`: actualizar.
- `DELETE /menu/admin/:id`: desactivar y marcar como eliminada (soft delete).
- `GET /menu/public?date=YYYY-MM-DD`: listar solo entradas disponibles y no eliminadas; la carta muestra `price`.

El producto conserva `name`, `cost` (interno), `price` (público),
`description`, `categoryId`, `imageUrl`, `available` y `date`. Categorías e
imágenes son opcionales hasta que se proporcionen datos reales; no se generan
productos ni contenido comercial ficticio.

El flujo de cliente es `menú -> carrito -> pedido`: el carrito permite seleccionar
una mesa entre 1 y 12 y envía `POST /orders/public` sin iniciar sesión. La API
vuelve a validar disponibilidad y precios desde el menú antes de guardar cada
orden; los pedidos públicos quedan sin mesero asignado y son visibles para
administración. `GET /tables/public` proporciona las mesas activas. La migración
`20261205223800_enable_public_table_orders` agrega las mesas Mesa 1 a Mesa 12 si
faltan y permite pedidos sin `waiter_id`.
La creación de pedidos usa el mismo conjunto de platos disponibles que consulta
el menú público; la fecha del plato no lo excluye por sí sola.

Los pedidos guardan un estado/versionado independiente por cada línea.
`unitPriceSnapshot` conserva el `price` al crear el pedido. La máquina de
estados y los permisos viven solo en la API; el cliente envía `expectedVersion`
y el actor se deriva de la sesión autenticada.
El panel administrativo agrupa las líneas pendientes por mesa y pedido; refresca
los pedidos cada 15 segundos. El historial de ventas del día es plegable y
separa cada pedido por mesa, número y hora, aunque varios pedidos correspondan a
la misma mesa; muestra también las peticiones especiales de cada plato.
Administración puede ajustar el total de cada pedido activo por separado; el
ajuste no afecta otros clientes en la misma mesa, no puede aumentar el subtotal
y queda registrado como evento. `PATCH /orders/:orderId/total` requiere rol
administrador, `expectedVersion` y un total en formato decimal. La migración
`20261207190000_add_order_total_adjustment` conserva el subtotal original y el
total ajustado incluso cuando se limpian líneas vendidas antiguas. Aplica el
ajuste en PostgreSQL ejecutando `npx prisma migrate deploy` desde `apps/api`.
Cada plato del carrito admite una petición especial de hasta 500 caracteres,
que se guarda en la línea del pedido y aparece en los paneles administrativo y
de cocina. `GET /orders/public/pending` devuelve solo las líneas aún pendientes
de las mesas públicas; el carrito consulta esta lista cada cinco segundos,
resalta en amarillo las mesas ocupadas y muestra sus platos pendientes al
seleccionarlas. Las líneas dejan de mostrarse cuando administración o cocina
cambian su estado.
La pantalla de inicio usa el logo de HojaVerde sobre fondo oscuro y lo anima
mientras termina la carga inicial.
La API elimina de PostgreSQL las líneas vendidas que superen cinco días de
antigüedad: hace una limpieza al iniciar y la repite diariamente. Las líneas
pendientes y los eventos de auditoría se conservan.

## PostgreSQL

PostgreSQL 19 está instalado y el servidor local acepta conexiones. La
aplicación aún no debe aplicar migraciones automáticamente: verifica primero
que `DATABASE_URL` apunta a la base correcta y revisa `prisma migrate status`.
Las migraciones deben ser aditivas y no destructivas.

## Sitio público móvil

La app móvil obtiene la carta, categorías y configuración pública desde el API.
Historia, horarios, ubicación, WhatsApp y redes sociales permanecen vacíos
hasta que se proporcionen datos reales.

La carta consulta `GET {EXPO_PUBLIC_API_URL}/menu/public` y muestra `price`.
La lista empieza vacía hasta que un administrador agregue productos reales y
estén disponibles en el menú.
