const userNameEl = document.getElementById('user-name');
const balanceEl = document.getElementById('user-balance');
const bonusExpireEl = document.getElementById('bonus-expire');
const streakStatusEl = document.getElementById('streak-status');
const discountCardEl = document.getElementById('discount-card');
const discountPercentEl = document.getElementById('discount-percent');
const offersEmptyEl = document.getElementById('offers-empty');
const errorEl = document.getElementById('cabinet-error');

const streakDays = [
  document.getElementById('streak-day-1'),
  document.getElementById('streak-day-2'),
  document.getElementById('streak-day-3'),
];

const phone = localStorage.getItem('userPhone');

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
}

function getStreakStatusText(count) {
  if (count <= 0) {
    return 'пока не начата';
  }

  if (count >= 3) {
    return 'серия завершена — бонус начислен!';
  }

  return `день ${count} из 3`;
}

function renderStreak(count) {
  streakStatusEl.textContent = getStreakStatusText(count);

  streakDays.forEach((dayEl, index) => {
    dayEl.classList.toggle('cabinet__streak-day--filled', index < count);
  });
}

function renderExpiringBonuses(balance) {
  if (balance <= 0) {
    bonusExpireEl.textContent = '';
    return;
  }

  bonusExpireEl.textContent = `${balance} бонусов сгорит через 30 дней`;
}

function renderDiscountCard(discountPercent) {
  if (discountPercent > 0) {
    discountPercentEl.textContent = String(discountPercent);
    discountCardEl.classList.remove('hidden');
    offersEmptyEl.classList.add('hidden');
    return;
  }

  discountCardEl.classList.add('hidden');
  offersEmptyEl.classList.remove('hidden');
}

async function loadCabinet() {
  if (!phone) {
    window.location.href = 'login.html';
    return;
  }

  const cachedName = localStorage.getItem('userName');
  if (cachedName) {
    userNameEl.textContent = cachedName;
  }

  const { data, error } = await db
    .from('users')
    .select('name, balance, discount_percent, streak_count')
    .eq('phone', phone)
    .maybeSingle();

  if (error) {
    showError('Не удалось загрузить данные: ' + error.message);
    return;
  }

  if (!data) {
    window.location.href = 'login.html';
    return;
  }

  const name = data.name || localStorage.getItem('userName') || 'гость';
  const balance = Number(data.balance) || 0;
  const discountPercent = Number(data.discount_percent) || 0;
  const streakCount = Number(data.streak_count) || 0;

  userNameEl.textContent = name;
  balanceEl.textContent = String(balance);
  localStorage.setItem('userName', name);

  renderExpiringBonuses(balance);
  renderStreak(streakCount);
  renderDiscountCard(discountPercent);
}

loadCabinet();

document.getElementById('logout-btn').addEventListener('click', () => {
  localStorage.removeItem('userPhone');
  localStorage.removeItem('userName');
  window.location.href = 'login.html';
});

const bonusModal = document.getElementById('bonus-modal');
const bonusInfoBtn = document.getElementById('bonus-info-btn');

function openBonusModal() {
  bonusModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeBonusModal() {
  bonusModal.classList.add('hidden');
  document.body.style.overflow = '';
}

bonusInfoBtn.addEventListener('click', openBonusModal);

bonusModal.querySelectorAll('[data-modal-close]').forEach((el) => {
  el.addEventListener('click', closeBonusModal);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !bonusModal.classList.contains('hidden')) {
    closeBonusModal();
  }
});
