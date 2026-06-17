const loginForm = document.getElementById('staff-login-form');
const errorEl = document.getElementById('staff-login-error');

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
}

function hideError() {
  errorEl.textContent = '';
  errorEl.classList.add('hidden');
}

// Если уже авторизован — сразу на нужную страницу
const currentRole = sessionStorage.getItem('staffRole');
if (sessionStorage.getItem('staffAuth') === 'true' && currentRole === 'barista') {
  window.location.href = 'barista.html';
} else if (sessionStorage.getItem('staffAuth') === 'true' && currentRole === 'admin') {
  window.location.href = 'admin.html';
}

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  hideError();

  const code = loginForm.code.value.trim();

  if (code === BARISTA_CODE) {
    sessionStorage.setItem('staffAuth', 'true');
    sessionStorage.setItem('staffRole', 'barista');
    window.location.href = 'barista.html';
    return;
  }

  if (code === ADMIN_CODE) {
    sessionStorage.setItem('staffAuth', 'true');
    sessionStorage.setItem('staffRole', 'admin');
    window.location.href = 'admin.html';
    return;
  }

  showError('Неверный код доступа.');
  loginForm.code.value = '';
  loginForm.code.focus();
});
