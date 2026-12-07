import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errors';
import { productInclude, serializeProduct } from './serialize';

const list = (v: unknown) => (typeof v === 'string' && v ? v.split(',').filter(Boolean) : []);

// Фильтры по полям БД выполняются в SQL. Поиск, цена со скидкой, сортировка и
// пагинация — в памяти (для SQLite: contains не регистронезависим для кириллицы).
export async function listProducts(q: Record<string, unknown>) {
  const sizes = list(q.size), colors = list(q.color), brands = list(q.brand);
  const where: Prisma.ProductWhereInput = {};
  const ids = list(q.ids).map(Number).filter(Number.isInteger);
  if (q.ids !== undefined) where.id = { in: ids };
  if (q.category) where.category = { slug: String(q.category) };
  if (brands.length) where.brand = { in: brands };
  if (sizes.length || colors.length)
    where.variants = { some: { ...(sizes.length && { size: { in: sizes } }), ...(colors.length && { color: { in: colors } }) } };

  let items = (await prisma.product.findMany({ where, include: productInclude })).map(serializeProduct);

  const search = String(q.q ?? '').trim().toLowerCase();
  if (search) items = items.filter((p) => [p.name, p.nameKk, p.brand].some((s) => s.toLowerCase().includes(search)));
  const min = Number(q.minPrice), max = Number(q.maxPrice);
  if (q.minPrice && !isNaN(min)) items = items.filter((p) => p.price >= min);
  if (q.maxPrice && !isNaN(max)) items = items.filter((p) => p.price <= max);
  if (q.discount === '1') items = items.filter((p) => p.discountPercent > 0);

  const sorters: Record<string, (a: typeof items[0], b: typeof items[0]) => number> = {
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    popular: (a, b) => b.soldCount - a.soldCount,
    new: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
  };
  items.sort(sorters[String(q.sort)] ?? sorters.new);

  const limit = Math.min(Math.max(Number(q.limit) || 12, 1), 60);
  const total = items.length;
  const pages = Math.max(Math.ceil(total / limit), 1);
  const page = Math.min(Math.max(Number(q.page) || 1, 1), pages);
  return { items: items.slice((page - 1) * limit, page * limit), total, page, pages, limit };
}

export async function getProduct(id: number) {
  const p = await prisma.product.findUnique({ where: { id }, include: productInclude });
  if (!p) throw new HttpError(404, 'Товар не найден');
  return serializeProduct(p);
}

export async function filterMeta() {
  const [products, variants] = await Promise.all([
    prisma.product.findMany({ select: { brand: true, price: true, discountPercent: true } }),
    prisma.productVariant.findMany({ select: { size: true, color: true }, distinct: ['size', 'color'] }),
  ]);
  const prices = products.map((p) => Math.round(p.price * (100 - p.discountPercent) / 100));
  return {
    brands: [...new Set(products.map((p) => p.brand))].sort(),
    sizes: [...new Set(variants.map((v) => v.size))],
    colors: [...new Set(variants.map((v) => v.color))].sort(),
    minPrice: Math.min(...prices, 0), maxPrice: Math.max(...prices, 0),
  };
}

export const listCategories = () => prisma.category.findMany({ orderBy: { id: 'asc' } });
