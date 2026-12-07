import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errors';
import { signToken } from '../middleware/auth';
import { loginSchema, profileSchema, registerSchema } from '../validators';

type U = { id: number; email: string; name: string; phone: string; role: string; cardBrand: string | null; cardLast4: string | null };
const publicUser = (u: U) => ({ id: u.id, email: u.email, name: u.name, phone: u.phone, role: u.role, cardBrand: u.cardBrand, cardLast4: u.cardLast4 });

// Из номера карты сохраняем только бренд и последние 4 цифры (PCI: полный PAN и CVV не храним)
function cardInfo(number: string) {
  const brand = /^4/.test(number) ? "Visa" : /^(5[1-5]|2[2-7])/.test(number) ? "Mastercard" : /^(34|37)/.test(number) ? "Amex" : "Card";
  return { cardBrand: brand, cardLast4: number.slice(-4) };
}

export async function register(input: z.infer<typeof registerSchema>) {
  if (await prisma.user.findUnique({ where: { email: input.email } }))
    throw new HttpError(409, 'Пользователь с таким email уже существует', { email: 'Email уже занят' });
  const user = await prisma.user.create({
    data: { email: input.email, name: input.name, phone: input.phone, ...cardInfo(input.cardNumber), passwordHash: await bcrypt.hash(input.password, 10) },
  });
  return { token: signToken({ id: user.id, role: user.role }), user: publicUser(user) };
}

export async function login(input: z.infer<typeof loginSchema>) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash)))
    throw new HttpError(401, 'Неверный email или пароль');
  return { token: signToken({ id: user.id, role: user.role }), user: publicUser(user) };
}

export async function me(id: number) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(401, 'Пользователь не найден');
  return publicUser(user);
}

export async function updateProfile(id: number, input: z.infer<typeof profileSchema>) {
  return publicUser(await prisma.user.update({ where: { id }, data: { name: input.name, phone: input.phone, ...(input.cardNumber ? cardInfo(input.cardNumber) : {}) } }));
}
