-- Rename price_usd → price (prices are now in RUB) and set correct values
ALTER TABLE plan_configs RENAME COLUMN price_usd TO price;

UPDATE plan_configs SET display_name = 'Бесплатно', price =    0, monthly_minutes =   30, max_file_size_mb = 100, sort_order = 0 WHERE plan_name = 'FREE';
UPDATE plan_configs SET display_name = 'Базовый',   price =  390, monthly_minutes =  300, max_file_size_mb = 200, sort_order = 1 WHERE plan_name = 'BASIC';
UPDATE plan_configs SET display_name = 'Репортёр',  price = 1190, monthly_minutes = 1000, max_file_size_mb = 500, sort_order = 2 WHERE plan_name = 'REPORTER';
UPDATE plan_configs SET display_name = 'Редакция',  price = 2890, monthly_minutes = 2900, max_file_size_mb = 500, sort_order = 3 WHERE plan_name = 'EDITORIAL';
UPDATE plan_configs SET display_name = 'Бюро',      price = 4890, monthly_minutes = 5400, max_file_size_mb = 500, sort_order = 4 WHERE plan_name = 'BUREAU';
