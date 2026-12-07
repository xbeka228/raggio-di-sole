import { z } from 'zod';
import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errors';
import { categorySchema, productSchema } from '../validators';

type ProductInput = z.infer<typeof productSchema>;
const productData = ({ variants, images, ...rest }: ProductInput) => ({ ...rest, price: rest.price, images: JSON.stringify(images) });

export async function createProduct(input: ProductInput) {
  return prisma.product.create({ data: { ...productData(input), variants: { create: input.variants } } });
}

export async function updateProduct(id: number, input: ProductInput) {
  if (!(await prisma.product.findUnique({ where: { id } }))) throw new HttpError(404, 'Товар не найден');
  // Варианты пересоздаются; ссылки из заказов обнуляются (OrderItem хранит снимок данных)
  return prisma.$transaction(async (tx) => {
    await tx.cartItem.deleteMany({ where: { variant: { productId: id } } });
    await tx.productVariant.deleteMany({ where: { productId: id } });
    return tx.product.update({ where: { id }, data: { ...productData(input), variants: { create: input.variants } } });
  });
}

export async function deleteProduct(id: number) {
  await prisma.product.delete({ where: { id } }).catch(() => { throw new HttpError(404, 'Товар не найден'); });
}

export const createCategory = async (input: z.infer<typeof categorySchema>) => {
  if (await prisma.category.findUnique({ where: { slug: input.slug } }))
    throw new HttpError(409, 'Такой slug уже есть', { slug: 'Slug уже используется' });
  return prisma.category.create({ data: input });
};
export const updateCategory = async (id: number, input: z.infer<typeof categorySchema>) => {
  const clash = await prisma.category.findUnique({ where: { slug: input.slug } });
  if (clash && clash.id !== id) throw new HttpError(409, 'Такой slug уже есть', { slug: 'Slug уже используется' });
  return prisma.category.update({ where: { id }, data: input });
};
export async function deleteCategory(id: number) {
  if (await prisma.product.count({ where: { categoryId: id } }))
    throw new HttpError(400, 'Нельзя удалить категорию, в которой есть товары');
  await prisma.category.delete({ where: { id } });
}

export const allOrders = () =>
  prisma.order.findMany({ include: { items: true, user: { select: { email: true } } }, orderBy: { createdAt: 'desc' } });

export async function setOrderStatus(id: number, status: string) {
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) throw new HttpError(404, 'Заказ не найден');
  // При отмене возвращаем товар на склад (один раз)
  if (status === 'cancelled' && order.status !== 'cancelled') {
    for (const i of order.items) if (i.variantId)
      await prisma.productVariant.update({ where: { id: i.variantId }, data: { stock: { increment: i.quantity } } });
  }
  if (order.status === 'cancelled' && status !== 'cancelled')
    throw new HttpError(400, 'Отменённый заказ нельзя вернуть в работу');
  return prisma.order.update({ where: { id }, data: { status } });
}

export async function stats() {
  const [orders, revenue, grouped] = await Promise.all([
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { total: true }, where: { status: { not: 'cancelled' } } }),
    prisma.orderItem.groupBy({ by: ['productId', 'productName'], _sum: { quantity: true }, orderBy: { _sum: { quantity: 'desc' } }, take: 5,
      where: { order: { status: { not: 'cancelled' } } } }),
  ]);
  return {
    orders, revenue: revenue._sum.total ?? 0,
    popular: grouped.map((g) => ({ productId: g.productId, name: g.productName, sold: g._sum.quantity ?? 0 })),
    products: await prisma.product.count(), users: await prisma.user.count(),
  };
}
