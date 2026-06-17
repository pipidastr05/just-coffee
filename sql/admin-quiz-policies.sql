-- Права для редактора викторины в админке
-- Выполните в Supabase → SQL Editor

ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon update quiz" ON quiz_questions;
DROP POLICY IF EXISTS "anon insert quiz" ON quiz_questions;

CREATE POLICY "anon update quiz" ON quiz_questions
  FOR UPDATE TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "anon insert quiz" ON quiz_questions
  FOR INSERT TO anon
  WITH CHECK (true);
