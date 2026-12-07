import { z } from 'zod';
import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errors';
import { orderSchema } from '../validators';
import { finalPrice } from './serialize';

export async function createOrder(userId: number, input: z.infer<typeof orderSchema>) {
  return prisma.$transaction(async (tx) => {
    const cart = await tx.cartItem.findMany({ where: { userId }, include: { variant: { include: { product: true } } } });
    if (!cart.length) throw new HttpError(400, 'Корзина пуста');

    for (const c of cart) {
      if (c.quantity > c.variant.stock)
        throw new HttpError(400, `«${c.variant.product.name}» (${c.variant.size}, ${c.variant.color}): на складе только ${c.variant.stock} шт.`);
    }
    const items = cart.map((c) => ({
      variantId: c.variantId, productId: c.variant.productId, productName: c.variant.product.name,
      image: JSON.parse(c.variant.product.images)[0] ?? '', size: c.variant.size, color: c.variant.color,
      price: finalPrice(c.variant.product.price, c.variant.product.discountPercent), quantity: c.quantity,
    }));
    const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

    const order = await tx.order.create({
      data: { userId, name: input.name, phone: input.phone, address: `${input.region}, ${input.address}`, paymentMethod: input.paymentMethod, total, items: { create: items } },
      include: { items: true },
    });
    for (const c of cart) {
      await tx.productVariant.update({ where: { id: c.variantId }, data: { stock: { decrement: c.quantity } } });
      await tx.product.update({ where: { id: c.variant.productId }, data: { soldCount: { increment: c.quantity } } });
    }
    await tx.cartItem.deleteMany({ where: { userId } });
    return order;
  });
}

export const myOrders = (userId: number) =>
  prisma.order.findMany({ where: { userId }, include: { items: true }, orderBy: { createdAt: 'desc' } });
