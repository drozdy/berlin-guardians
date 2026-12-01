// src/pages/profile/token-row.ts
import { createRowList, type RowListItemBase } from '../../components/ui/row-list/row-list';
import { openWelcomeDialog } from '../../components/ui/welcome-dialog/welcome-dialog';
import type { CodesRecord } from '../../types/codes';
import type { productsRecord } from '../../types/products';
import { Route } from '../../types/routes';
import { createElement } from '../../utils/dom';
import { getRouteHref } from '../../utils/url';

const products: productsRecord[] = [];

export interface GameCodeRowData extends RowListItemBase {
  readonly gameSlug: string;
  readonly title: string;
  readonly imageSrc: string;
  readonly codes: readonly CodesRecord[];
}

export interface GameCodeRowActions {
  readonly onCopyCode: (record: CodesRecord) => void | Promise<void>;
  readonly onLaunchGame: (record: CodesRecord) => void | Promise<void>;
}

function formatShortCode(code: string): string {
  const trimmed = code.trim();
  if (trimmed.length <= 16) {
    return trimmed;
  }
  return `${trimmed.slice(0, 7)}…${trimmed.slice(-5)}`;
}

function createCodePager(
  codes: readonly CodesRecord[],
  gameTitle: string,
  actions: GameCodeRowActions,
): HTMLDivElement {
  let index = 0;

  const counterEl = createElement('span', {
    className: 'code-pager__counter',
    text: `1 / ${codes.length}`,
    attributes: { 'aria-live': 'polite' },
  });

  const codeEl = createElement('code', {
    className: 'token-chip__code',
    text: formatShortCode(codes[0].code),
    attributes: { title: codes[0].code },
  });

  const prevBtn = createElement('button', {
    className: 'code-pager__btn',
    text: '‹',
    attributes: {
      type: 'button',
      'aria-label': `Previous code for ${gameTitle}`,
    },
  });

  const nextBtn = createElement('button', {
    className: 'code-pager__btn',
    text: '›',
    attributes: {
      type: 'button',
      'aria-label': `Next code for ${gameTitle}`,
    },
  });

  const syncView = (): void => {
    const current = codes[index];
    const shortLabel = formatShortCode(current.code);

    counterEl.textContent = `${index + 1} / ${codes.length}`;
    codeEl.textContent = shortLabel;
    codeEl.title = current.code;
    codeEl.setAttribute('aria-label', `Code ${shortLabel} for ${gameTitle}`);

    const isFirst = index === 0;
    const isLast = index === codes.length - 1;
    prevBtn.disabled = isFirst;
    nextBtn.disabled = isLast;
    prevBtn.classList.toggle('code-pager__btn--disabled', isFirst);
    nextBtn.classList.toggle('code-pager__btn--disabled', isLast);
  };

  prevBtn.addEventListener('click', (event) => {
    event.preventDefault();
    if (index > 0) {
      index -= 1;
      syncView();
    }
  });

  nextBtn.addEventListener('click', (event) => {
    event.preventDefault();
    if (index < codes.length - 1) {
      index += 1;
      syncView();
    }
  });

  const copyBtn = createElement('button', {
    className: 'token-chip__action',
    text: 'Copy',
    attributes: {
      type: 'button',
      'aria-label': `Copy active code for ${gameTitle}`,
    },
    events: {
      click: (event) => {
        event.preventDefault();
        void actions.onCopyCode(codes[index]);
      },
    },
  });

  const playBtn = createElement('button', {
    className: 'token-chip__action token-chip__action--play',
    text: 'Play',
    attributes: {
      type: 'button',
      'aria-label': `Launch ${gameTitle} with active code`,
    },
    events: {
      click: (event) => {
        event.preventDefault();
        const product = products.find((item) => item.name === gameTitle);
        openWelcomeDialog(
          {
            gameTitle,
            gameUrl: product?.url || getRouteHref(Route.Home),
            quantity: 1,
            primaryToken: codes[index].code,
            chargedAmountLabel: (product?.priceCents || 0).toString(),
            remainingBalanceLabel: '',
          },
          {
            onOpenProfile: () => {
              // Navigate to profile route so the user can inspect issued tokens
              window.location.assign(getRouteHref(Route.Profile));
            },
          },
        );
        void actions.onLaunchGame(codes[index]);
      },
    },
  });

  syncView();

  const navGroup = createElement('div', {
    className: 'code-pager__nav',
    children: [prevBtn, counterEl, nextBtn],
  });

  const actionGroup = createElement('div', {
    className: 'token-chip__actions',
    children: [copyBtn, playBtn],
  });

  return createElement('div', {
    className: 'token-chip code-pager',
    children: [navGroup, codeEl, actionGroup],
  });
}

export function createGameCodeRows(
  rows: readonly GameCodeRowData[],
  actions: GameCodeRowActions,
): HTMLUListElement {
  return createRowList({
    items: rows.map((row) => ({ ...row, id: row.id || row.gameSlug })),
    listClassName: 'profile-token-rows',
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
    renderRight: (row) => {
      const activeCodes = row.codes.filter((item) => !item.redeemed);

      if (activeCodes.length === 0) {
        return [
          createElement('span', {
            className: 'row-list__empty-tokens',
            text: 'No active codes',
          }),
        ];
      }

      return [createCodePager(activeCodes, row.title, actions)];
    },
  });
}
