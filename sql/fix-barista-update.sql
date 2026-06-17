-- Исправление для кнопок «Использовать» и «СОХРАНИТЬ» у бариста
-- Выполните целиком в Supabase → SQL Editor → Run

-- Нужные колонки в users
ALTER TABLE users ADD COLUMN IF NOT EXISTS discount_active BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS discount_percent INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS balance INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS streak_count INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_visit_date DATE;

-- Право на обновление пользователей из браузера
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon update users" ON users;

CREATE POLICY "anon update users" ON users
  FOR UPDATE TO anon
  USING (true)
  WITH CHECK (true);
