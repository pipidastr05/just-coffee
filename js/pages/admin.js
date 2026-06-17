const usersListEl = document.getElementById('users-list');
const usersMetaEl = document.getElementById('users-meta');
const usersErrorEl = document.getElementById('users-error');
const userSearchEl = document.getElementById('user-search');
const usersRefreshBtn = document.getElementById('users-refresh');
const userModalEl = document.getElementById('user-modal');
const bonusFormEl = document.getElementById('bonus-form');
const bonusAmountEl = document.getElementById('bonus-amount');
const bonusReasonEl = document.getElementById('bonus-reason');
const bonusErrorEl = document.getElementById('bonus-error');

const modalUserNameEl = document.getElementById('modal-user-name');
const modalUserPhoneEl = document.getElementById('modal-user-phone');
const modalUserBalanceEl = document.getElementById('modal-user-balance');
const modalUserCreatedEl = document.getElementById('modal-user-created');
const modalUserVisitEl = document.getElementById('modal-user-visit');
const modalUserDiscountEl = document.getElementById('modal-user-discount');

const panelUsersEl = document.getElementById('panel-users');
const panelTransactionsEl = document.getElementById('panel-transactions');
const tabButtons = document.querySelectorAll('.admin__tab[data-tab]');

const txListEl = document.getElementById('tx-list');
const txMetaEl = document.getElementById('tx-meta');
const txErrorEl = document.getElementById('tx-error');
const txUserSearchEl = document.getElementById('tx-user-search');
const txTypeFilterEl = document.getElementById('tx-type-filter');
const txDateFromEl = document.getElementById('tx-date-from');
const txDateToEl = document.getElementById('tx-date-to');
const txApplyFiltersBtn = document.getElementById('tx-apply-filters');
const txResetFiltersBtn = document.getElementById('tx-reset-filters');
const txRefreshBtn = document.getElementById('tx-refresh');

const panelExportEl = document.getElementById('panel-export');
const exportUsersBtn = document.getElementById('export-users-btn');
const exportTxBtn = document.getElementById('export-tx-btn');
const exportMetaEl = document.getElementById('export-meta');
const exportErrorEl = document.getElementById('export-error');

let users = [];
let selectedUserId = null;
let transactions = [];
let usersById = {};
let transactionsLoaded = false;

const TX_TYPE_LABELS = {
  welcome: 'Приветственные бонусы',
  cashback: 'Кешбэк',
  spend: 'Списание при заказе',
  discount: 'Скидка',
  streak_bonus: 'Бонус за визиты',
  manual_add: 'Ручное начисление',
  manual_spend: 'Ручное списание',
};

function showUsersError(message) {
  usersErrorEl.textContent = message;
  usersErrorEl.classList.remove('hidden');
}

function hideUsersError() {
  usersErrorEl.textContent = '';
  usersErrorEl.classList.add('hidden');
}

function showBonusError(message) {
  bonusErrorEl.textContent = message;
  bonusErrorEl.classList.remove('hidden');
}

function hideBonusError() {
  bonusErrorEl.textContent = '';
  bonusErrorEl.classList.add('hidden');
}

function userDisplayName(user) {
  return user.name || 'Без имени';
}

function formatPhoneDisplay(phone) {
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);

  if (digits.length !== 10) {
    return phone || '—';
  }

  return `+7 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
}

function formatDate(value) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('ru-RU');
}

function formatDateTime(value) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function parseDateStart(value) {
  if (!value) {
    return null;
  }

  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseDateEnd(value) {
  if (!value) {
    return null;
  }

  const date = new Date(`${value}T23:59:59.999`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function discountStatusText(user) {
  const percent = Number(user.discount_percent) || 0;

  if (percent <= 0) {
    return 'нет';
  }

  if (user.discount_active) {
    return `${percent}% (активна)`;
  }

  return `${percent}% (доступна)`;
}

function normalizeSearchText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\D/g, '');
}

function getFilteredUsers() {
  const query = userSearchEl.value.trim().toLowerCase();
  const queryDigits = normalizeSearchText(query);

  if (!query) {
    return users;
  }

  return users.filter((user) => {
    const name = userDisplayName(user).toLowerCase();
    const phoneDigits = normalizeSearchText(user.phone);

    return name.includes(query) || (queryDigits && phoneDigits.includes(queryDigits));
  });
}

function renderUsersList() {
  const filtered = getFilteredUsers();

  usersMetaEl.textContent = filtered.length
    ? `Показано: ${filtered.length} из ${users.length}`
    : users.length
      ? 'Никого не найдено'
      : 'Пользователей пока нет';

  if (!filtered.length) {
    usersListEl.innerHTML = users.length
      ? '<p class="admin__empty">Попробуйте другой запрос</p>'
      : '<p class="admin__empty">Зарегистрируйте клиента через викторину</p>';
    return;
  }

  usersListEl.innerHTML = filtered
    .map((user) => {
      const name = userDisplayName(user);
      const balance = Number(user.balance) || 0;
      const discount = discountStatusText(user);

      return `
        <article class="admin__user-card" data-user-id="${user.id}">
          <div class="admin__user-card-main">
            <p class="admin__user-name">${escapeHtml(name)}</p>
            <p class="admin__user-phone">${escapeHtml(formatPhoneDisplay(user.phone))}</p>
          </div>
          <div class="admin__user-card-side">
            <p class="admin__user-balance">${balance} б.</p>
            <p class="admin__user-discount">${escapeHtml(discount)}</p>
          </div>
        </article>
      `;
    })
    .join('');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function findUserById(userId) {
  return users.find((user) => user.id === userId) || null;
}

function openUserModal(userId) {
  const user = findUserById(userId);

  if (!user) {
    return;
  }

  selectedUserId = userId;
  hideBonusError();
  bonusFormEl.reset();
  bonusAmountEl.value = '';

  modalUserNameEl.textContent = userDisplayName(user);
  modalUserPhoneEl.textContent = formatPhoneDisplay(user.phone);
  modalUserBalanceEl.textContent = String(Number(user.balance) || 0);
  modalUserCreatedEl.textContent = formatDate(user.created_at);
  modalUserVisitEl.textContent = formatDate(user.last_visit_date);
  modalUserDiscountEl.textContent = discountStatusText(user);

  userModalEl.classList.remove('hidden');
  bonusAmountEl.focus();
}

function closeUserModal() {
  userModalEl.classList.add('hidden');
  selectedUserId = null;
  hideBonusError();
}

function updateUserInList(updatedUser) {
  const index = users.findIndex((user) => user.id === updatedUser.id);

  if (index === -1) {
    users.unshift(updatedUser);
    return;
  }

  users[index] = { ...users[index], ...updatedUser };
}

async function loadUsers() {
  hideUsersError();
  usersMetaEl.textContent = 'Загрузка...';
  usersListEl.innerHTML = '';
  usersRefreshBtn.disabled = true;

  const { data, error } = await db
    .from('users')
    .select('id, name, phone, balance, discount_percent, discount_active, last_visit_date, created_at')
    .order('created_at', { ascending: false });

  usersRefreshBtn.disabled = false;

  if (error) {
    showUsersError('Не удалось загрузить пользователей: ' + error.message);
    usersMetaEl.textContent = '';
    return;
  }

  users = data || [];
  usersById = Object.fromEntries(users.map((user) => [user.id, user]));
  renderUsersList();
}

function showTxError(message) {
  txErrorEl.textContent = message;
  txErrorEl.classList.remove('hidden');
}

function hideTxError() {
  txErrorEl.textContent = '';
  txErrorEl.classList.add('hidden');
}

function transactionTypeLabel(type) {
  return TX_TYPE_LABELS[type] || type || 'Операция';
}

function formatTransactionAmount(amount, type) {
  if (type === 'discount') {
    return { text: '—', className: 'admin__tx-amount--neutral' };
  }

  const value = Number(amount) || 0;

  if (value > 0) {
    return { text: `+${value}`, className: 'admin__tx-amount--plus' };
  }

  if (value < 0) {
    return { text: String(value), className: 'admin__tx-amount--minus' };
  }

  return { text: '0', className: 'admin__tx-amount--neutral' };
}

function getTransactionUserLabel(userId) {
  const user = usersById[userId];

  if (!user) {
    return 'Неизвестный клиент';
  }

  return `${userDisplayName(user)} · ${formatPhoneDisplay(user.phone)}`;
}

function getFilteredTransactions() {
  const query = txUserSearchEl.value.trim().toLowerCase();
  const queryDigits = normalizeSearchText(query);
  const typeFilter = txTypeFilterEl.value;
  const dateFrom = parseDateStart(txDateFromEl.value);
  const dateTo = parseDateEnd(txDateToEl.value);

  return transactions.filter((tx) => {
    if (typeFilter && tx.type !== typeFilter) {
      return false;
    }

    const createdAt = new Date(tx.created_at);

    if (dateFrom && (!createdAt.getTime() || createdAt < dateFrom)) {
      return false;
    }

    if (dateTo && (!createdAt.getTime() || createdAt > dateTo)) {
      return false;
    }

    if (!query) {
      return true;
    }

    const user = usersById[tx.user_id];

    if (!user) {
      return false;
    }

    const name = userDisplayName(user).toLowerCase();
    const phoneDigits = normalizeSearchText(user.phone);

    return name.includes(query) || (queryDigits && phoneDigits.includes(queryDigits));
  });
}

function renderTransactionsList() {
  const filtered = getFilteredTransactions();

  txMetaEl.textContent = filtered.length
    ? `Показано: ${filtered.length} из ${transactions.length}`
    : transactions.length
      ? 'Ничего не найдено по фильтрам'
      : 'Транзакций пока нет';

  if (!filtered.length) {
    txListEl.innerHTML = transactions.length
      ? '<p class="admin__empty">Попробуйте изменить фильтры</p>'
      : '<p class="admin__empty">Операции появятся после заказов и начислений</p>';
    return;
  }

  txListEl.innerHTML = filtered
    .map((tx) => {
      const amount = formatTransactionAmount(tx.amount, tx.type);
      const orderSum = Number(tx.order_sum);

      return `
        <article class="admin__tx-card">
          <div class="admin__tx-head">
            <p class="admin__tx-type">${escapeHtml(transactionTypeLabel(tx.type))}</p>
            <p class="admin__tx-amount ${amount.className}">${escapeHtml(amount.text)}</p>
          </div>
          <p class="admin__tx-user">${escapeHtml(getTransactionUserLabel(tx.user_id))}</p>
          <p class="admin__tx-date">${escapeHtml(formatDateTime(tx.created_at))}</p>
          ${tx.reason ? `<p class="admin__tx-reason">${escapeHtml(tx.reason)}</p>` : ''}
          ${Number.isFinite(orderSum) && orderSum > 0
            ? `<p class="admin__tx-order">Сумма заказа: ${orderSum} ₽</p>`
            : ''}
        </article>
      `;
    })
    .join('');
}

async function ensureUsersIndex() {
  if (Object.keys(usersById).length > 0) {
    return;
  }

  const { data, error } = await db.from('users').select('id, name, phone');

  if (error) {
    throw new Error('Не удалось загрузить клиентов: ' + error.message);
  }

  usersById = Object.fromEntries((data || []).map((user) => [user.id, user]));
}

async function loadTransactions() {
  hideTxError();
  txMetaEl.textContent = 'Загрузка...';
  txListEl.innerHTML = '';
  txRefreshBtn.disabled = true;

  try {
    await ensureUsersIndex();

    const { data, error } = await db
      .from('transactions')
      .select('id, user_id, type, amount, order_sum, reason, created_at')
      .order('created_at', { ascending: false })
      .limit(300);

    if (error) {
      throw new Error(error.message);
    }

    transactions = data || [];
    transactionsLoaded = true;
    renderTransactionsList();
  } catch (error) {
    showTxError('Не удалось загрузить транзакции: ' + error.message);
    txMetaEl.textContent = '';
  } finally {
    txRefreshBtn.disabled = false;
  }
}

function resetTransactionFilters() {
  txUserSearchEl.value = '';
  txTypeFilterEl.value = '';
  txDateFromEl.value = '';
  txDateToEl.value = '';
  renderTransactionsList();
}

function switchTab(tabName) {
  tabButtons.forEach((button) => {
    const isActive = button.dataset.tab === tabName;
    button.classList.toggle('admin__tab--active', isActive);

    if (isActive) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  });

  panelUsersEl.classList.toggle('hidden', tabName !== 'users');
  panelTransactionsEl.classList.toggle('hidden', tabName !== 'transactions');
  panelExportEl.classList.toggle('hidden', tabName !== 'export');

  if (tabName === 'transactions' && !transactionsLoaded) {
    loadTransactions();
  }
}

function showExportError(message) {
  exportErrorEl.textContent = message;
  exportErrorEl.classList.remove('hidden');
}

function hideExportError() {
  exportErrorEl.textContent = '';
  exportErrorEl.classList.add('hidden');
}

function csvCell(value) {
  const text = value == null ? '' : String(value);

  if (/[",\n\r;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function buildCsv(rows) {
  const body = rows.map((row) => row.map(csvCell).join(';')).join('\r\n');
  return `\uFEFF${body}`;
}

function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportFileDate() {
  return new Date().toISOString().slice(0, 10);
}

function formatCsvDateTime(value) {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : formatDateTime(value);
}

function boolToCsv(value) {
  return value === true || value === 'true' || value === 't' || value === 1 ? 'да' : 'нет';
}

async function exportUsersCsv() {
  hideExportError();
  exportUsersBtn.disabled = true;
  exportTxBtn.disabled = true;
  exportMetaEl.textContent = 'Подготовка файла пользователей...';

  try {
    const { data, error } = await db
      .from('users')
      .select('name, phone, balance, discount_percent, discount_active, streak_count, last_visit_date, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    const rows = [
      [
        'Имя',
        'Телефон',
        'Баланс',
        'Скидка %',
        'Скидка активна',
        'Визиты подряд',
        'Последний визит',
        'Дата регистрации',
      ],
      ...(data || []).map((user) => [
        userDisplayName(user),
        user.phone || '',
        Number(user.balance) || 0,
        Number(user.discount_percent) || 0,
        boolToCsv(user.discount_active),
        Number(user.streak_count) || 0,
        formatDate(user.last_visit_date),
        formatCsvDateTime(user.created_at),
      ]),
    ];

    downloadCsv(`justcoffee-users-${exportFileDate()}.csv`, buildCsv(rows));
    exportMetaEl.textContent = `Скачан файл с ${rows.length - 1} пользователями.`;
  } catch (error) {
    showExportError('Не удалось выгрузить пользователей: ' + error.message);
    exportMetaEl.textContent = '';
  } finally {
    exportUsersBtn.disabled = false;
    exportTxBtn.disabled = false;
  }
}

async function exportTransactionsCsv() {
  hideExportError();
  exportUsersBtn.disabled = true;
  exportTxBtn.disabled = true;
  exportMetaEl.textContent = 'Подготовка файла транзакций...';

  try {
    await ensureUsersIndex();

    const { data, error } = await db
      .from('transactions')
      .select('id, user_id, type, amount, order_sum, reason, created_at')
      .order('created_at', { ascending: false })
      .limit(1000);

    if (error) {
      throw new Error(error.message);
    }

    const rows = [
      [
        'Дата',
        'Клиент',
        'Телефон',
        'Тип',
        'Сумма бонусов',
        'Сумма заказа',
        'Причина',
        'ID транзакции',
      ],
      ...(data || []).map((tx) => {
        const user = usersById[tx.user_id];

        return [
          formatCsvDateTime(tx.created_at),
          user ? userDisplayName(user) : 'Неизвестный клиент',
          user?.phone || '',
          transactionTypeLabel(tx.type),
          tx.type === 'discount' ? '' : Number(tx.amount) || 0,
          Number(tx.order_sum) > 0 ? Number(tx.order_sum) : '',
          tx.reason || '',
          tx.id,
        ];
      }),
    ];

    downloadCsv(`justcoffee-transactions-${exportFileDate()}.csv`, buildCsv(rows));
    exportMetaEl.textContent = `Скачан файл с ${rows.length - 1} транзакциями.`;
  } catch (error) {
    showExportError('Не удалось выгрузить транзакции: ' + error.message);
    exportMetaEl.textContent = '';
  } finally {
    exportUsersBtn.disabled = false;
    exportTxBtn.disabled = false;
  }
}

async function applyBonusAdjustment(event) {
  event.preventDefault();
  hideBonusError();

  if (!selectedUserId) {
    return;
  }

  const user = findUserById(selectedUserId);

  if (!user) {
    showBonusError('Пользователь не найден. Обновите список.');
    return;
  }

  const amount = Math.floor(Number(bonusAmountEl.value));
  const reason = bonusReasonEl.value.trim();
  const action = bonusFormEl.elements['bonus-action'].value;

  if (!Number.isFinite(amount) || amount <= 0) {
    showBonusError('Укажите количество бонусов больше нуля.');
    return;
  }

  if (!reason) {
    showBonusError('Укажите причину корректировки.');
    return;
  }

  const currentBalance = Number(user.balance) || 0;
  const delta = action === 'add' ? amount : -amount;
  const newBalance = currentBalance + delta;

  if (newBalance < 0) {
    showBonusError('Нельзя списать больше бонусов, чем есть на счёте.');
    return;
  }

  const submitBtn = bonusFormEl.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Сохранение...';

  try {
    const updatedUser = await updateUserOrThrow(selectedUserId, { balance: newBalance });

    const { error: txError } = await db.from('transactions').insert({
      user_id: selectedUserId,
      type: action === 'add' ? 'manual_add' : 'manual_spend',
      amount: delta,
      reason,
    });

    if (txError) {
      throw new Error('Баланс обновлён, но транзакция не записана: ' + txError.message);
    }

    updateUserInList(updatedUser);
    renderUsersList();
    openUserModal(selectedUserId);
    bonusReasonEl.value = '';
    bonusAmountEl.value = '';
  } catch (error) {
    showBonusError(error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Применить';
  }
}

function initAdminPage() {
  if (!requireStaffRole('admin')) {
    return;
  }

  document.getElementById('staff-logout').addEventListener('click', staffLogout);

  tabButtons.forEach((button) => {
    button.addEventListener('click', () => {
      switchTab(button.dataset.tab);
    });
  });

  usersRefreshBtn.addEventListener('click', loadUsers);
  userSearchEl.addEventListener('input', renderUsersList);

  txRefreshBtn.addEventListener('click', loadTransactions);
  txApplyFiltersBtn.addEventListener('click', renderTransactionsList);
  txResetFiltersBtn.addEventListener('click', resetTransactionFilters);
  txUserSearchEl.addEventListener('input', renderTransactionsList);
  txTypeFilterEl.addEventListener('change', renderTransactionsList);

  exportUsersBtn.addEventListener('click', exportUsersCsv);
  exportTxBtn.addEventListener('click', exportTransactionsCsv);

  usersListEl.addEventListener('click', (event) => {
    const card = event.target.closest('[data-user-id]');

    if (!card) {
      return;
    }

    openUserModal(card.dataset.userId);
  });

  userModalEl.querySelectorAll('[data-close-modal]').forEach((element) => {
    element.addEventListener('click', closeUserModal);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !userModalEl.classList.contains('hidden')) {
      closeUserModal();
    }
  });

  bonusFormEl.addEventListener('submit', applyBonusAdjustment);

  loadUsers();
}

initAdminPage();
