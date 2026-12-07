import { z } from 'zod';
import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errors';
import { reviewSchema } from '../validators';

const shape = (r: { id: number; rating: number; text: string; createdAt: Date; userId: number; user: { name: string } }) =>
  ({ id: r.id, rating: r.rating, text: r.text, createdAt: r.createdAt, userId: r.userId, author: r.user.name.split(' ')[0] });

export async function list(productId: number) {
  const rows = await prisma.review.findMany({ where: { productId }, include: { user: { select: { name: true } } }, orderBy: { createdAt: 'desc' } });
  return rows.map(shape);
}

// Один отзыв от пользователя на товар: повторная отправка обновляет прежний
export async function upsert(userId: number, productId: number, input: z.infer<typeof reviewSchema>) {
  if (!(await prisma.product.findUnique({ where: { id: productId } }))) throw new HttpError(404, 'Товар не найден');
  const r = await prisma.review.upsert({
    where: { productId_userId: { productId, userId } },
    update: input, create: { ...input, productId, userId },
    include: { user: { select: { name: true } } },
  });
  return shape(r);
}

export async function remove(id: number, user: { id: number; role: string }) {
  const r = await prisma.review.findUnique({ where: { id } });
  if (!r) throw new HttpError(404, 'Отзыв не найден');
  if (r.userId !== user.id && user.role !== 'admin') throw new HttpError(403, 'Можно удалить только свой отзыв');
  await prisma.review.delete({ where: { id } });
}
