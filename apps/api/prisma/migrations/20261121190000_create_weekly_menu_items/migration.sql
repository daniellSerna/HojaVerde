CREATE TABLE "weekly_menu_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(120) NOT NULL,
    "cost" DECIMAL(12,2),
    "price" DECIMAL(12,2) NOT NULL,
    "description" TEXT NOT NULL,
    "available" BOOLEAN NOT NULL DEFAULT false,
    "date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "weekly_menu_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "weekly_menu_items_date_available_idx"
    ON "weekly_menu_items"("date", "available");
