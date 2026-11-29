import { createElement } from '../../utils/dom';
import { createRowList, type RowListItemBase } from '../../components/ui/row-list/row-list';

export interface CartRowData extends RowListItemBase {
  readonly slug: string;
  readonly title: string;
  readonly imageSrc: string;
  readonly priceCents: number;
  readonly quantity: number;
  readonly projectedBalanceCents: number;
}

export function createCartRows(
  rows: readonly CartRowData[],
  actions: {
    onDecrement: (slug: string) => void; // уменьшает до 0, но НЕ удаляет строку
    onIncrement: (slug: string) => void;
    onTickets: (row: CartRowData) => void; // генерирует quantity токенов и списывает баланс
    onRemove: (slug: string) => void; // удаляет строку только по клику на корзину/ведро
  },
): HTMLUListElement {
  return createRowList({
    items: rows.map((r) => ({ ...r, id: r.slug })),
    listClassName: 'cart-rows',
    renderLeft: (row) => [
      createElement('img', {
        className: 'row-list__thumb',
        attributes: {
          src: row.imageSrc,
          alt: row.title,
          width: '64',
          height: '64',
        },
      }),
      createElement('span', {
        className: 'row-list__title',
        text: row.title,
      }),
    ],
    renderMiddle: (row) => [
      createElement('span', {
        className: 'row-list__projected-balance',
        text: `After: €${(row.projectedBalanceCents / 100).toFixed(2)}`,
      }),
    ],
    renderRight: (row) => [
      createElement('span', {
        className: 'row-list__price',
        text: `◆ €${((row.priceCents * row.quantity) / 100).toFixed(2)}`,
      }),
      createElement('button', {
        className: 'row-list__btn',
        text: '−',
        attributes: {
          type: 'button',
          disabled: row.quantity <= 0 ? 'true' : 'false',
          'aria-label': `Decrease sessions for ${row.title}`,
        },
        events: {
          click: () => actions.onDecrement(row.slug),
        },
      }),
      createElement('span', {
        className: 'row-list__qty',
        text: String(row.quantity),
      }),
      createElement('button', {
        className: 'row-list__btn',
        text: '+',
        attributes: {
          type: 'button',
          'aria-label': `Increase sessions for ${row.title}`,
        },
        events: {
          click: () => actions.onIncrement(row.slug),
        },
      }),
      createElement('button', {
        className: 'row-list__btn',
        text: '🎟',
        attributes: {
          type: 'button',
          disabled: row.quantity <= 0 ? 'true' : 'false',
          'aria-label': `Issue ${row.quantity} tickets for ${row.title}`,
          title: 'Issue session tickets',
        },
        events: {
          click: () => actions.onTickets(row),
        },
      }),
      createElement('button', {
        className: 'row-list__btn row-list__btn--danger',
        text: '🗑',
        attributes: {
          type: 'button',
          'aria-label': `Remove ${row.title}`,
          title: 'Remove item',
        },
        events: {
          click: () => actions.onRemove(row.slug),
        },
      }),
    ],
  });
}
