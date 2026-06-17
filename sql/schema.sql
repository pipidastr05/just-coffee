-- Просто кофейня — схема базы данных

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  patronymic TEXT,
  balance INTEGER DEFAULT 0,
  discount_percent INTEGER DEFAULT 0,
  discount_active BOOLEAN DEFAULT false,
  streak_count INTEGER DEFAULT 0,
  last_visit_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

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

CREATE TABLE IF NOT EXISTS quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_index INTEGER NOT NULL,
  fact_text TEXT,
  correct_comment TEXT,
  wrong_comment TEXT,
  sort_order INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_sort ON quiz_questions(sort_order);

-- Если таблица users уже создана без discount_percent:
-- ALTER TABLE users ADD COLUMN IF NOT EXISTS discount_percent INTEGER DEFAULT 0;

-- Если в quiz_questions нет полей комментариев:
-- ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS correct_comment TEXT;
-- ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS wrong_comment TEXT;
