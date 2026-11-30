// src/pages/cart/cart-page.ts
import type { PageView } from '../../types/routes';
import type { productsRecord } from '../../types/products';
import type { UsersRecord } from '../../types/users';
import { createElement } from '../../utils/dom';
import { withBase } from '../../utils/url';
import { createCartRows, type CartRowData, type CartRowActions } from './cart-row';
import './cart-page.css';

export interface CartTileItem {
  readonly product: productsRecord;
  readonly quantity: number;
}

export interface CartViewCallbacks {
  readonly onIncrement: (slug: string, event?: MouseEvent) => void;
  readonly onDecrement: (slug: string, event?: MouseEvent) => void;
  readonly onRemove: (slug: string, event?: MouseEvent) => void;
  readonly onTickets: (slug: string, event?: MouseEvent) => void;
}

const fakeProducts: readonly productsRecord[] = [
  {
    slug: 'memory-game',
    name: 'Memory Game',
    priceCents: 399,
    heroImageSrc: withBase('/assets/images/games/memory-game-card.jpg'),
  },
  {
    slug: 'virtual-music-kit',
    name: 'Music',
    priceCents: 199,
    heroImageSrc: withBase('/assets/images/games/virtual-music-kit-card.jpg'),
  },
  {
    slug: 'bulls-and-cows',
    name: 'Bulls and Cows',
    priceCents: 199,
    heroImageSrc: withBase('/assets/images/games/bulls-and-cows-card.jpg'),
  },
];

function formatEurFromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function createCartPanel(
  user: Pick<UsersRecord, 'balance_cents' | 'currency'>,
  items: readonly CartTileItem[],
  callbacks: CartViewCallbacks,
): HTMLElement {
  const balanceBox = createElement('div', {
    className: 'cart-panel__balance',
    children: [
      createElement('span', {
        className: 'cart-panel__balance-label',
        text: 'Balance available',
      }),
      createElement('strong', {
        className: 'cart-panel__balance-amount',
        text: `${user.currency} ${formatEurFromCents(user.balance_cents)}`,
      }),
    ],
  });

  const header = createElement('div', {
    className: 'cart-panel__header',
    children: [
      createElement('h1', {
        className: 'cart-panel__title',
        text: 'Your cart',
      }),
      balanceBox,
    ],
  });

  const rows: CartRowData[] = items.map((entry) => {
    const subtotalCents = entry.product.priceCents * entry.quantity;
    return {
      id: entry.product.slug,
      slug: entry.product.slug,
      title: entry.product.name,
      imageSrc: entry.product.heroImageSrc ?? '',
      priceCents: entry.product.priceCents,
      quantity: entry.quantity,
      projectedBalanceCents: Math.max(0, user.balance_cents - subtotalCents),
    };
  });

  const rowActions: CartRowActions = {
    onDecrement: (slug) => callbacks.onDecrement(slug),
    onIncrement: (slug) => callbacks.onIncrement(slug),
    onTickets: (row) => callbacks.onTickets(row.slug),
    onRemove: (slug) => callbacks.onRemove(slug),
  };

  const list =
    rows.length > 0
      ? createCartRows(rows, rowActions)
      : createElement('p', {
          className: 'cart-panel__empty',
          text: 'Your cart is empty.',
        });

  return createElement('section', {
    className: 'section container cart-panel',
    attributes: { 'aria-label': 'Shopping cart' },
    children: [header, list],
  });
}

export function renderCartPage(
  callbacks: CartViewCallbacks = {
    onIncrement: (slug) => console.log(slug, 'increment'),
    onDecrement: (slug) => console.log(slug, 'decrement'),
    onTickets: (slug) => console.log(slug, 'issue tickets'),
    onRemove: (slug) => console.log(slug, 'remove'),
  },
): PageView {
  let currentBalanceCents = 5000;
  let currentItems: CartTileItem[] = fakeProducts.map((product) => ({
    product,
    quantity: 1,
  }));

  const root = createElement('div', {
    className: 'cart-page',
  });

  const rerender = (): void => {
    root.replaceChildren(
      createCartPanel({ balance_cents: currentBalanceCents, currency: 'EUR' }, currentItems, {
        onIncrement: (slug, event) => {
          currentItems = currentItems.map((item) =>
            item.product.slug === slug ? { ...item, quantity: item.quantity + 1 } : item,
          );
          callbacks.onIncrement(slug, event);
          rerender();
        },
        onDecrement: (slug, event) => {
          currentItems = currentItems.map((item) =>
            item.product.slug === slug
              ? { ...item, quantity: Math.max(0, item.quantity - 1) }
              : item,
          );
          callbacks.onDecrement(slug, event);
          rerender();
        },
        onTickets: (slug, event) => {
          const target = currentItems.find((item) => item.product.slug === slug);
          if (target && target.quantity > 0) {
            const cost = target.product.priceCents * target.quantity;
            if (currentBalanceCents >= cost) {
              currentBalanceCents -= cost;
            }
          }
          callbacks.onTickets(slug, event);
          rerender();
        },
        onRemove: (slug, event) => {
          currentItems = currentItems.filter((item) => item.product.slug !== slug);
          callbacks.onRemove(slug, event);
          rerender();
        },
      }),
    );
  };

  rerender();

  return {
    elements: [root],
  };
}
