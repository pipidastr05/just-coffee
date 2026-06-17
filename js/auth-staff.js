function requireStaffRole(role) {
  const isAuthed = sessionStorage.getItem('staffAuth') === 'true';
  const currentRole = sessionStorage.getItem('staffRole');

  if (!isAuthed || currentRole !== role) {
    window.location.href = 'staff-login.html';
    return false;
  }

  return true;
}

function staffLogout() {
  sessionStorage.removeItem('staffAuth');
  sessionStorage.removeItem('staffRole');
  window.location.href = 'staff-login.html';
}
