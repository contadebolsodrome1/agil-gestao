-- Remove mockup data in correct order (FK dependencies)

-- 1. Remove plan-module associations first
DELETE FROM plan_modules;

-- 2. Remove plans
DELETE FROM plans;

-- 3. Remove modules
DELETE FROM modules;