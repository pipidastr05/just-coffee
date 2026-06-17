-- Выполните, если таблицы уже были созданы ранее

ALTER TABLE users ADD COLUMN IF NOT EXISTS discount_percent INTEGER DEFAULT 0;

ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS fact_text TEXT;
ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS correct_comment TEXT;
ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS wrong_comment TEXT;

-- Если раньше использовалось поле fact_text:
-- UPDATE quiz_questions SET correct_comment = fact_text WHERE correct_comment IS NULL;
