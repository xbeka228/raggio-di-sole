import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth';
import * as auth from '../controllers/auth.controller';
import * as catalog from '../controllers/catalog.controller';
import * as cart from '../controllers/cart.controller';
import * as fav from '../controllers/favorite.controller';
import * as order from '../controllers/order.controller';
import * as review from '../controllers/review.controller';
import * as admin from '../controllers/admin.controller';

const r = Router();

r.post('/auth/register', auth.register);
r.post('/auth/login', auth.login);
r.get('/auth/me', requireAuth, auth.me);
r.patch('/auth/me', requireAuth, auth.updateMe);

r.get('/categories', catalog.categories);
r.get('/products/meta', catalog.meta);
r.get('/products', catalog.list);
r.get('/products/:id', catalog.one);
r.get('/products/:id/reviews', review.list);
r.post('/products/:id/reviews', requireAuth, review.create); // отзыв — только после входа
r.delete('/reviews/:id', requireAuth, review.remove);

r.post('/cart/resolve', cart.resolve); // гостевая корзина: подробности по variantId
r.get('/cart', requireAuth, cart.get);
r.post('/cart/items', requireAuth, cart.add);
r.post('/cart/merge', requireAuth, cart.merge);
r.patch('/cart/items/:variantId', requireAuth, cart.setQty);
r.delete('/cart/items/:variantId', requireAuth, cart.remove);

r.get('/favorites', requireAuth, fav.list);
r.put('/favorites/:productId', requireAuth, fav.add);
r.delete('/favorites/:productId', requireAuth, fav.remove);

r.post('/orders', requireAuth, order.create);
r.get('/orders', requireAuth, order.mine);

const a = Router();
a.use(requireAuth, requireAdmin);
a.get('/stats', admin.stats);
a.get('/products', admin.productList);
a.post('/products', admin.productCreate);
a.put('/products/:id', admin.productUpdate);
a.delete('/products/:id', admin.productDelete);
a.post('/categories', admin.categoryCreate);
a.put('/categories/:id', admin.categoryUpdate);
a.delete('/categories/:id', admin.categoryDelete);
a.get('/orders', admin.orders);
a.patch('/orders/:id/status', admin.orderStatus);
r.use('/admin', a);

export default r;
