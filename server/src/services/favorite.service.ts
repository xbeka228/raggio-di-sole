import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errors';
import { productInclude, serializeProduct } from './serialize';

export async function list(userId: number) {
  const rows = await prisma.favorite.findMany({ where: { userId }, include: { product: { include: productInclude } } });
  return rows.map((r) => serializeProduct(r.product));
}

export async function add(userId: number, productId: number) {
  if (!(await prisma.product.findUnique({ where: { id: productId } }))) throw new HttpError(404, 'Товар не найден');
  await prisma.favorite.upsert({ where: { userId_productId: { userId, productId } }, update: {}, create: { userId, productId } });
}

export const remove = (userId: number, productId: number) =>
  prisma.favorite.deleteMany({ where: { userId, productId } });
