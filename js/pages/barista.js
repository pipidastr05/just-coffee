const searchView = document.getElementById('search-view');
const clientView = document.getElementById('client-view');
const searchForm = document.getElementById('barista-search-form');
const phoneInput = document.getElementById('phone-input');
const errorEl = document.getElementById('barista-error');
const actionErrorEl = document.getElementById('client-action-error');
const backBtn = document.getElementById('back-btn');
const clientNameEl = document.getElementById('client-name');
const clientPhoneEl = document.getElementById('client-phone');
const clientBalanceEl = document.getElementById('client-balance');
const clientExpireEl = document.getElementById('client-expire');
const clientStreakEl = document.getElementById('client-streak');
const discountBlock = document.getElementById('discount-block');
const clientDiscountPercentEl = document.getElementById('client-discount-percent');
const applyDiscountBtn = document.getElementById('apply-discount-btn');
const orderBtn = document.getElementById('order-btn');
const logoutBtn = document.getElementById('staff-logout');

let currentClient = null;
let currentPhone = null;

function showSearchError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
}

function hideSearchError() {
  errorEl.textContent = '';
  errorEl.classList.add('hidden');
}

function showActionError(message) {
  actionErrorEl.textContent = message;
  actionErrorEl.classList.remove('hidden');
}

function hideActionError() {
  actionErrorEl.textContent = '';
  actionErrorEl.classList.add('hidden');
}

function formatPhoneDigits(value) {
  const digits = value.replace(/\D/g, '');

  if (digits.startsWith('7') || digits.startsWith('8')) {
    return digits.slice(1, 11);
  }

  return digits.slice(0, 10);
}

function phoneFromInput() {
  const digits = formatPhoneDigits(phoneInput.value);

  if (digits.length !== 10) {
    return null;
  }

  return '+7' + digits;
}

function formatPhoneDisplay(phone) {
  const digits = phone.replace(/\D/g, '').slice(-10);

  if (digits.length !== 10) {
    return phone;
  }

  return `+7 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
}

function streakDaysText(count) {
  const n = Math.abs(count) % 100;
  const n1 = n % 10;

  if (n > 10 && n < 20) {
    return `${count} дней`;
  }

  if (n1 === 1) {
    return `${count} день`;
  }

  if (n1 >= 2 && n1 <= 4) {
    return `${count} дня`;
  }

  return `${count} дней`;
}

function bonusExpireText(balance) {
  if (balance <= 0) {
    return '';
  }

  return `⚠️ ${balance} бонусов сгорят через 30 дней`;
}

function showSearchView() {
  searchView.classList.remove('hidden');
  clientView.classList.add('hidden');
  currentClient = null;
  currentPhone = null;
  hideActionError();
}

function showClientView() {
  searchView.classList.add('hidden');
  clientView.classList.remove('hidden');
}

function updateDiscountButton() {
  if (!currentClient) {
    return;
  }

  const discountPercent = Number(currentClient.discount_percent) || 0;

  if (discountPercent <= 0) {
    discountBlock.classList.add('hidden');
    return;
  }

  discountBlock.classList.remove('hidden');
  clientDiscountPercentEl.textContent = String(discountPercent);

  if (currentClient.discount_active) {
    applyDiscountBtn.textContent = 'Скидка активна';
    applyDiscountBtn.disabled = true;
  } else if (sessionStorage.getItem('baristaDiscountActive') === 'true') {
    applyDiscountBtn.textContent = 'Скидка активна';
    applyDiscountBtn.disabled = true;
    currentClient.discount_active = true;
  } else {
    applyDiscountBtn.textContent = 'Использовать';
    applyDiscountBtn.disabled = false;
  }
}

function renderClient(user, phone) {
  currentClient = user;
  currentPhone = phone;

  const balance = Number(user.balance) || 0;
  const streakCount = Number(user.streak_count) || 0;

  clientNameEl.textContent = user.name || 'Без имени';
  clientPhoneEl.textContent = formatPhoneDisplay(phone);
  clientBalanceEl.textContent = String(balance);

  const expireText = bonusExpireText(balance);
  clientExpireEl.textContent = expireText;
  clientExpireEl.classList.toggle('hidden', !expireText);

  clientStreakEl.textContent = streakDaysText(streakCount);

  updateDiscountButton();
  hideActionError();
  showClientView();
}

phoneInput.addEventListener('input', () => {
  phoneInput.value = formatPhoneDigits(phoneInput.value);
  hideSearchError();
});

backBtn.addEventListener('click', showSearchView);

applyDiscountBtn.addEventListener('click', async () => {
  if (!currentClient?.id) {
    return;
  }

  hideActionError();
  applyDiscountBtn.disabled = true;
  applyDiscountBtn.textContent = 'Сохранение...';

  try {
    currentClient = await updateUserOrThrow(currentClient.id, { discount_active: true });
    setBaristaDiscountFlag(true);
    updateDiscountButton();
  } catch (error) {
    applyDiscountBtn.disabled = false;
    applyDiscountBtn.textContent = 'Использовать';
    showActionError('Не удалось применить скидку: ' + error.message);
  }
});

orderBtn.addEventListener('click', () => {
  if (!currentClient?.id) {
    return;
  }

  sessionStorage.setItem('baristaOrderClientId', currentClient.id);
  sessionStorage.setItem('baristaClientPhone', currentPhone || '');
  setBaristaDiscountFlag(Boolean(currentClient.discount_active));
  window.location.href = 'barista-order.html';
});

searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideSearchError();

  const phone = phoneFromInput();

  if (!phone) {
    showSearchError('Введите номер телефона полностью — 10 цифр после +7.');
    return;
  }

  const submitBtn = searchForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Поиск...';

  const { data, error } = await db
    .from('users')
    .select('id, name, balance, discount_percent, discount_active, streak_count')
    .eq('phone', phone)
    .maybeSingle();

  submitBtn.disabled = false;
  submitBtn.textContent = 'Поиск';

  if (error) {
    showSearchError('Ошибка поиска: ' + error.message);
    return;
  }

  if (!data) {
    showSearchError('Клиент с таким номером не найден.');
    return;
  }

  renderClient(data, phone);
});

if (requireStaffRole('barista')) {
  logoutBtn.addEventListener('click', staffLogout);

  const savedPhone = sessionStorage.getItem('baristaClientPhone');
  if (sessionStorage.getItem('baristaOrderSaved') === 'true' && savedPhone) {
    sessionStorage.removeItem('baristaOrderSaved');
    phoneInput.value = savedPhone.replace(/\D/g, '').slice(-10);
    searchForm.requestSubmit();
  }
}
