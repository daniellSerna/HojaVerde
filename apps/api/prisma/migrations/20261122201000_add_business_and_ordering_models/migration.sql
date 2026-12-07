CREATE TYPE "staff_role" AS ENUM ('waiter', 'cook', 'manager');
CREATE TYPE "order_status" AS ENUM (
    'draft',
    'submitted',
    'in_progress',
    'ready',
    'served',
    'closed',
    'cancelled'
);
CREATE TYPE "order_item_status" AS ENUM (
    'pending',
    'accepted',
    'preparing',
    'ready',
    'served',
    'cancelled'
);

CREATE TABLE "menu_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(120) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "menu_categories_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "menu_categories_name_key" UNIQUE ("name")
);

ALTER TABLE "weekly_menu_items"
    ADD COLUMN "category_id" UUID,
    ADD COLUMN "image_url" TEXT;

ALTER TABLE "weekly_menu_items"
    ADD CONSTRAINT "weekly_menu_items_category_id_fkey"
    FOREIGN KEY ("category_id") REFERENCES "menu_categories"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "weekly_menu_items_category_id_idx"
    ON "weekly_menu_items"("category_id");
CREATE INDEX "menu_categories_active_sort_order_idx"
    ON "menu_categories"("active", "sort_order");

-- NOT VALID keeps this additive migration safe for any pre-existing menu rows.
ALTER TABLE "weekly_menu_items"
    ADD CONSTRAINT "weekly_menu_items_cost_nonnegative_check"
        CHECK ("cost" IS NULL OR "cost" >= 0) NOT VALID,
    ADD CONSTRAINT "weekly_menu_items_price_nonnegative_check"
        CHECK ("price" >= 0) NOT VALID;

CREATE TABLE "business_settings" (
    "id" SMALLINT NOT NULL DEFAULT 1,
    "name" VARCHAR(200),
    "welcome_message" TEXT,
    "history" TEXT,
    "philosophy" TEXT,
    "address" TEXT,
    "location_url" TEXT,
    "opening_hours" JSONB,
    "phone" TEXT,
    "email" TEXT,
    "instagram_url" TEXT,
    "facebook_url" TEXT,
    "tiktok_url" TEXT,
    "whatsapp_phone" TEXT,
    "whatsapp_url" TEXT,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "business_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "business_settings_single_row_check" CHECK ("id" = 1)
);

CREATE TABLE "staff" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "username" VARCHAR(80) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "role" "staff_role" NOT NULL,

    CONSTRAINT "staff_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "staff_username_key" UNIQUE ("username")
);

CREATE INDEX "staff_role_active_idx" ON "staff"("role", "active");

CREATE TABLE "dining_zones" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(120) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "dining_zones_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "dining_zones_name_key" UNIQUE ("name")
);

CREATE TABLE "dining_tables" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "zone_id" UUID,
    "code" VARCHAR(80) NOT NULL,
    "capacity" SMALLINT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "dining_tables_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "dining_tables_code_key" UNIQUE ("code"),
    CONSTRAINT "dining_tables_capacity_positive_check"
        CHECK ("capacity" IS NULL OR "capacity" > 0),
    CONSTRAINT "dining_tables_zone_id_fkey"
        FOREIGN KEY ("zone_id") REFERENCES "dining_zones"("id")
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "dining_tables_zone_id_idx" ON "dining_tables"("zone_id");

CREATE TABLE "orders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_no" BIGSERIAL NOT NULL,
    "table_id" UUID,
    "waiter_id" UUID NOT NULL,
    "status" "order_status" NOT NULL DEFAULT 'draft',
    "version" INTEGER NOT NULL DEFAULT 1,
    "idempotency_key" VARCHAR(120),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "submitted_at" TIMESTAMPTZ(6),
    "closed_at" TIMESTAMPTZ(6),

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "orders_order_no_key" UNIQUE ("order_no"),
    CONSTRAINT "orders_idempotency_key_key" UNIQUE ("idempotency_key"),
    CONSTRAINT "orders_order_no_positive_check" CHECK ("order_no" > 0),
    CONSTRAINT "orders_version_positive_check" CHECK ("version" > 0),
    CONSTRAINT "orders_table_id_fkey"
        FOREIGN KEY ("table_id") REFERENCES "dining_tables"("id")
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "orders_waiter_id_fkey"
        FOREIGN KEY ("waiter_id") REFERENCES "staff"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "orders_status_created_at_idx"
    ON "orders"("status", "created_at" DESC);
CREATE INDEX "orders_waiter_id_idx" ON "orders"("waiter_id");
CREATE INDEX "orders_table_id_status_idx" ON "orders"("table_id", "status");

CREATE TABLE "order_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "menu_item_id" UUID,
    "item_name_snapshot" VARCHAR(120) NOT NULL,
    "unit_price_snapshot" DECIMAL(12,2) NOT NULL,
    "quantity" DECIMAL(9,3) NOT NULL,
    "round_no" INTEGER NOT NULL DEFAULT 1,
    "prep_station" VARCHAR(80),
    "status" "order_item_status" NOT NULL DEFAULT 'pending',
    "special_instructions" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "order_items_unit_price_nonnegative_check"
        CHECK ("unit_price_snapshot" >= 0),
    CONSTRAINT "order_items_quantity_positive_check" CHECK ("quantity" > 0),
    CONSTRAINT "order_items_round_no_positive_check" CHECK ("round_no" > 0),
    CONSTRAINT "order_items_version_positive_check" CHECK ("version" > 0),
    CONSTRAINT "order_items_order_id_fkey"
        FOREIGN KEY ("order_id") REFERENCES "orders"("id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "order_items_menu_item_id_fkey"
        FOREIGN KEY ("menu_item_id") REFERENCES "weekly_menu_items"("id")
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");
CREATE INDEX "order_items_prep_station_status_created_at_idx"
    ON "order_items"("prep_station", "status", "created_at");
CREATE INDEX "order_items_menu_item_id_idx" ON "order_items"("menu_item_id");

CREATE TABLE "order_events" (
    "id" BIGSERIAL NOT NULL,
    "order_id" UUID NOT NULL,
    "order_item_id" UUID,
    "actor_id" UUID,
    "event_type" VARCHAR(80) NOT NULL,
    "from_status" VARCHAR(40),
    "to_status" VARCHAR(40),
    "reason" TEXT,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "order_events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "order_events_order_id_fkey"
        FOREIGN KEY ("order_id") REFERENCES "orders"("id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "order_events_order_item_id_fkey"
        FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id")
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "order_events_actor_id_fkey"
        FOREIGN KEY ("actor_id") REFERENCES "staff"("id")
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "order_events_order_id_occurred_at_idx"
    ON "order_events"("order_id", "occurred_at" DESC);
CREATE INDEX "order_events_order_item_id_occurred_at_idx"
    ON "order_events"("order_item_id", "occurred_at" DESC);
