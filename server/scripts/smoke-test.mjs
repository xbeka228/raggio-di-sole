const B = 'http://localhost:4100/api';
const call = async (path, { method = 'GET', body, token } = {}) => {
  const r = await fetch(B + path, { method, headers: { 'content-type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
  return { status: r.status, data: r.status === 204 ? null : await r.json() };
};
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL') + '  ' + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };

// регистрация нового пользователя
const email = `t${Date.now()}@test.kz`;
let r = await call('/auth/register', { method: 'POST', body: { name: 'Тест Тестов', email, password: 'secret1', phone: '+77001234567', cardNumber: '4242 4242 4242 4242', cardExpiry: '12/30' } });
ok('register 201', r.status === 201 && r.data.token);
ok('card stored as last4 only', r.data.user.cardLast4 === '4242' && !JSON.stringify(r.data).includes('4242424242424242'));
ok('register without card/phone 400', (await call('/auth/register', { method: 'POST', body: { name: 'Тест', email: 'x'+email, password: 'secret1' } })).status === 400);
ok('bad card (Luhn) 400', (await call('/auth/register', { method: 'POST', body: { name: 'Тест', email: 'y'+email, password: 'secret1', phone: '+77001234567', cardNumber: '4242 4242 4242 4241', cardExpiry: '12/30' } })).status === 400);
const dup = await call('/auth/register', { method: 'POST', body: { name: 'Тест', email, password: 'secret1', phone: '+77001234567', cardNumber: '4242 4242 4242 4242', cardExpiry: '12/30' } });
ok('duplicate email 409', dup.status === 409);
const bad = await call('/auth/login', { method: 'POST', body: { email, password: 'wrong' } });
ok('wrong password 401', bad.status === 401);
const T = r.data.token;

// гостевая корзина -> merge
const p = (await call('/products/3')).data; const v = p.variants.find((x) => x.stock >= 3);
const guest = await call('/cart/resolve', { method: 'POST', body: { items: [{ variantId: v.id, quantity: 2 }] } });
ok('guest resolve', guest.data[0]?.quantity === 2 && guest.data[0].name === p.name);
const merged = await call('/cart/merge', { method: 'POST', token: T, body: { items: [{ variantId: v.id, quantity: 2 }] } });
ok('merge guest cart', merged.data.length === 1 && merged.data[0].quantity === 2);
const over = await call(`/cart/items/${v.id}`, { method: 'PATCH', token: T, body: { quantity: v.stock + 1 } });
ok('qty over stock 400', over.status === 400, JSON.stringify(over.data));

// избранное
await call(`/favorites/3`, { method: 'PUT', token: T });
ok('favorite added', (await call('/favorites', { token: T })).data.some((x) => x.id === 3));
await call(`/favorites/3`, { method: 'DELETE', token: T });
ok('favorite removed', (await call('/favorites', { token: T })).data.length === 0);

// отзывы: только после входа
ok('review without login 401', (await call('/products/3/reviews', { method: 'POST', body: { rating: 5, text: 'Отлично' } })).status === 401);
const rv = await call('/products/3/reviews', { method: 'POST', token: T, body: { rating: 4, text: 'Хорошая вещь, рекомендую' } });
ok('review created', rv.status === 201);
ok('rating aggregated', (await call('/products/3')).data.reviewsCount >= 1);
ok('delete own review', (await call(`/reviews/${rv.data.id}`, { method: 'DELETE', token: T })).status === 204);

// заказ
const badOrder = await call('/orders', { method: 'POST', token: T, body: { name: '', phone: '1', address: '', paymentMethod: 'x' } });
ok('order validation 400', badOrder.status === 400 && Object.keys(badOrder.data.errors).length >= 3);
const badRegion = await call('/orders', { method: 'POST', token: T, body: { name: 'Тест', phone: '+77001234567', region: 'Марс', address: 'ул. Абая 1', paymentMethod: 'cod' } });
ok('invalid region rejected', badRegion.status === 400 && !!badRegion.data.errors?.region);
const stockBefore = (await call('/products/3')).data.variants.find((x) => x.id === v.id).stock;
const order = await call('/orders', { method: 'POST', token: T, body: { name: 'Тест Тестов', phone: '+77001234567', region: 'г. Алматы', address: 'пр. Абая 10', paymentMethod: 'online' } });
ok('order created', order.status === 201 && order.data.total === p.price * 2 && order.data.address === 'г. Алматы, пр. Абая 10', JSON.stringify(order.data));
const after = (await call('/products/3')).data.variants.find((x) => x.id === v.id).stock;
ok('stock decreased by 2', after === stockBefore - 2, `${stockBefore} -> ${after}`);
ok('cart cleared', (await call('/cart', { token: T })).data.length === 0);
ok('empty cart order 400', (await call('/orders', { method: 'POST', token: T, body: { name: 'Тест', phone: '+77001234567', region: 'г. Алматы', address: 'ул. Абая 1', paymentMethod: 'cod' } })).status === 400);
ok('orders history', (await call('/orders', { token: T })).data[0].items[0].productName === p.name);

// права
ok('user -> admin 403', (await call('/admin/orders', { token: T })).status === 403);
const A = (await call('/auth/login', { method: 'POST', body: { email: 'admin@shop.kz', password: 'admin123' } })).data.token;
ok('admin login', !!A);

// статус + возврат остатка при отмене
const st = await call(`/admin/orders/${order.data.id}/status`, { method: 'PATCH', token: A, body: { status: 'processing' } });
ok('status -> processing', st.data.status === 'processing');
await call(`/admin/orders/${order.data.id}/status`, { method: 'PATCH', token: A, body: { status: 'cancelled' } });
ok('cancel restocks', (await call('/products/3')).data.variants.find((x) => x.id === v.id).stock === stockBefore);
ok('invalid status 400', (await call(`/admin/orders/${order.data.id}/status`, { method: 'PATCH', token: A, body: { status: 'zzz' } })).status === 400);

// CRUD категории/товара
const cat = await call('/admin/categories', { method: 'POST', token: A, body: { name: 'Обувь', nameKk: 'Аяқ киім', slug: 'shoes' } });
ok('category created', cat.status === 201);
ok('dup slug 409', (await call('/admin/categories', { method: 'POST', token: A, body: { name: 'Обувь', nameKk: 'Аяқ киім', slug: 'shoes' } })).status === 409);
const body = { name: 'Кроссовки', nameKk: 'Кроссовка', description: 'Удобные кроссовки', descriptionKk: 'Ыңғайлы кроссовка', price: 30000, discountPercent: 10, brand: 'Nord', categoryId: cat.data.id, images: ['https://placehold.co/600x800'], variants: [{ size: '42', color: 'Белый', stock: 5 }] };
const np = await call('/admin/products', { method: 'POST', token: A, body });
ok('product created', np.status === 201);
ok('product validation', (await call('/admin/products', { method: 'POST', token: A, body: { ...body, price: 0, images: [], variants: [] } })).status === 400);
const up = await call(`/admin/products/${np.data.id}`, { method: 'PUT', token: A, body: { ...body, price: 28000 } });
ok('product updated', up.data.price === 28000);
ok('discounted price 25200', (await call(`/products/${np.data.id}`)).data.price === 25200);
ok('category w/ products not deletable', (await call(`/admin/categories/${cat.data.id}`, { method: 'DELETE', token: A })).status === 400);
ok('product deleted', (await call(`/admin/products/${np.data.id}`, { method: 'DELETE', token: A })).status === 204);
ok('category deleted', (await call(`/admin/categories/${cat.data.id}`, { method: 'DELETE', token: A })).status === 204);
const stats = (await call('/admin/stats', { token: A })).data;
ok('stats shape', typeof stats.orders === 'number' && Array.isArray(stats.popular), JSON.stringify(stats));
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
