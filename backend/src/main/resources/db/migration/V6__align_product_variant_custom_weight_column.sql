DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'product_variants' AND column_name = 'is_custom_weight'
    ) AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'product_variants' AND column_name = 'custom_weight'
    ) THEN
        ALTER TABLE product_variants RENAME COLUMN is_custom_weight TO custom_weight;
    END IF;
END $$;
