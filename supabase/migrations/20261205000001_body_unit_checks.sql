-- The body units pick the cm and kg conversion, so only known values may be
-- stored. POST /api/onboarding and PUT /api/goals already refuse any other value;
-- these checks hold the same line in the database. The columns stay nullable:
-- an omitted unit means cm and kg. A row with any other value fails this file,
-- and deploy/migrate.sh rolls it back whole.

alter table onboarding drop constraint if exists onboarding_height_unit_check;
alter table onboarding add constraint onboarding_height_unit_check
  check (height_unit is null or height_unit in ('cm', 'in'));

alter table onboarding drop constraint if exists onboarding_weight_unit_check;
alter table onboarding add constraint onboarding_weight_unit_check
  check (weight_unit is null or weight_unit in ('kg', 'lb'));

alter table goals drop constraint if exists goals_weight_unit_check;
alter table goals add constraint goals_weight_unit_check
  check (weight_unit is null or weight_unit in ('kg', 'lb'));
