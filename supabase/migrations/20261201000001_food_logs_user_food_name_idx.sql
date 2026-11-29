-- Every food log create looks up the user's usual meal for that food
-- (UpsertPortionPref, user_id and food_name). Without this index it reads the
-- user's whole food history each time (PERF_BASELINE.md, Phase 4 row 19).

create index if not exists food_logs_user_food_name_idx on food_logs (user_id, food_name);
