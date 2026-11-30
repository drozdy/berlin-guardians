// src/services/cart/cart-service.ts
import type { Product } from '../../types/product';
import type { CartsRecord } from '../../types/carts';

export type ProductsProvider = () => readonly Product[] | Promise<readonly Product[]>;

export interface CartStore {
  readonly getUserCart: (uid: string) => Promise<readonly CartsRecord[]>;
  readonly setItemQuantity: (uid: string, gameSlug: string, quantity: number) => Promise<void>;
  readonly removeItem: (uid: string, gameSlug: string) => Promise<void>;
}

export interface HydratedCartItem {
  readonly product: Product;
  readonly quantity: number;
}

export function createCartService(store: CartStore, getProducts: ProductsProvider) {
  return {
    async loadUserCart(uid: string): Promise<HydratedCartItem[]> {
      // Await both cart records and products so async API providers work seamlessly.
      const [records, products] = await Promise.all([
        store.getUserCart(uid),
        Promise.resolve(getProducts()),
      ]);

      const bySlug = new Map(products.map((product) => [product.slug, product]));
      const hydrated: HydratedCartItem[] = [];

      for (const record of records) {
        const product = bySlug.get(record.game_slug);
        if (product && record.quantity > 0) {
          hydrated.push({ product, quantity: record.quantity });
        }
      }

      return hydrated;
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
