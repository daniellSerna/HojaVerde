CREATE TABLE restaurants (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE locations (
  id uuid PRIMARY KEY,
  restaurant_id uuid NOT NULL REFERENCES restaurants(id),
  name text NOT NULL,
  timezone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, name)
);

CREATE TABLE staff (
  id uuid PRIMARY KEY,
  display_name text NOT NULL,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE location_staff (
  location_id uuid NOT NULL REFERENCES locations(id),
  staff_id uuid NOT NULL REFERENCES staff(id),
  role text NOT NULL CHECK (role IN ('waiter', 'cook', 'manager')),
  PRIMARY KEY (location_id, staff_id)
);

CREATE TABLE dining_zones (
  id uuid PRIMARY KEY,
  location_id uuid NOT NULL REFERENCES locations(id),
  name text NOT NULL,
  deleted_at timestamptz,
  UNIQUE (location_id, name)
);

CREATE TABLE dining_tables (
  id uuid PRIMARY KEY,
  location_id uuid NOT NULL REFERENCES locations(id),
  zone_id uuid REFERENCES dining_zones(id),
  code text NOT NULL,
  capacity smallint CHECK (capacity > 0),
  deleted_at timestamptz,
  UNIQUE (location_id, code)
);

CREATE TABLE menu_items (
  id uuid PRIMARY KEY,
  location_id uuid NOT NULL REFERENCES locations(id),
  name text NOT NULL,
  current_price numeric(12, 2) NOT NULL CHECK (current_price >= 0),
  active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz
);

CREATE TABLE orders (
  id uuid PRIMARY KEY,
  location_id uuid NOT NULL REFERENCES locations(id),
  order_no bigint NOT NULL,
  table_id uuid REFERENCES dining_tables(id),
  waiter_id uuid NOT NULL REFERENCES staff(id),
  status text NOT NULL CHECK (status IN (
    'draft', 'submitted', 'in_progress', 'ready', 'served', 'closed', 'cancelled'
  )),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  idempotency_key text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  closed_at timestamptz,
  UNIQUE (location_id, order_no),
  UNIQUE (location_id, idempotency_key)
);

CREATE TABLE order_items (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id),
  menu_item_id uuid REFERENCES menu_items(id),
  item_name_snapshot text NOT NULL,
  unit_price_snapshot numeric(12, 2) NOT NULL CHECK (unit_price_snapshot >= 0),
  quantity numeric(9, 3) NOT NULL CHECK (quantity > 0),
  round_no integer NOT NULL DEFAULT 1 CHECK (round_no > 0),
  prep_station text,
  status text NOT NULL CHECK (status IN (
    'pending', 'accepted', 'preparing', 'ready', 'served', 'cancelled'
  )),
  special_instructions text,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  location_id uuid NOT NULL REFERENCES locations(id),
  order_id uuid NOT NULL REFERENCES orders(id),
  order_item_id uuid REFERENCES order_items(id),
  actor_id uuid REFERENCES staff(id),
  event_type text NOT NULL,
  from_status text,
  to_status text,
  reason text,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX orders_location_status_created
  ON orders (location_id, status, created_at DESC);

CREATE INDEX orders_open_queue
  ON orders (location_id, created_at)
  WHERE status IN ('submitted', 'in_progress', 'ready');

CREATE INDEX order_items_kitchen_queue
  ON order_items (prep_station, status, created_at)
  WHERE status IN ('pending', 'accepted', 'preparing');

CREATE INDEX order_events_order_time
  ON order_events (order_id, occurred_at DESC);
