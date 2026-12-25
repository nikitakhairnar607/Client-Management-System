-- Run this ONLY if you already have a client_management_system database from
-- before this update and don't want to lose your data by re-running db:setup.
-- In phpMyAdmin: select client_management_system -> Import -> choose this file.
-- From terminal: mysql -u root client_management_system < database/migration_v3.sql

USE client_management_system;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS two_factor_enabled TINYINT(1) DEFAULT 0 AFTER status;

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS date_of_birth DATE NULL AFTER priority,
  ADD COLUMN IF NOT EXISTS anniversary_date DATE NULL AFTER date_of_birth;
