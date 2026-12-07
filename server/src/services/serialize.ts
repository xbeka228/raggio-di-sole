import { Prisma } from '@prisma/client';

export const productInclude = { category: true, variants: { orderBy: { id: 'asc' } }, reviews: { select: { rating: true } } } satisfies Prisma.ProductInclude;
type P = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export function serializeProduct(p: P) {
  const finalPrice = Math.round(p.price * (100 - p.discountPercent) / 100);
  return {
    id: p.id, name: p.name, nameKk: p.nameKk, description: p.description, descriptionKk: p.descriptionKk,
    brand: p.brand, price: finalPrice, oldPrice: p.discountPercent > 0 ? p.price : null,
    basePrice: p.price, discountPercent: p.discountPercent,
    images: JSON.parse(p.images) as string[], soldCount: p.soldCount, createdAt: p.createdAt,
    category: p.category, variants: p.variants,
    inStock: p.variants.some((v) => v.stock > 0),
    reviewsCount: p.reviews.length,
    rating: p.reviews.length ? Math.round((p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length) * 10) / 10 : 0,
  };
}
export const finalPrice = (price: number, discount: number) => Math.round(price * (100 - discount) / 100);
