async function updateUserOrThrow(userId, fields) {
  const { data, error } = await db
    .from('users')
    .update(fields)
    .eq('id', userId)
    .select('id, name, balance, discount_active, discount_percent, streak_count, last_visit_date');

  if (error) {
    if (error.code === 'PGRST116' || error.message.includes('0 rows')) {
      throw new Error(
        'Обновление заблокировано. Выполните sql/fix-barista-update.sql в Supabase SQL Editor.'
      );
    }

    if (error.message.includes('discount_active')) {
      throw new Error(
        'В таблице users нет колонки discount_active. Выполните sql/fix-users-table.sql в Supabase.'
      );
    }

    throw new Error(error.message);
  }

  if (!data || data.length === 0) {
    throw new Error(
      'Пользователь не обновлён (0 строк). Выполните sql/fix-barista-update.sql в Supabase SQL Editor.'
    );
  }

  return data[0];
}

function isDiscountActive(user) {
  if (!user) {
    return false;
  }

  const flag = user.discount_active;
  const isActive = flag === true || flag === 'true' || flag === 't' || flag === 1;
  const percent = Number(user.discount_percent) || 0;

  return isActive && percent > 0;
}

function setBaristaDiscountFlag(isActive) {
  if (isActive) {
    sessionStorage.setItem('baristaDiscountActive', 'true');
  } else {
    sessionStorage.removeItem('baristaDiscountActive');
  }
}

function applyBaristaDiscountFlag(user) {
  if (!user) {
    return user;
  }

  if (sessionStorage.getItem('baristaDiscountActive') === 'true') {
    return { ...user, discount_active: true };
  }

  return user;
}
