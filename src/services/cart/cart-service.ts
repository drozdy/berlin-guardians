// src/services/cart/cart-service.ts
import type { productsRecord } from '../../types/products';
import type { CartsRecord } from '../../types/carts';

export type ProductsProvider = () => readonly productsRecord[] | Promise<readonly productsRecord[]>;

export interface CartStore {
  readonly getUserCart: (uid: string) => Promise<readonly CartsRecord[]>;
  readonly setItemQuantity: (uid: string, gameSlug: string, quantity: number) => Promise<void>;
  readonly removeItem: (uid: string, gameSlug: string) => Promise<void>;
}

export interface HydratedCartItem {
  readonly product: productsRecord;
  readonly quantity: number;
}

export function createCartService(store: CartStore, getProducts: ProductsProvider) {
  return {
    async loadUserCart(uid: string): Promise<HydratedCartItem[]> {
      const [records, products] = await Promise.all([
        store.getUserCart(uid),
        Promise.resolve(getProducts()),
      ]);

      const bySlug = new Map(
        products.map((product) => [product.slug.trim().toLowerCase(), product]),
      );

      return records.flatMap((record) => {
        const product = bySlug.get(record.game_slug.trim().toLowerCase());
        return product && record.quantity > 0 ? [{ product, quantity: record.quantity }] : [];
      });
    },

    async addItem(uid: string, gameSlug: string, amount = 1): Promise<void> {
      if (!Number.isInteger(amount) || amount <= 0) {
        return;
      }

      const current = await store.getUserCart(uid);
      const existing = current.find((item) => item.game_slug === gameSlug);
      const nextQuantity = (existing?.quantity ?? 0) + amount;

      await store.setItemQuantity(uid, gameSlug, nextQuantity);
    },

    async changeQuantity(uid: string, gameSlug: string, delta: number): Promise<void> {
      const current = await store.getUserCart(uid);
      const existing = current.find((item) => item.game_slug === gameSlug);
      const nextQuantity = (existing?.quantity ?? 0) + delta;

      if (nextQuantity <= 0) {
        await store.removeItem(uid, gameSlug);
        return;
      }

      await store.setItemQuantity(uid, gameSlug, nextQuantity);
    },

    async removeItem(uid: string, gameSlug: string): Promise<void> {
      await store.removeItem(uid, gameSlug);
    },
  };
}
