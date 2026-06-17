-- Политики доступа для MVP (выполните в Supabase → SQL Editor)
-- Нужно, если включён Row Level Security и запросы «зависают» или молча не проходят

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;

-- Удалить старые политики с теми же именами (если запускаете повторно)
DROP POLICY IF EXISTS "anon read users" ON users;
DROP POLICY IF EXISTS "anon insert users" ON users;
DROP POLICY IF EXISTS "anon update users" ON users;
DROP POLICY IF EXISTS "anon read transactions" ON transactions;
DROP POLICY IF EXISTS "anon insert transactions" ON transactions;
DROP POLICY IF EXISTS "anon read quiz" ON quiz_questions;
DROP POLICY IF EXISTS "anon update quiz" ON quiz_questions;
DROP POLICY IF EXISTS "anon insert quiz" ON quiz_questions;

-- Чтение и запись пользователей (для викторины и входа)
CREATE POLICY "anon read users" ON users
  FOR SELECT TO anon USING (true);

CREATE POLICY "anon insert users" ON users
  FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "anon update users" ON users
  FOR UPDATE TO anon USING (true) WITH CHECK (true);

-- Транзакции (приветственные бонусы)
CREATE POLICY "anon read transactions" ON transactions
  FOR SELECT TO anon USING (true);

CREATE POLICY "anon insert transactions" ON transactions
  FOR INSERT TO anon WITH CHECK (true);

-- Вопросы викторины
CREATE POLICY "anon read quiz" ON quiz_questions
  FOR SELECT TO anon USING (true);

CREATE POLICY "anon update quiz" ON quiz_questions
  FOR UPDATE TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon insert quiz" ON quiz_questions
  FOR INSERT TO anon WITH CHECK (true);
