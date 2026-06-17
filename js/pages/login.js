const loginForm = document.getElementById('login-form');
const errorEl = document.getElementById('login-error');

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
  errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideError() {
  errorEl.textContent = '';
  errorEl.classList.add('hidden');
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

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideError();

  const name = loginForm.name.value.trim();
  const phone = normalizePhone(loginForm.phone.value);

  if (!name) {
    showError('Пожалуйста, укажите ваше имя.');
    return;
  }

  if (!phone) {
    showError('Введите корректный номер телефона.');
    return;
  }

  const { data, error } = await db
    .from('users')
    .select('id, name')
    .eq('phone', phone)
    .maybeSingle();

  if (error) {
    showError('Ошибка при проверке: ' + error.message);
    return;
  }

  if (!data) {
    showError('Пользователь не найден. Пройдите викторину.');
    return;
  }

  if (data.name.trim().toLowerCase() !== name.toLowerCase()) {
    showError('Имя не совпадает с данными регистрации.');
    return;
  }

  localStorage.setItem('userPhone', phone);
  localStorage.setItem('userName', data.name);
  window.location.href = 'cabinet.html';
});

// Подставить данные, если пользователь только что прошёл викторину
const savedPhone = localStorage.getItem('userPhone');
const savedName = localStorage.getItem('userName');

if (savedName) {
  loginForm.name.value = savedName;
}

if (savedPhone) {
  loginForm.phone.value = savedPhone;
}
