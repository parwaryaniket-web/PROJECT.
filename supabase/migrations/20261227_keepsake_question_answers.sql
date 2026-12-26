alter table public.keepsake_visitors
  add column if not exists question_answer text
  check (question_answer is null or question_answer in ('yes', 'no'));
