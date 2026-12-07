# HojaVerde API contracts

`packages/contracts` defines the request/response schemas. The API validates
incoming requests and parses outgoing responses with those schemas. IDs are
UUID strings, money uses two-decimal strings, dates use `YYYY-MM-DD`, and
timestamps are ISO UTC.

## Public

| Method | Route                                            | Response                                                                                                    |
| ------ | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `GET`  | `/menu/categories`                               | Active `MenuCategory[]`, ordered by `sortOrder` and name                                                    |
| `GET`  | `/menu/public?date=YYYY-MM-DD&categoryId=<uuid>` | Available, non-deleted `PublicMenuItem[]`; includes `price`, category and nullable `imageUrl`, never `cost` |
| `GET`  | `/menu/public/:id`                               | One available, non-deleted `PublicMenuItem`                                                                 |
| `GET`  | `/business/public`                               | Public business settings; unset real-world values are `null`                                                |
| `POST` | `/auth/login`                                    | `AuthSession` from username/password                                                                        |

`cost` is separate from the public `price`. The API never substitutes one for
the other. No menu entries, categories, photos, business links or hours are
seeded with fictitious content.

## Authenticated

Send `Authorization: Bearer <accessToken>`. Login returns a role-bearing user
profile. The actor ID and role always come from the verified token, never from
client-supplied `actorId` or `waiterId`.

| Role      | Capabilities                                                                 |
| --------- | ---------------------------------------------------------------------------- |
| `waiter`  | List active tables, create orders, and read their own orders                 |
| `cook`    | Read the kitchen queue and transition individual order items                 |
| `manager` | Administer menu/categories/business settings/staff/tables and inspect orders |

| Method              | Route                                   | Access              | Request/response                                              |
| ------------------- | --------------------------------------- | ------------------- | ------------------------------------------------------------- |
| `GET`               | `/auth/me`                              | Any signed-in staff | Authenticated staff profile                                   |
| `GET`               | `/tables`                               | Waiter, manager     | Active `DiningTable[]`                                        |
| `GET`               | `/tables/admin/zones`                   | Manager             | All dining zones                                              |
| `POST/PATCH/DELETE` | `/tables/admin/zones[/:id]`             | Manager             | Dining zone administration                                    |
| `GET`               | `/tables/admin`                         | Manager             | All dining tables, including inactive records                 |
| `POST/PATCH/DELETE` | `/tables/admin[/:id]`                   | Manager             | Dining table administration                                   |
| `POST`              | `/orders`                               | Waiter              | `CreateOrderInput` -> `Order`; waiter is taken from the token |
| `GET`               | `/orders?status=...`                    | Waiter, manager     | Orders visible to the caller's role                           |
| `GET`               | `/orders/:id`                           | Waiter, manager     | One authorized `Order`                                        |
| `PATCH`             | `/orders/:orderId/items/:itemId/status` | Cook, manager       | `{ status, expectedVersion, reason? }` -> updated `OrderItem` |
| `GET`               | `/kitchen/queue`                        | Cook, manager       | Orders containing active preparation lines                    |
| `GET`               | `/menu/admin` and `/menu/admin/:id`     | Manager             | Admin `MenuItem` including internal `cost`                    |
| `POST/PATCH/DELETE` | `/menu/admin[/:id]`                     | Manager             | Menu item CRUD/soft delete                                    |
| `GET`               | `/menu/admin/categories`                | Manager             | All menu categories                                           |
| `POST/PATCH/DELETE` | `/menu/admin/categories[/:id]`          | Manager             | Category CRUD/soft delete                                     |
| `PATCH`             | `/business/admin`                       | Manager             | Update supplied business setting fields                       |
| `GET/POST/PATCH`    | `/staff[/:id]`                          | Manager             | List/create/update staff accounts and roles                   |

## Orders and concurrency

An order has its own lifecycle, independent from its lines. Each `OrderItem`
keeps its own status, version, name snapshot and `unitPriceSnapshot` copied from
the menu item's current `price`. A transition compares `expectedVersion`, checks
the state transition, updates only that line and writes its audit event in one
database transaction. A stale version or invalid transition returns `409`.
