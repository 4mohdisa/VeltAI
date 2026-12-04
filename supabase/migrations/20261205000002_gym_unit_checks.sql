-- The gym weight units pick the lb conversion, so only known values may be stored.
-- The exercise and template-exercise routes already refuse any other value; these
-- checks hold the same line in the database. The columns stay nullable: an omitted
-- unit means kg. A row with any other value fails this file, and deploy/migrate.sh
-- rolls it back whole.

alter table gym_exercises drop constraint if exists gym_exercises_weight_unit_check;
alter table gym_exercises add constraint gym_exercises_weight_unit_check
  check (weight_unit is null or weight_unit in ('kg', 'lb'));

alter table template_exercises drop constraint if exists template_exercises_planned_weight_unit_check;
alter table template_exercises add constraint template_exercises_planned_weight_unit_check
  check (planned_weight_unit is null or planned_weight_unit in ('kg', 'lb'));
