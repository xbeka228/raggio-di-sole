import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errors';
import { finalPrice } from './serialize';

const include = { variant: { include: { product: true } } } as const;

function line(variantId: number, quantity: number, v: { size: string; color: string; stock: number; product: { id: number; name: string; nameKk: string; price: number; discountPercent: number; images: string } }) {
  return {
    variantId, quantity, size: v.size, color: v.color, stock: v.stock,
    productId: v.product.id, name: v.product.name, nameKk: v.product.nameKk,
    image: JSON.parse(v.product.images)[0] ?? '',
    price: finalPrice(v.product.price, v.product.discountPercent),
  };
}

export async function getCart(userId: number) {
  const rows = await prisma.cartItem.findMany({ where: { userId }, include, orderBy: { id: 'asc' } });
  return rows.map((r) => line(r.variantId, r.quantity, r.variant));
}

// Подробные данные для гостевой корзины (в localStorage хранятся только variantId + quantity)
export async function resolve(items: { variantId: number; quantity: number }[]) {
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: items.map((i) => i.variantId) } }, include: { product: true },
  });
  return items.flatMap((i) => {
    const v = variants.find((x) => x.id === i.variantId);
    return v ? [line(v.id, i.quantity, v)] : [];
  });
}

async function checkVariant(variantId: number) {
  const v = await prisma.productVariant.findUnique({ where: { id: variantId } });
  if (!v) throw new HttpError(404, 'Вариант товара не найден');
  return v;
}

export async function addItem(userId: number, variantId: number, quantity: number) {
  const v = await checkVariant(variantId);
  const existing = await prisma.cartItem.findUnique({ where: { userId_variantId: { userId, variantId } } });
  const next = (existing?.quantity ?? 0) + quantity;
  if (next > v.stock) throw new HttpError(400, `На складе доступно только ${v.stock} шт.`);
  await prisma.cartItem.upsert({
    where: { userId_variantId: { userId, variantId } },
    update: { quantity: next }, create: { userId, variantId, quantity },
  });
  return getCart(userId);
}

export async function setQuantity(userId: number, variantId: number, quantity: number) {
  const v = await checkVariant(variantId);
  if (quantity > v.stock) throw new HttpError(400, `На складе доступно только ${v.stock} шт.`);
  await prisma.cartItem.update({ where: { userId_variantId: { userId, variantId } }, data: { quantity } });
  return getCart(userId);
}

export async function removeItem(userId: number, variantId: number) {
  await prisma.cartItem.deleteMany({ where: { userId, variantId } });
  return getCart(userId);
}

// Слияние гостевой корзины с серверной при входе
export async function merge(userId: number, items: { variantId: number; quantity: number }[]) {
  for (const it of items) {
    const v = await prisma.productVariant.findUnique({ where: { id: it.variantId } });
    if (!v || v.stock < 1) continue;
    const existing = await prisma.cartItem.findUnique({ where: { userId_variantId: { userId, variantId: it.variantId } } });
    const qty = Math.min((existing?.quantity ?? 0) + it.quantity, v.stock);
    await prisma.cartItem.upsert({
      where: { userId_variantId: { userId, variantId: it.variantId } },
      update: { quantity: qty }, create: { userId, variantId: it.variantId, quantity: qty },
    });
  }
  return getCart(userId);
}
