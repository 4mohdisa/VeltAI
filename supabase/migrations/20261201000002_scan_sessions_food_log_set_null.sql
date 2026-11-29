-- A food log made by a photo scan could not be deleted: its scan session still
-- referenced it. The session stays (scan accuracy and learning read it) and only
-- loses the link. deploy/migrate.sh runs each file in one transaction.

alter table scan_sessions drop constraint scan_sessions_food_log_id_fkey;
alter table scan_sessions add constraint scan_sessions_food_log_id_fkey
  foreign key (food_log_id) references food_logs(id) on delete set null;
