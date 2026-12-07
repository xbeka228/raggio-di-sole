export interface User { id: number; email: string; name: string; phone: string; role: 'user' | 'admin'; cardBrand: string | null; cardLast4: string | null }
export interface Category { id: number; name: string; nameKk: string; slug: string }
export interface Variant { id: number; size: string; color: string; stock: number }
export interface Product {
  id: number; name: string; nameKk: string; description: string; descriptionKk: string;
  brand: string; price: number; oldPrice: number | null; basePrice: number; discountPercent: number;
  images: string[]; soldCount: number; createdAt: string; category: Category; variants: Variant[]; inStock: boolean; rating: number; reviewsCount: number;
}
export interface Page<T> { items: T[]; total: number; page: number; pages: number; limit: number }
export interface FilterMeta { brands: string[]; sizes: string[]; colors: string[]; minPrice: number; maxPrice: number }
export interface CartLine {
  variantId: number; quantity: number; size: string; color: string; stock: number;
  productId: number; name: string; nameKk: string; image: string; price: number;
}
export interface OrderItem { id: number; productId: number; productName: string; image: string; size: string; color: string; price: number; quantity: number }
export interface Order {
  id: number; name: string; phone: string; address: string; paymentMethod: 'cod' | 'online';
  status: string; total: number; createdAt: string; items: OrderItem[]; user?: { email: string };
}
export interface Stats { orders: number; revenue: number; products: number; users: number; popular: { productId: number; name: string; sold: number }[] }
export interface Review { id: number; rating: number; text: string; createdAt: string; userId: number; author: string }
