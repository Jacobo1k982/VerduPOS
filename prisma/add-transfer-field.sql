-- Migración: agregar totalTransfer a cash_registers
-- Ejecutar una sola vez en la base de datos existente:
--   npx prisma db execute --file ./prisma/add-transfer-field.sql

ALTER TABLE cash_registers ADD COLUMN total_transfer REAL NOT NULL DEFAULT 0;
