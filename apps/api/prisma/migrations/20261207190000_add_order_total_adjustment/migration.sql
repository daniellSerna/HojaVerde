ALTER TABLE "orders"
    ADD COLUMN "subtotal" DECIMAL(14, 2) NOT NULL DEFAULT 0,
    ADD COLUMN "total_override" DECIMAL(14, 2);

UPDATE "orders" AS orders
SET "subtotal" = COALESCE(
    (
        SELECT SUM(ROUND(items."unit_price_snapshot" * items."quantity", 2))
        FROM "order_items" AS items
        WHERE items."order_id" = orders."id"
    ),
    0
);
