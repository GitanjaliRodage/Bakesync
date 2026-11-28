DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'media_assets' AND column_name = 'created_by'
    ) AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'media_assets' AND column_name = 'created_by_id'
    ) THEN
        ALTER TABLE media_assets RENAME COLUMN created_by TO created_by_id;
    END IF;
END $$;
