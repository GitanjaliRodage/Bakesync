DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'order_status_history' AND column_name = 'changed_by'
    ) AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'order_status_history' AND column_name = 'changed_by_id'
    ) THEN
        ALTER TABLE order_status_history RENAME COLUMN changed_by TO changed_by_id;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'stock_movements' AND column_name = 'created_by'
    ) AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'stock_movements' AND column_name = 'created_by_id'
    ) THEN
        ALTER TABLE stock_movements RENAME COLUMN created_by TO created_by_id;
    END IF;
END $$;
