// src/services/cart/firestore-cart-store.ts
import {
  collection,
  deleteDoc,
  doc,
  type Firestore,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import type { CartsRecord } from '../../types/carts';
import type { CartStore } from './cart-service';

export interface FirestoreCartStoreOptions {
  readonly db: Firestore;
  readonly cartsCollection?: string;
}

function buildCartDocId(uid: string, gameSlug: string): string {
  return `${uid}_${gameSlug}`;
}

export function createFirestoreCartStore({
  db,
  cartsCollection = 'carts',
}: FirestoreCartStoreOptions): CartStore {
  return {
    async getUserCart(uid: string): Promise<readonly CartsRecord[]> {
      const q = query(collection(db, cartsCollection), where('uid', '==', uid));
      const snap = await getDocs(q);

      return snap.docs.map((docSnap) => {
        const data = docSnap.data() as Partial<CartsRecord>;
        return {
          uid: data.uid ?? uid,
          game_slug: data.game_slug ?? '',
          quantity: typeof data.quantity === 'number' ? data.quantity : 0,
        };
      });
    },

    async setItemQuantity(uid: string, gameSlug: string, quantity: number): Promise<void> {
      const ref = doc(db, cartsCollection, buildCartDocId(uid, gameSlug));
      if (quantity <= 0) {
        await deleteDoc(ref);
        return;
      }

      const payload: CartsRecord = {
        uid,
        game_slug: gameSlug,
        quantity,
      };
      await setDoc(ref, payload);
    },

    async removeItem(uid: string, gameSlug: string): Promise<void> {
      const ref = doc(db, cartsCollection, buildCartDocId(uid, gameSlug));
      await deleteDoc(ref);
    },
  };
}
