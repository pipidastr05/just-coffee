-- Исправление таблицы users (выполните в Supabase → SQL Editor → Run)

-- Колонка для скидки после викторины (ошибка: Could not find 'discount_percent')
ALTER TABLE users ADD COLUMN IF NOT EXISTS discount_percent INTEGER DEFAULT 0;

-- На случай, если этих колонок тоже нет:
ALTER TABLE users ADD COLUMN IF NOT EXISTS discount_active BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS patronymic TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS streak_count INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_visit_date DATE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS balance INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

-- Таблица транзакций (нужна для приветственных бонусов)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  order_sum DECIMAL(10, 2),
  reason TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);

-- Политики доступа для анонимных запросов из браузера
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon read users" ON users;
DROP POLICY IF EXISTS "anon insert users" ON users;
DROP POLICY IF EXISTS "anon update users" ON users;
DROP POLICY IF EXISTS "anon read transactions" ON transactions;
DROP POLICY IF EXISTS "anon insert transactions" ON transactions;

CREATE POLICY "anon read users" ON users FOR SELECT TO anon USING (true);
CREATE POLICY "anon insert users" ON users FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anon update users" ON users FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "anon read transactions" ON transactions FOR SELECT TO anon USING (true);
CREATE POLICY "anon insert transactions" ON transactions FOR INSERT TO anon WITH CHECK (true);
