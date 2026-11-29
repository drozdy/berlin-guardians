// src/pages/profile/token-row.ts
import { type RowListItemBase, createRowList } from './../../components/ui/row-list/row-list';
import { createElement } from '../../utils/dom';

export interface GameTokenItem {
  readonly id: string;
  readonly jwt: string;
  readonly redeemed: boolean;
}

export interface ProfileGameRowData extends RowListItemBase {
  readonly slug: string;
  readonly title: string;
  readonly imageSrc: string;
  readonly tokens: readonly GameTokenItem[];
}

// todo move to utils
function shortToken(jwt: string): string {
  return jwt.length > 14 ? `${jwt.slice(0, 6)}…${jwt.slice(-4)}` : jwt;
}

export function createProfileTokenRows(
  rows: readonly ProfileGameRowData[],
  actions: {
    onCopyToken: (jwt: string) => void;
    onLaunchGame: (slug: string, jwt: string) => void;
  },
): HTMLUListElement {
  return createRowList({
    items: rows.map((r) => ({ ...r, id: r.slug })),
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
      const activeTokens = row.tokens.filter((t) => !t.redeemed);

      if (activeTokens.length === 0) {
        return [
          createElement('span', {
            className: 'row-list__empty-tokens',
            text: 'No active tokens',
          }),
        ];
      }

      return [
        createElement('div', {
          className: 'token-chips',
          children: activeTokens.map((token) =>
            createElement('div', {
              className: 'token-chip',
              children: [
                createElement('code', {
                  className: 'token-chip__code',
                  text: `‹ ${shortToken(token.jwt)} ›`,
                  attributes: { title: token.jwt },
                }),
                createElement('button', {
                  className: 'token-chip__action',
                  text: 'Copy',
                  attributes: { type: 'button' },
                  events: {
                    click: () => actions.onCopyToken(token.jwt),
                  },
                }),
                createElement('button', {
                  className: 'token-chip__action token-chip__action--play',
                  text: 'Play',
                  attributes: { type: 'button' },
                  events: {
                    click: () => actions.onLaunchGame(row.slug, token.jwt),
                  },
                }),
              ],
            }),
          ),
        }),
      ];
    },
  });
}
