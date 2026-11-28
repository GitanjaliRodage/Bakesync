ALTER TABLE app_users
    ADD COLUMN address_line1 varchar(255),
    ADD COLUMN address_line2 varchar(255),
    ADD COLUMN city varchar(120),
    ADD COLUMN state varchar(120),
    ADD COLUMN postal_code varchar(20),
    ADD COLUMN country varchar(80);

ALTER TABLE business_settings
    ADD COLUMN logo_media_id bigint,
    ADD COLUMN favicon_media_id bigint,
    ADD CONSTRAINT fk_business_settings_logo_media FOREIGN KEY (logo_media_id) REFERENCES media_assets(id) ON DELETE SET NULL,
    ADD CONSTRAINT fk_business_settings_favicon_media FOREIGN KEY (favicon_media_id) REFERENCES media_assets(id) ON DELETE SET NULL;

UPDATE business_settings
SET logo_media_id = (SELECT id FROM media_assets WHERE original_filename = 'bakesync-logo.png' ORDER BY id LIMIT 1),
    favicon_media_id = (SELECT id FROM media_assets WHERE original_filename = 'favicon.ico.png' ORDER BY id LIMIT 1)
WHERE id = 1;
