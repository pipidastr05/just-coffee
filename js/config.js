// Ключ из Supabase: Project Settings → API → anon public (JWT, начинается с eyJ...)
// Для скорости предпочтительнее JWT anon key, а не publishable (sb_publishable_...)
const SUPABASE_URL = 'https://aiiqecckuhvnlzsbfxei.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_wFJ36DkPSyHId8dp2GBmQw_pfCt6Uk9';
// Коды доступа для сотрудников (смените перед сдачей заказчику)
const BARISTA_CODE = '4824';
const ADMIN_CODE = '9101';