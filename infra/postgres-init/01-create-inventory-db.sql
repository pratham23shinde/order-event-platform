-- Runs once when the Postgres volume is first created.
-- order_db is created by POSTGRES_DB; inventory-service needs its own database.
CREATE DATABASE inventory_db;
