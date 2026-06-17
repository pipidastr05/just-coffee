const MAX_DISCOUNT_PERCENT = 20;
const QUIZ_QUESTION_COUNT = 10;
const QUIZ_CACHE_KEY = 'justcoffee_quiz_questions';
const QUIZ_CACHE_TTL_MS = 60 * 60 * 1000;
const QUIZ_SELECT_FIELDS =
  'id, question_text, options, correct_index, fact_text, correct_comment, wrong_comment, sort_order';

const questionsContainer = document.getElementById('quiz-questions');
const quizForm = document.getElementById('quiz-form');
const registerSection = document.getElementById('quiz-register');
const resultsSection = document.getElementById('quiz-results');
const submitButton = document.getElementById('quiz-submit');
const nextButton = document.getElementById('quiz-next');
const errorEl = document.getElementById('quiz-error');
const scoreText = document.getElementById('quiz-score-text');
const discountText = document.getElementById('quiz-discount-text');

let questions = [];
let isSubmitted = false;

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
  errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideError() {
  errorEl.textContent = '';
  errorEl.classList.add('hidden');
}

function getFetchErrorMessage(errorMessage) {
  if (!errorMessage || !errorMessage.includes('Failed to fetch')) {
    return errorMessage;
  }

  if (window.location.protocol === 'file:') {
    return (
      'Страница открыта как файл (file://). Запустите Live Server в Cursor ' +
      '(правый клик по index.html → Open with Live Server) и откройте http://localhost:...'
    );
  }

  return (
    'Нет связи с Supabase. Проверьте интернет, отключите блокировщик рекламы, ' +
    'убедитесь что проект Supabase не приостановлен (Dashboard → Restore project).'
  );
}

function normalizePhone(value) {
  const digits = value.replace(/\D/g, '');

  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return '+7' + digits.slice(1);
  }

  if (digits.length === 10) {
    return '+7' + digits;
  }

  return null;
}

function calculateDiscountPercent(score, total) {
  if (total === 0) return 0;
  return Math.round((score / total) * MAX_DISCOUNT_PERCENT);
}

function pickRandomQuestions(allQuestions, count) {
  const pool = [...allQuestions];

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, count);
}

function renderQuestions() {
  questionsContainer.innerHTML = '';

  questions.forEach((question, index) => {
    const block = document.createElement('article');
    block.className = 'quiz__question';
    block.dataset.questionId = question.id;

    const number = document.createElement('p');
    number.className = 'quiz__number';
    number.textContent = `${index + 1}/${questions.length}`;

    const text = document.createElement('p');
    text.className = 'quiz__question-text';
    text.textContent = question.question_text;

    const optionsList = document.createElement('fieldset');
    optionsList.className = 'quiz__options';

    question.options.forEach((option, optionIndex) => {
      const label = document.createElement('label');
      label.className = 'quiz__option';

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `question-${question.id}`;
      input.value = String(optionIndex);
      input.className = 'quiz__radio';
      input.required = true;

      const optionText = document.createElement('span');
      optionText.className = 'quiz__option-text';
      optionText.textContent = option;

      label.append(input, optionText);
      optionsList.append(label);
    });

    block.append(number, text, optionsList);
    questionsContainer.append(block);
  });
}

function getSelectedAnswers() {
  const answers = new Map();

  for (const question of questions) {
    const selected = quizForm.querySelector(
      `input[name="question-${question.id}"]:checked`
    );

    if (!selected) {
      return null;
    }

    answers.set(question.id, Number(selected.value));
  }

  return answers;
}

function disableQuizInputs() {
  quizForm.querySelectorAll('input').forEach((input) => {
    input.disabled = true;
  });
}

function getFeedbackText(question, isCorrect) {
  const fact = question.fact_text?.trim();
  if (fact) {
    return fact;
  }

  if (isCorrect) {
    return question.correct_comment?.trim() || 'Правильно!';
  }

  return question.wrong_comment?.trim() || 'Неправильно.';
}

function showAnswerFeedback(answers) {
  questions.forEach((question) => {
    const selectedIndex = answers.get(question.id);
    const correctIndex = Number(question.correct_index);
    const isCorrect = selectedIndex === correctIndex;

    const block = quizForm.querySelector(`[data-question-id="${question.id}"]`);
    if (!block) {
      console.warn('Не найден блок вопроса:', question.id);
      return;
    }

    const selectedInput = block.querySelector(`input[value="${selectedIndex}"]`);
    if (!selectedInput) {
      console.warn('Не найден выбранный ответ:', question.id, selectedIndex);
      return;
    }

    const selectedLabel = selectedInput.closest('.quiz__option');
    if (!selectedLabel) {
      return;
    }

    const feedback = document.createElement('p');
    feedback.className = isCorrect
      ? 'quiz__feedback quiz__feedback--correct'
      : 'quiz__feedback quiz__feedback--wrong';
    feedback.textContent = getFeedbackText(question, isCorrect);

    selectedLabel.insertAdjacentElement('afterend', feedback);
  });
}

function showResults(score, discountPercent) {
  registerSection.classList.add('hidden');
  resultsSection.classList.remove('hidden');
  submitButton.classList.add('hidden');
  nextButton.classList.remove('hidden');

  scoreText.textContent = `${score} из ${questions.length}`;
  discountText.textContent = `${discountPercent}%`;

  quizForm.classList.add('quiz__form--results');
}

async function loadQuestions() {
  if (window.location.protocol === 'file:') {
    questionsContainer.innerHTML = '';
    showError(getFetchErrorMessage('Failed to fetch'));
    submitButton.disabled = true;
    return;
  }

  const cached = readQuizCache();
  if (cached) {
    showQuestionsFromPool(cached);
  }

  const { data, error } = await db
    .from('quiz_questions')
    .select(QUIZ_SELECT_FIELDS)
    .order('sort_order', { ascending: true });

  if (error) {
    if (!cached) {
      questionsContainer.innerHTML = '';
      showError('Не удалось загрузить вопросы: ' + getFetchErrorMessage(error.message));
      submitButton.disabled = true;
    }
    return;
  }

  if (!data || data.length === 0) {
    if (!cached) {
      questionsContainer.innerHTML =
        '<p class="quiz__loading">Вопросы не найдены. Добавьте их в Supabase.</p>';
      submitButton.disabled = true;
    }
    return;
  }

  writeQuizCache(data);

  if (!cached) {
    showQuestionsFromPool(normalizeQuestions(data));
  }
}

function normalizeQuestions(data) {
  return data.map((item) => ({
    ...item,
    options: Array.isArray(item.options) ? item.options : JSON.parse(item.options),
  }));
}

function readQuizCache() {
  try {
    const raw = sessionStorage.getItem(QUIZ_CACHE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.ts > QUIZ_CACHE_TTL_MS) {
      return null;
    }

    return normalizeQuestions(parsed.data);
  } catch {
    return null;
  }
}

function writeQuizCache(data) {
  sessionStorage.setItem(QUIZ_CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
}

function showQuestionsFromPool(allQuestions) {
  if (allQuestions.length < QUIZ_QUESTION_COUNT) {
    questionsContainer.innerHTML =
      `<p class="quiz__loading">В базе ${allQuestions.length} вопросов. Нужно минимум ${QUIZ_QUESTION_COUNT}.</p>`;
    submitButton.disabled = true;
    return;
  }

  questions = pickRandomQuestions(allQuestions, QUIZ_QUESTION_COUNT);
  renderQuestions();
  submitButton.disabled = false;
}

async function recordWelcomeTransaction(phone, amount) {
  try {
    const { data: user, error: fetchError } = await db
      .from('users')
      .select('id')
      .eq('phone', phone)
      .maybeSingle();

    if (fetchError || !user?.id) {
      console.warn('Транзакция не записана:', fetchError?.message || 'пользователь не найден');
      return;
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const { error: transactionError } = await db.from('transactions').insert({
      user_id: user.id,
      type: 'welcome',
      amount,
      reason: 'Приветственные бонусы за регистрацию',
      expires_at: expiresAt.toISOString(),
    });

    if (transactionError) {
      console.warn('Транзакция не записана:', transactionError.message);
    }
  } catch (error) {
    console.warn('Транзакция не записана:', error);
  }
}

async function registerUser(name, phone, discountPercent) {
  const { data: existingUser, error: lookupError } = await db
    .from('users')
    .select('id')
    .eq('phone', phone)
    .maybeSingle();

  if (lookupError) {
    throw new Error(
      'Ошибка проверки телефона: ' + getFetchErrorMessage(lookupError.message)
    );
  }

  if (existingUser) {
    throw new Error('Пользователь с таким номером телефона уже зарегистрирован.');
  }

  const welcomeBonus = 15;

  const { error: insertError } = await db.from('users').insert({
    name: name.trim(),
    phone,
    balance: welcomeBonus,
    discount_percent: discountPercent,
    discount_active: false,
  });

  if (insertError) {
    if (insertError.message.includes('discount_percent')) {
      throw new Error(
        'В таблице users нет колонки discount_percent. Выполните sql/fix-users-table.sql в Supabase.'
      );
    }
    if (insertError.message.includes('discount_active')) {
      throw new Error(
        'В таблице users нет колонки discount_active. Выполните sql/fix-users-table.sql в Supabase.'
      );
    }
    throw new Error('Ошибка регистрации: ' + insertError.message);
  }

  localStorage.setItem('userPhone', phone);
  localStorage.setItem('userName', name.trim());

  // Не блокируем показ результатов — бонусы уже в поле balance
  recordWelcomeTransaction(phone, welcomeBonus);

  return true;
}

quizForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideError();

  if (isSubmitted) {
    return;
  }

  const firstName = quizForm.first_name.value.trim();
  const phone = normalizePhone(quizForm.phone.value);

  if (!firstName) {
    showError('Пожалуйста, укажите ваше имя.');
    return;
  }

  if (!phone) {
    showError('Введите корректный номер телефона в формате +7XXXXXXXXXX.');
    return;
  }

  const answers = getSelectedAnswers();

  if (!answers) {
    showError('Ответьте на все вопросы викторины.');
    return;
  }

  const score = questions.reduce((total, question) => {
    const selectedIndex = answers.get(question.id);
    const correctIndex = Number(question.correct_index);
    return total + (selectedIndex === correctIndex ? 1 : 0);
  }, 0);

  const discountPercent = calculateDiscountPercent(score, questions.length);

  submitButton.disabled = true;
  submitButton.textContent = 'Сохранение...';

  try {
    await registerUser(firstName, phone, discountPercent);

    isSubmitted = true;
    disableQuizInputs();
    showAnswerFeedback(answers);
    showResults(score, discountPercent);
  } catch (error) {
    console.error('Ошибка викторины:', error);
    showError(error?.message || 'Произошла неизвестная ошибка. Откройте консоль браузера (F12).');
  } finally {
    if (!isSubmitted) {
      submitButton.disabled = false;
      submitButton.textContent = 'Посмотреть результат';
    } else {
      submitButton.textContent = 'Посмотреть результат';
    }
  }
});

loadQuestions();
