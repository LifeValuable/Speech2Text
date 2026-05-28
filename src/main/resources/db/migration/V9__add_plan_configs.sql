CREATE TABLE plan_configs (
    plan_name            VARCHAR(50)     PRIMARY KEY,
    display_name         VARCHAR(100)    NOT NULL,
    price_usd            NUMERIC(10,2)   NOT NULL DEFAULT 0,
    monthly_minutes      INT             NOT NULL DEFAULT 30,
    max_file_size_mb     INT             NOT NULL DEFAULT 100,
    prodamus_payment_link VARCHAR(2000),
    sort_order           INT             NOT NULL DEFAULT 0
);

INSERT INTO plan_configs (plan_name, display_name, price_usd, monthly_minutes, max_file_size_mb, sort_order) VALUES
('FREE',      'Free',      0,  30,   100, 0),
('BASIC',     'Basic',     4,  300,  200, 1),
('REPORTER',  'Reporter',  12, 1000, 500, 2),
('EDITORIAL', 'Editorial', 29, 2900, 500, 3),
('BUREAU',    'Bureau',    49, 5400, 500, 4);
