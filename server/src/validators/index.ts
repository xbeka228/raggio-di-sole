import { z } from 'zod';

const REQ = { error: 'Обязательное поле' };
// Телефон КЗ: +7 и 10 цифр, национальная часть начинается с 7; сохраняется в виде +7 (7XX) XXX-XX-XX
const phone = z.string(REQ).trim()
  .transform((s) => { let d = s.replace(/\D/g, ''); if (d.length === 11 && (d[0] === '8' || d[0] === '7')) d = d.slice(1); return d; })
  .refine((d) => /^7\d{9}$/.test(d), 'Введите номер в формате +7 (7XX) XXX-XX-XX')
  .transform((d) => `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}`);

const luhn = (n: string) => {
  let sum = 0, alt = false;
  for (let i = n.length - 1; i >= 0; i--) { let d = +n[i]; if (alt) { d *= 2; if (d > 9) d -= 9; } sum += d; alt = !alt; }
  return sum % 10 === 0;
};
export const cardNumber = z.string(REQ).transform((s) => s.replace(/[\s-]/g, ''))
  .refine((s) => /^\d{16}$/.test(s) && luhn(s), 'Номер карты — 16 цифр');
export const cardExpiry = z.string(REQ).trim().refine((s) => {
  const m = /^(\d{2})\/(\d{2})$/.exec(s);
  if (!m) return false;
  const mm = +m[1], yy = 2000 + +m[2], now = new Date();
  return mm >= 1 && mm <= 12 && (yy > now.getFullYear() || (yy === now.getFullYear() && mm >= now.getMonth() + 1));
}, "Срок действия карты: ММ/ГГ, карта не должна быть просрочена");

export const registerSchema = z.object({
  name: z.string(REQ).trim().min(2, "Имя — минимум 2 символа"),
  email: z.string(REQ).trim().toLowerCase().email("Некорректный email"),
  password: z.string(REQ).min(6, "Пароль — минимум 6 символов"),
  phone,
  cardNumber,
  cardExpiry,
});
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  password: z.string().min(1, 'Введите пароль'),
});
export const profileSchema = z.object({
  name: z.string(REQ).trim().min(2, "Имя — минимум 2 символа"),
  phone,
  cardNumber: cardNumber.optional().or(z.literal("")),
  cardExpiry: cardExpiry.optional().or(z.literal("")),
}).refine((d) => !d.cardNumber || !!d.cardExpiry, { path: ["cardExpiry"], message: "Укажите срок действия карты" });

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Поставьте оценку").max(5, "Оценка 1–5"),
  text: z.string().trim().min(5, "Отзыв — минимум 5 символов").max(1000, "Отзыв — максимум 1000 символов"),
});

export const cartItemSchema = z.object({
  variantId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1, 'Минимум 1').max(99),
});
export const cartMergeSchema = z.object({ items: z.array(cartItemSchema).max(100) });
export const quantitySchema = z.object({ quantity: z.coerce.number().int().min(1).max(99) });

export const REGIONS = ["г. Астана","г. Алматы","г. Шымкент","Абайская область","Акмолинская область","Актюбинская область","Алматинская область","Атырауская область","Восточно-Казахстанская область","Жамбылская область","Жетысуская область","Западно-Казахстанская область","Карагандинская область","Костанайская область","Кызылординская область","Мангистауская область","Павлодарская область","Северо-Казахстанская область","Туркестанская область","Улытауская область"] as const;
export const orderSchema = z.object({
  name: z.string().trim().min(2, 'Укажите имя'),
  phone,
  region: z.enum(REGIONS, { message: 'Выберите город или область' }),
  address: z.string().trim().min(5, 'Укажите адрес: улица, дом, квартира'),
  paymentMethod: z.enum(['cod', 'online'], { message: 'Выберите способ оплаты' }),
});

export const ORDER_STATUSES = ['new', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
export const statusSchema = z.object({ status: z.enum(ORDER_STATUSES, { message: 'Недопустимый статус' }) });

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Название (RU) обязательно'),
  nameKk: z.string().trim().min(2, 'Название (KZ) обязательно'),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/, 'Slug: латиница, цифры и дефис'),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Название (RU) обязательно'),
  nameKk: z.string().trim().min(2, 'Название (KZ) обязательно'),
  description: z.string().trim().min(5, 'Описание (RU) обязательно'),
  descriptionKk: z.string().trim().min(5, 'Описание (KZ) обязательно'),
  price: z.coerce.number().int().min(1, 'Цена должна быть больше 0'),
  discountPercent: z.coerce.number().int().min(0).max(90, 'Скидка 0–90%'),
  brand: z.string().trim().min(1, 'Укажите бренд'),
  categoryId: z.coerce.number().int().positive('Выберите категорию'),
  images: z.array(z.string().trim().url('Некорректная ссылка на фото')).min(1, 'Добавьте хотя бы одно фото'),
  variants: z.array(z.object({
    size: z.string().trim().min(1, 'Размер'),
    color: z.string().trim().min(1, 'Цвет'),
    stock: z.coerce.number().int().min(0, 'Остаток ≥ 0'),
  })).min(1, 'Добавьте хотя бы один вариант (размер/цвет)'),
});
