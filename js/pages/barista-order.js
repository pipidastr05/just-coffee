const CASHBACK_PERCENT = 5;
const STREAK_BONUS = 50;
const STREAK_TARGET = 3;

const backBtn = document.getElementById('back-btn');
const orderForm = document.getElementById('order-form');
const orderSumInput = document.getElementById('order-sum');
const bonusSpendInput = document.getElementById('bonus-spend');
const spendAllBtn = document.getElementById('spend-all-btn');
const bonusAvailableEl = document.getElementById('bonus-available');
const totalToPayEl = document.getElementById('total-to-pay');
const cashbackAmountEl = document.getElementById('cashback-amount');
const discountNoticeEl = document.getElementById('discount-notice');
const errorEl = document.getElementById('order-error');

let client = null;

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
}

function hideError() {
  errorEl.textContent = '';
  errorEl.classList.add('hidden');
}

function todayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(dateA, dateB) {
  const a = new Date(dateA);
  const b = new Date(dateB);
  const diffMs = b.setHours(0, 0, 0, 0) - a.setHours(0, 0, 0, 0);
  return Math.round(diffMs / 86400000);
}

function isDiscountMode() {
  return isDiscountActive(client);
}

function getOrderSum() {
  const value = Number(orderSumInput.value);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

function getBaseSumAfterDiscount(orderSum) {
  if (!isDiscountMode()) {
    return orderSum;
  }

  const percent = Number(client.discount_percent) || 0;
  const discountAmount = Math.round((orderSum * percent) / 100);
  return Math.max(orderSum - discountAmount, 0);
}

function getMaxBonusSpend(baseSum) {
  if (isDiscountMode()) {
    return 0;
  }

  const balance = Number(client.balance) || 0;
  return Math.min(balance, baseSum);
}

function getBonusSpendValue(baseSum) {
  if (isDiscountMode()) {
    return 0;
  }

  const raw = bonusSpendInput.value.trim();
  if (!raw) {
    return 0;
  }

  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  return Math.min(Math.floor(value), getMaxBonusSpend(baseSum));
}

function calculateTotals() {
  const orderSum = getOrderSum();
  const baseSum = getBaseSumAfterDiscount(orderSum);
  const bonusSpend = getBonusSpendValue(baseSum);
  const totalToPay = Math.max(baseSum - bonusSpend, 0);

  let cashback = 0;
  if (!isDiscountMode() && bonusSpend === 0 && totalToPay > 0) {
    cashback = Math.floor((totalToPay * CASHBACK_PERCENT) / 100);
  }

  return { orderSum, baseSum, bonusSpend, totalToPay, cashback };
}

function updateBonusControls() {
  const discountMode = isDiscountMode();
  const balance = Number(client.balance) || 0;

  bonusAvailableEl.textContent = `доступно ${balance}`;
  bonusSpendInput.disabled = discountMode;
  spendAllBtn.disabled = discountMode;

  if (discountMode) {
    bonusSpendInput.value = '';
    const percent = Number(client.discount_percent) || 0;
    discountNoticeEl.textContent =
      `Применена скидка ${percent}%. Сумма заказа уменьшена. Бонусы списать нельзя.`;
    discountNoticeEl.classList.remove('hidden');
  } else {
    discountNoticeEl.classList.add('hidden');
  }
}

function recalculate() {
  hideError();

  const orderSum = getOrderSum();
  if (orderSum > 0) {
    const maxBonus = getMaxBonusSpend(getBaseSumAfterDiscount(orderSum));
    const currentBonus = Number(bonusSpendInput.value) || 0;
    if (currentBonus > maxBonus) {
      bonusSpendInput.value = maxBonus > 0 ? String(maxBonus) : '';
    }
  }

  const finalTotals = calculateTotals();
  totalToPayEl.textContent = String(finalTotals.totalToPay);
  cashbackAmountEl.textContent = String(finalTotals.cashback);
}

function computeStreakUpdate(user) {
  const today = todayDateString();
  let streak = Number(user.streak_count) || 0;
  let streakBonus = 0;

  if (!user.last_visit_date) {
    streak = 1;
  } else if (user.last_visit_date === today) {
    streak = streak;
  } else if (daysBetween(user.last_visit_date, today) === 1) {
    streak += 1;
  } else {
    streak = 1;
  }

  if (streak >= STREAK_TARGET) {
    streakBonus = STREAK_BONUS;
    streak = 0;
  }

  return {
    streak_count: streak,
    last_visit_date: today,
    streakBonus,
  };
}

async function saveOrder(event) {
  event.preventDefault();
  hideError();

  const { orderSum, baseSum, bonusSpend, totalToPay, cashback } = calculateTotals();

  if (orderSum <= 0) {
    showError('Введите сумму заказа больше нуля.');
    return;
  }

  if (bonusSpend > getMaxBonusSpend(baseSum)) {
    showError('Нельзя списать больше бонусов, чем доступно или чем сумма заказа.');
    return;
  }

  const saveBtn = orderForm.querySelector('button[type="submit"]');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Сохранение...';

  try {
    const { data: freshUser, error: fetchError } = await db
      .from('users')
      .select('id, balance, discount_active, discount_percent, streak_count, last_visit_date')
      .eq('id', client.id)
      .single();

    if (fetchError || !freshUser) {
      throw new Error('Не удалось загрузить данные клиента.');
    }

    client = applyBaristaDiscountFlag(freshUser);
    updateBonusControls();
    recalculate();

    const hadDiscount = isDiscountMode();
    const discountPercentUsed = hadDiscount ? Number(client.discount_percent) || 0 : 0;
    const streakUpdate = computeStreakUpdate(freshUser);
    let newBalance = Number(freshUser.balance) || 0;

    newBalance -= bonusSpend;
    newBalance += cashback;
    newBalance += streakUpdate.streakBonus;

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const userUpdate = {
      balance: newBalance,
      streak_count: streakUpdate.streak_count,
      last_visit_date: streakUpdate.last_visit_date,
    };

    if (hadDiscount) {
      userUpdate.discount_active = false;
      userUpdate.discount_percent = 0;
    }

    const updatedUser = await updateUserOrThrow(client.id, userUpdate);
    client = updatedUser;

    const transactions = [];

    if (bonusSpend > 0) {
      transactions.push({
        user_id: client.id,
        type: 'spend',
        amount: -bonusSpend,
        order_sum: orderSum,
        reason: 'Списание бонусов при заказе',
      });
    }

    if (cashback > 0) {
      transactions.push({
        user_id: client.id,
        type: 'cashback',
        amount: cashback,
        order_sum: totalToPay,
        reason: `Кешбэк ${CASHBACK_PERCENT}%`,
        expires_at: expiresAt.toISOString(),
      });
    }

    if (hadDiscount) {
      transactions.push({
        user_id: client.id,
        type: 'discount',
        amount: 0,
        order_sum: orderSum,
        reason: `Скидка викторины ${discountPercentUsed}%`,
      });
    }

    if (streakUpdate.streakBonus > 0) {
      transactions.push({
        user_id: client.id,
        type: 'streak_bonus',
        amount: streakUpdate.streakBonus,
        reason: 'Бонус за 3 визита подряд',
        expires_at: expiresAt.toISOString(),
      });
    }

    if (transactions.length > 0) {
      const { error: txError } = await db.from('transactions').insert(transactions);

      if (txError) {
        throw new Error('Баланс обновлён, но транзакции не записаны: ' + txError.message);
      }
    }

    setBaristaDiscountFlag(false);
    sessionStorage.setItem('baristaOrderSaved', 'true');
    window.location.href = 'barista.html';
  } catch (error) {
    saveBtn.disabled = false;
    saveBtn.textContent = 'СОХРАНИТЬ';
    showError(error.message);
  }
}

async function initOrderPage() {
  if (!requireStaffRole('barista')) {
    return;
  }

  const clientId = sessionStorage.getItem('baristaOrderClientId');

  if (!clientId) {
    window.location.href = 'barista.html';
    return;
  }

  const { data, error } = await db
    .from('users')
    .select('id, name, balance, discount_active, discount_percent, streak_count, last_visit_date')
    .eq('id', clientId)
    .maybeSingle();

  if (error || !data) {
    showError('Не удалось загрузить клиента.');
    return;
  }

  client = applyBaristaDiscountFlag(data);
  updateBonusControls();
  recalculate();
}

backBtn.addEventListener('click', () => {
  window.location.href = 'barista.html';
});

orderSumInput.addEventListener('input', recalculate);
bonusSpendInput.addEventListener('input', recalculate);

spendAllBtn.addEventListener('click', () => {
  const orderSum = getOrderSum();
  const baseSum = getBaseSumAfterDiscount(orderSum);
  bonusSpendInput.value = String(getMaxBonusSpend(baseSum));
  recalculate();
});

orderForm.addEventListener('submit', saveOrder);

initOrderPage();
