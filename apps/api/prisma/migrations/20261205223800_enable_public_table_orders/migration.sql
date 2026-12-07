ALTER TABLE "orders"
    ALTER COLUMN "waiter_id" DROP NOT NULL;

INSERT INTO "dining_tables" ("code", "capacity")
SELECT 'Mesa ' || mesa.number, 4
FROM generate_series(1, 12) AS mesa(number)
ON CONFLICT ("code") DO NOTHING;
