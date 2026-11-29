import type { PageView } from '../../types/routes';
import type { productsRecord } from '../../types/products';
import type { UsersRecord } from '../../types/users';
import { createElement } from '../../utils/dom';
import { withBase } from '../../utils/url';
import { createTitle } from '../../components/product-card/product-card';
import { Route } from '../../types/routes';
import './cart-page.css';

export interface CartTileItem {
  readonly product: productsRecord;
  readonly quantity: number;
}

export interface CartViewCallbacks {
  readonly onIncrement: (slug: string, evenet?: MouseEvent) => void;
  readonly onDecrement: (slug: string, evenet?: MouseEvent) => void;
  readonly onRemove: (slug: string, evenet?: MouseEvent) => void;
  readonly onTickets: (slug: string, evenet?: MouseEvent) => void;
}

// todo refactor to async mode
const cartHandler: CartViewCallbacks = {
  onIncrement: (slug: string, event?: MouseEvent) => {
    event?.preventDefault();
    console.log(slug, ' must increased to 1');
  },
  onDecrement: (slug: string, event?: MouseEvent) => {
    event?.preventDefault();
    console.log(slug, ' must reduced to 1');
  },
  onTickets: (slug: string) => {
    console.log(slug, ' codes generate');
  },
  onRemove: (slug: string) => {
    event?.preventDefault();
    console.log(slug, ' must beremoved from cart');
  },
};

const fakeProducts: productsRecord[] = [
  {
    slug: 'memory-game',
    name: 'Memory Game',
    priceCents: 399,
    heroImageSrc: withBase(`/assets/images/games/memory-game-card.jpg`),
  },
  {
    slug: 'virtual-music-kit',
    name: 'Music',
    priceCents: 199,
    heroImageSrc: withBase(`/assets/images/games/virtual-music-kit-card.jpg`),
  },
  {
    slug: 'bulls-and-cows',
    name: 'Bulls and Cows',
    priceCents: 199,
    heroImageSrc: withBase(`/assets/images/games/bulls-and-cows-card.jpg`),
  },
];

function formatEurFromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

function createGemPriceBadge(priceCent: number): HTMLSpanElement {
  const gemIcon = createElement('span', {
    className: 'cart-tile__gem',
    text: '◆',
    attributes: { 'aria-hidden': 'true' },
  });

  const amount = createElement('span', {
    className: 'cart-tile__price-value',
    text: `€${formatEurFromCents(priceCent)}`,
  });

  return createElement('span', {
    className: 'cart-tile__price',
    children: [gemIcon, amount],
  });
}

export function createCartTile(item: CartTileItem, callbacks: CartViewCallbacks): HTMLLIElement {
  const { product, quantity } = item;

  const thumb = createElement('img', {
    className: 'cart-tile__thumb',
    attributes: {
      src: product.heroImageSrc ?? '',
      alt: product.name,
      width: '64',
      height: '64',
    },
  });

  const titleLink = createTitle(
    {
      slug: product.slug,
      name: product.name,
      category: 'puzzle',
      priceCents: product.priceCents,
      status: 'available',
      isFeatured: true, // shown on the home page
      shortDescription: '',
      cardImage: {
        alt: product.heroImageAlt ?? '',
        width: 64,
        height: 64,
        sources: [],
        fallback: product.heroImageSrc,
      },
    },
    true,
    {
      route: Route.Cart,
      headingLevel: 2,
    },
  );

  const leftGroup = createElement('div', {
    className: 'cart-tile__left',
    children: [thumb, titleLink],
  });

  const decrementBtn = createElement('button', {
    className: 'cart-tile__qty-btn',
    text: '−',
    attributes: {
      type: 'button',
      'aria-label': `Decrease quantity of ${product.name}`,
    },
    events: {
      click: (event) => {
        if (event.target instanceof HTMLElement) {
          const gameRowElement: HTMLElement | null = event.target.closest('li[data-slug]');
          if (gameRowElement) {
            console.log(gameRowElement.dataset.slug);
            callbacks.onDecrement(product.slug);
          }
        }
      },
    },
  });

  const qtyValue = createElement('span', {
    className: 'cart-tile__qty-value',
    text: String(quantity),
    attributes: { 'aria-label': 'Quantity' },
  });

  const incrementBtn = createElement('button', {
    className: 'cart-tile__qty-btn',
    text: '+',
    attributes: {
      type: 'button',
      'aria-label': `Increase quantity of ${product.name}`,
    },
    events: {
      click: (event) => {
        if (event.target instanceof HTMLElement) {
          const gameRowElement: HTMLElement | null = event.target.closest('li.dataset.slug');
          if (gameRowElement && gameRowElement.dataset.slug) {
            console.log(gameRowElement.dataset.slug);
            callbacks.onIncrement(gameRowElement.dataset.slug);
          }
        }
      },
    },
  });

  const ticketsBtn = createElement('button', {
    className: 'cart-tile__tickets-btn btn btn--outline btn--medium',
    text: '🎟',
    attributes: {
      type: 'button',
      'aria-label': `Tickets for ${product.name}`,
      title: 'Tickets',
    },
    events: {
      click: (event) => {
        if (event.target instanceof HTMLElement) {
          const gameRowElement: HTMLElement | null = event.target.closest('li.dataset.slug');
          if (gameRowElement && gameRowElement.dataset.slug) {
            console.log(gameRowElement.dataset.slug);
            callbacks.onTickets(gameRowElement.dataset.slug);
          }
        }
      },
    },
  });

  const removeBtn = createElement('button', {
    className: 'cart-tile__remove-btn',
    text: '🗑',
    attributes: {
      type: 'button',
      'aria-label': `Remove ${product.name} from cart`,
    },
    events: {
      click: (event) => {
        console.log(event.AT_TARGET, 'remove');
        event.preventDefault();
        callbacks.onRemove(product.slug);
      },
    },
  });

  const rightGroup = createElement('div', {
    className: 'cart-tile__right',
    children: [
      createGemPriceBadge(product.priceCents * quantity),
      decrementBtn,
      qtyValue,
      incrementBtn,
      ticketsBtn,
      removeBtn,
    ],
  });

  return createElement('li', {
    className: 'cart-tile',
    dataset: { slug: product.slug },
    children: [leftGroup, rightGroup],
    attributes: { id: `game-${product.slug}` },
  });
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

  const list = createElement('ul', {
    className: 'cart-list',
    children: items.map((item) => createCartTile(item, callbacks)),
  });

  return createElement('section', {
    className: 'section container cart-panel',
    attributes: { 'aria-label': 'Shopping cart' },
    children: [header, list],
  });
}

export function renderCartPage(): PageView {
  return {
    elements: [
      createCartPanel(
        { balance_cents: 5000, currency: 'EUR' },
        [
          {
            product: fakeProducts[0],
            quantity: 1,
          },
          {
            product: fakeProducts[1],
            quantity: 1,
          },
          {
            product: fakeProducts[2],
            quantity: 1,
          },
        ],
        cartHandler,
      ),
    ],
  };
}
