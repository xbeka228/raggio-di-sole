export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Цифры национальной части казахстанского номера (10 цифр после +7) */
const phoneDigits = (v: string) => {
  const raw = v.trim();
  let d = raw.startsWith('+7') ? raw.slice(2).replace(/\D/g, '') : raw.replace(/\D/g, '');
  // вставка «8777…» или «7777…» целиком — отбрасываем код страны
  if (!raw.startsWith('+7') && d.length === 11 && (d[0] === '7' || d[0] === '8')) d = d.slice(1);
  return d.slice(0, 10);
};
/** Маска: +7 (7XX) XXX-XX-XX */
export const formatPhone = (v: string) => {
  const d = phoneDigits(v);
  if (!d) return '';
  let out = `+7 (${d.slice(0, 3)}`;
  if (d.length > 3) out += `) ${d.slice(3, 6)}`; // скобка появляется только с 4-й цифрой, чтобы её можно было стереть
  if (d.length > 6) out += `-${d.slice(6, 8)}`;
  if (d.length > 8) out += `-${d.slice(8, 10)}`;
  return out;
};
/** Номера КЗ: +7 и 10 цифр, национальная часть начинается с 7 (70x, 71x, 72x … 78x) */
export const phoneOk = (v: string) => /^7\d{9}$/.test(phoneDigits(v));

export const luhnOk = (digits: string) => {
  let sum = 0, alt = false;
  for (let i = digits.length - 1; i >= 0; i--) { let d = +digits[i]; if (alt) { d *= 2; if (d > 9) d -= 9; } sum += d; alt = !alt; }
  return sum % 10 === 0;
};
/** Карта: ровно 16 цифр + проверка Луна */
export const cardOk = (v: string) => { const d = v.replace(/\D/g, ''); return d.length === 16 && luhnOk(d); };
export const expiryOk = (v: string) => {
  const m = /^(\d{2})\/(\d{2})$/.exec(v.trim());
  if (!m) return false;
  const mm = +m[1], yy = 2000 + +m[2], now = new Date();
  return mm >= 1 && mm <= 12 && (yy > now.getFullYear() || (yy === now.getFullYear() && mm >= now.getMonth() + 1));
};
/** «4242424242424242» -> «4242 4242 4242 4242» (максимум 16 цифр) */
export const formatCard = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
/** «1230» -> «12/30» */
export const formatExpiry = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
