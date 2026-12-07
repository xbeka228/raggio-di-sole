import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const categories = [
  { slug: 'men', name: 'Мужское', nameKk: 'Ерлерге' },
  { slug: 'women', name: 'Женское', nameKk: 'Әйелдерге' },
  { slug: 'kids', name: 'Детское', nameKk: 'Балаларға' },
  { slug: 'accessories', name: 'Аксессуары', nameKk: 'Аксессуарлар' },
];

// Marcelo Miracles продаёт в рублях; перевод в тенге по курсу ~5,3 ₸ за 1 ₽ (округление до 100 ₸)
const RUB_KZT = 5.3;
const rub = (r: number) => Math.round((r * RUB_KZT) / 100) * 100;
const CLOTHES = ['S', 'M', 'L', 'XL'];
const WOMEN = ['XS', 'S', 'M', 'L', 'XL'];
const KIDS = ['104', '116', '128', '140'];
const ACC = ['ONE'];

// [категория, name, nameKk, brand, price, discount, colors, sizes]
type P = [string, string, string, string, number, number, string[], string[], string[]?]; // 9-й элемент — свои фото (иначе /images/products/pNN-k.jpg)
const products: P[] = [
  ['men', 'Футболка SCORES OG LOGO TEE', 'SCORES OG LOGO TEE футболкасы', 'Marcelo Miracles', rub(4500), 0, ['Чёрный'], CLOTHES, ['/images/men/tee-1.jpg', '/images/men/tee-2.jpg']],
  ['men', 'Худи REVERSIBLE FUR ZIP', 'REVERSIBLE FUR ZIP худиі', 'Marcelo Miracles', rub(17000), 12, ['Серый'], CLOTHES, ['/images/men/fur-1.jpg', '/images/men/fur-2.jpg']],
  ['men', 'Худи RECETTE', 'RECETTE худиі', 'Marcelo Miracles', rub(12500), 16, ['Чёрный'], CLOTHES, ['/images/men/recette-1.jpg']],
  ['men', 'Худи FADED ADDRESS LOGO', 'FADED ADDRESS LOGO худиі', 'Marcelo Miracles', rub(12000), 17, ['Бордовый'], CLOTHES, ['/images/men/faded-1.jpg']],
  ['men', 'Пуховик BASE PUFFER', 'BASE PUFFER пуховигі', 'Marcelo Miracles', rub(14999), 13, ['Чёрный'], CLOTHES, ['/images/men/775644-1.jpg', '/images/men/775644-2.jpg']],
  ['men', 'Пальто LA SEINE', 'LA SEINE пальтосы', 'Marcelo Miracles', rub(30000), 23, ['Чёрный'], CLOTHES, ['/images/men/710367-1.jpg', '/images/men/710367-2.jpg']],
  ['men', 'Бомбер SIBERIA', 'SIBERIA бомбері', 'Marcelo Miracles', rub(32000), 38, ['Чёрный'], CLOTHES, ['/images/men/710365-1.jpg', '/images/men/710365-2.jpg']],
  ['men', 'Худи на молнии ASYMMETRIC', 'ASYMMETRIC молниялы худи', 'Marcelo Miracles', rub(13000), 15, ['Чёрный'], CLOTHES, ['/images/men/706813-1.jpg', '/images/men/706813-2.jpg']],
  ['men', 'Рубашка PRINCE', 'PRINCE көйлегі', 'Marcelo Miracles', rub(12500), 16, ['Чёрный'], CLOTHES, ['/images/men/775761-1.jpg', '/images/men/775761-2.jpg']],
  ['men', 'Джинсы 27 CLUB DISTRESSED', '27 CLUB DISTRESSED джинсысы', 'Marcelo Miracles', rub(13500), 15, ['Синий'], CLOTHES, ['/images/men/710351-1.jpg', '/images/men/710351-2.jpg']],
  ['men', 'Лонгслив 75003 DOUBLE', '75003 DOUBLE лонгсливі', 'Marcelo Miracles', rub(7000), 14, ['Чёрный'], CLOTHES, ['/images/men/775753-1.jpg']],
  ['men', 'Лонгслив FW26 ADDRESS LOGO', 'FW26 ADDRESS LOGO лонгсливі', 'Marcelo Miracles', rub(6000), 17, ['Белый'], CLOTHES, ['/images/men/775760-1.jpg']],
  ['men', 'Футболка CHAMPAGNE', 'CHAMPAGNE футболкасы', 'Marcelo Miracles', rub(5000), 20, ['Чёрный'], CLOTHES, ['/images/men/775755-1.jpg']],
  ['men', 'Футболка FW26 ADDRESS LOGO', 'FW26 ADDRESS LOGO футболкасы', 'Marcelo Miracles', rub(5000), 20, ['Серый'], CLOTHES, ['/images/men/775757-1.jpg', '/images/men/775757-2.jpg']],
  ['men', 'Худи ПАРИЖ', 'ПАРИЖ худиі', 'Marcelo Miracles', rub(11000), 0, ['Чёрный'], CLOTHES, ['/images/men/775716-1.jpg']],
  ['men', 'Футболка ПАРИЖ', 'ПАРИЖ футболкасы', 'Marcelo Miracles', rub(4500), 0, ['Чёрный'], CLOTHES, ['/images/men/707695-1.jpg']],
  ['women', 'Свитер с застёжкой-молнией', 'Молниялы свитер', 'Zara', 20990, 0, ['Красный'], WOMEN, ['/images/women/09598009-1.jpg']],
  ['women', 'Куртка-бомбер с капюшоном', 'Қапюшонды бомбер күртеше', 'Zara', 17990, 0, ['Чёрный'], WOMEN, ['/images/women/08372241-1.jpg']],
  ['women', 'Стёганый анорак с капюшоном', 'Қапюшонды стеганый анорак', 'Zara', 28990, 0, ['Чёрный'], WOMEN, ['/images/women/03046234-1.jpg']],
  ['women', 'Длинный анорак с наполнителем из пуха и пера', 'Түбіт толтырғышты ұзын анорак', 'Zara', 49990, 0, ['Коричневый'], WOMEN, ['/images/women/03046246-1.jpg']],
  ['women', 'Прорезиненный ветрозащитный анорак', 'Желден қорғайтын резеңкеленген анорак', 'Zara', 42990, 0, ['Чёрный'], WOMEN, ['/images/women/03046235-1.jpg']],
  ['women', 'Стёганый анорак Water Repellent', 'Суды өткізбейтін стеганый анорак', 'Zara', 35990, 0, ['Синий'], WOMEN, ['/images/women/03046238-1.jpg']],
  ['women', 'Стёганый анорак с узором «косы»', 'Өрме өрнекті стеганый анорак', 'Zara', 49990, 0, ['Белый'], WOMEN, ['/images/women/06318223-1.jpg']],
  ['women', 'Джинсы TRF loose fit с блёстками', 'Жылтырақты TRF loose fit джинсы', 'Zara', 42990, 0, ['Синий'], WOMEN, ['/images/women/04730010-1.jpg']],
  ['women', 'Куртка из искусственного меха ZW Collection', 'Жасанды жүн күртеше ZW Collection', 'Zara', 42990, 0, ['Белый'], WOMEN, ['/images/women/04369243-1.jpg']],
  ['women', 'Трикотажный топ на запахе', 'Тоқыма топ', 'Zara', 15990, 0, ['Зелёный'], WOMEN, ['/images/women/02142228-1.jpg']],
  ['kids', 'Куртка Futurino', 'Futurino күртеше', 'Futurino', 12999, 30, ['Жёлтый'], ['98','104','110','116'], ['/images/kids/6648429-1.jpg','/images/kids/6648429-2.jpg','/images/kids/6648429-3.jpg']],
  ['kids', 'Куртка Futurino', 'Futurino күртеше', 'Futurino', 17999, 30, ['Зелёный'], ['104','110','116','122'], ['/images/kids/6652320-1.jpg','/images/kids/6652320-2.jpg','/images/kids/6652320-3.jpg']],
  ['kids', 'Комбинезон Futurino', 'Futurino комбинезон', 'Futurino', 23999, 0, ['Синий'], ['98','110','116','122'], ['/images/kids/7076282-1.jpg','/images/kids/7076282-2.jpg','/images/kids/7076282-3.jpg']],
  ['kids', 'Футболка Futurino', 'Futurino футболка', 'Futurino', 2393, 29, ['Жёлтый'], ['92','98','104','110','116','122'], ['/images/kids/6635360-1.jpg','/images/kids/6635360-2.jpg','/images/kids/6635360-3.jpg']],
  ['kids', 'Футболка Futurino', 'Futurino футболка', 'Futurino', 3999, 30, ['Чёрный'], ['128','134','140','146','152','158','164'], ['/images/kids/6563125-1.jpg','/images/kids/6563125-2.jpg','/images/kids/6563125-3.jpg']],
  ['kids', 'Платье Futurino', 'Futurino көйлек', 'Futurino', 10999, 30, ['Розовый'], ['98','104','110','116','122'], ['/images/kids/6669941-1.jpg','/images/kids/6669941-2.jpg','/images/kids/6669941-3.jpg']],
  ['kids', 'Платье Futurino', 'Futurino көйлек', 'Futurino', 7535, 31, ['Коричневый'], ['98','104','110','116','122'], ['/images/kids/6669936-1.jpg','/images/kids/6669936-2.jpg','/images/kids/6669936-3.jpg']],
  ['kids', 'Толстовка Jomoto', 'Jomoto толстовка', 'Jomoto', 8999, 30, ['Чёрный'], ['128','134','140','146','152','158'], ['/images/kids/6733102-2.jpg','/images/kids/6733102-3.jpg']],
  ['kids', 'Толстовка Futurino', 'Futurino толстовка', 'Futurino', 6999, 0, ['Серый'], ['92','98','104','110','122'], ['/images/kids/7089416-1.jpg','/images/kids/7089416-2.jpg','/images/kids/7089416-3.jpg']],
  ['kids', 'Брюки Futurino', 'Futurino шалбар', 'Futurino', 11998, 70, ['Чёрный'], ['128','134','140','146','152','158','164'], ['/images/kids/6669955-1.jpg','/images/kids/6669955-2.jpg','/images/kids/6669955-3.jpg']],
  ['kids', 'Брюки Futurino', 'Futurino шалбар', 'Futurino', 8999, 30, ['Белый'], ['98','104','110','116','122'], ['/images/kids/6657456-1.jpg','/images/kids/6657456-2.jpg','/images/kids/6657456-3.jpg']],
  ['accessories', 'Кепка бейсболка', 'Бейсболка', 'Urban Line', 5900, 0, ['Чёрный', 'Белый'], ACC],
  ['accessories', 'Шарф шерстяной', 'Жүн шарф', 'Nord', 8900, 20, ['Серый', 'Красный'], ACC],
  ['accessories', 'Ремень кожаный', 'Былғары белбеу', 'Denim Co', 9900, 0, ['Чёрный', 'Бежевый'], ACC],
  ['accessories', 'Рюкзак городской', 'Қалалық рюкзак', 'Urban Line', 22900, 10, ['Чёрный', 'Зелёный'], ACC],
  ['accessories', 'Сумка шоппер', 'Шоппер сөмке', 'Elle Moda', 12900, 0, ['Бежевый', 'Чёрный'], ACC],
  ['accessories', 'Солнцезащитные очки', 'Күннен қорғайтын көзілдірік', 'Elle Moda', 13900, 25, ['Чёрный'], ACC],
];

// Реальные фото лежат в client/public/images/products (p01-1.jpg, p01-2.jpg …); число фото на товар:
// Детские товары — свои фото (9-й элемент). Для остальных номер файла pNN считается по старой нумерации (до замены детских).
const photoCounts = [1, 2, 2, 2, 1, 2, 2, 1, 2, 1, 2, 2, 1, 2, 2, 2, 2, 2, 1, 1, 2, 2, 2, 1];
const photos = (i: number) => {
  const own = products[i][8];
  if (own) return JSON.stringify(own);
  const accStart = products.findIndex((p) => p[0] === 'accessories');
  const legacy = 18 + i - accStart; // аксессуары: старые фото p19…p24
  return JSON.stringify(Array.from({ length: photoCounts[legacy] }, (_, n) => `/images/products/p${String(legacy + 1).padStart(2, '0')}-${n + 1}.jpg`));
};
async function main() {
  // На Render сид запускается при каждом старте: если товары уже есть — ничего не трогаем
  if (process.env.SEED_IF_EMPTY === '1' && (await prisma.product.count()) > 0) return console.log('Seed пропущен: данные уже есть');
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
  await prisma.$executeRawUnsafe('DELETE FROM sqlite_sequence'); // id снова начинаются с 1

  const admin = await prisma.user.create({
    data: { email: 'admin@shop.kz', name: 'Администратор', phone: '+77001112233', role: 'admin', cardBrand: 'Visa', cardLast4: '4242', passwordHash: await bcrypt.hash('admin123', 10) },
  });
  const user = await prisma.user.create({
    data: { email: 'user@shop.kz', name: 'Айдар Тестов', phone: '+77005556677', role: 'user', cardBrand: 'Mastercard', cardLast4: '5555', passwordHash: await bcrypt.hash('user123', 10) },
  });

  const catIds: Record<string, number> = {};
  for (const c of categories) catIds[c.slug] = (await prisma.category.create({ data: c })).id;

  const ids: number[] = [];
  for (let i = 0; i < products.length; i++) {
    const [cat, name, nameKk, brand, price, discount, colors, sizes] = products[i];
    const created = await prisma.product.create({
      data: {
        name, nameKk, brand, price, discountPercent: discount,
        description: `${name} от бренда ${brand}. Качественные материалы, удобная посадка, подходит на каждый день.`,
        descriptionKk: `${brand} брендінің «${nameKk}» бұйымы. Сапалы материал, ыңғайлы пішін, күнделікті киімге лайық.`,
        images: photos(i),
        soldCount: Math.floor(Math.random() * 120),
        categoryId: catIds[cat],
        createdAt: new Date(Date.now() - i * 2 * 86400000),
        variants: {
          create: colors.flatMap((color) => sizes.map((size) => ({ size, color, stock: Math.floor(Math.random() * 12) }))),
        },
      },
    });
    ids.push(created.id);
  }

  const samples: [number, number, string][] = [
    [5, 5, 'Отличное качество, ткань приятная, сидит идеально.'], [4, 4, 'Хорошая вещь за свои деньги, размер соответствует.'],
    [5, 5, 'Беру уже второй раз. Рекомендую!'], [3, 4, 'Немного великовато, но материал хороший.'],
  ];
  for (let i = 0; i < ids.length; i += 2) {
    const [, rating, text] = samples[(i / 2) % samples.length];
    await prisma.review.create({ data: { productId: ids[i], userId: user.id, rating, text } });
    if (i % 4 === 0) await prisma.review.create({ data: { productId: ids[i], userId: admin.id, rating: 5, text: 'Очень доволен покупкой, быстрая доставка.' } });
  }
  console.log(`Seed OK: ${categories.length} категории, ${products.length} товаров`);
}

main().finally(() => prisma.$disconnect());
