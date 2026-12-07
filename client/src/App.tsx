import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { AdminRoute, ProtectedRoute } from './components/Guards';
import { useI18n } from './i18n';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { Checkout, OrderSuccess } from './pages/Checkout';
import Favorites from './pages/Favorites';
import { AccountLayout, OrdersTab, ProfileTab } from './pages/Account';
import { AdminLayout, CategoriesAdmin, Dashboard, OrdersAdmin, ProductForm, ProductsAdmin } from './pages/admin/Admin';

function NotFound() {
  const { t } = useI18n();
  return <div className="empty-page"><h1>404</h1><p className="empty">{t('common.notFound')}</p><Link to="/" className="btn btn-dark">{t('common.home')}</Link></div>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="catalog" element={<Catalog />} />
        <Route path="product/:id" element={<ProductPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="checkout" element={<Checkout />} />
          <Route path="order-success/:id" element={<OrderSuccess />} />
          <Route path="account" element={<AccountLayout />}>
            <Route index element={<ProfileTab />} />
            <Route path="orders" element={<OrdersTab />} />
          </Route>
        </Route>
        <Route path="favorites" element={<Favorites />} />
        <Route element={<AdminRoute />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<ProductsAdmin />} />
            <Route path="products/:id" element={<ProductForm />} />
            <Route path="categories" element={<CategoriesAdmin />} />
            <Route path="orders" element={<OrdersAdmin />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
