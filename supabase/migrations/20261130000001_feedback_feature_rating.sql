-- Feature ratings (PHASE4_ROWS.md row 14a) in the feedback table. A 'message'
-- row is a Help and feedback message, as before. A 'feature_rating' row carries
-- a feature key, up or down, and an optional note in message. Old servers
-- insert neither new column, so kind defaults to 'message'.

alter table feedback
  add column if not exists kind    text not null default 'message',
  add column if not exists feature text,
  add column if not exists rating  text;

alter table feedback alter column category drop not null;
alter table feedback alter column message drop not null;

alter table feedback drop constraint if exists feedback_kind_check;
alter table feedback add constraint feedback_kind_check check (
  (kind = 'message'
    and category is not null and message is not null
    and feature is null and rating is null)
  or (kind = 'feature_rating'
    and category is null
    and feature is not null and char_length(feature) between 1 and 64
    and rating is not null and rating in ('up', 'down'))
);
