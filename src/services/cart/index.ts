// src/services/cart/index.ts
import { fetchAllProducts } from '../../api/products-api';
import { getFirebaseDb } from '../firebase';
import { toProduct } from '../../api/products-mapper';
import { createCartService } from './cart-service';
import { createFirestoreCartStore } from './firestore-cart-store';

const db = getFirebaseDb();
const firestoreCartStore = createFirestoreCartStore({ db });

// Load and map products lazily when hydrating the user cart
async function getMappedProducts() {
  const docs = await fetchAllProducts();
  return docs.map(toProduct);
}

export const cartService = createCartService(firestoreCartStore, getMappedProducts);
