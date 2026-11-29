import { onAuthStateChanged, type User } from 'firebase/auth';
import { toUsersRecordMapper } from '../../api/users-adapter';
import { getFirebaseAuth, FIREBASE_ENDPOINT_QUERY } from '../../services/firebase';
import { AuthMode } from '../../types/auth';
import { DialogParameter, Route, type PageView } from '../../types/routes';
import { createButton } from '../../components/ui/button/button';
import { createElement } from '../../utils/dom';
import { getRouteHref, withBase } from '../../utils/url';
import { type UsersRecord } from '../../types/users';
import { type RunQueryResponseItem } from '../../api/firestore-rest';
import { type productsRecord } from '../../types/products';
import { type CodesRecord } from '../../types/codes';
import { createTokensPanel, type GameCatalogMeta } from './token-panel';
import './profile-page.css';

const USER_DB_NAME = 'users';

export interface ProfilePageOptions {
  readonly onOpenAuth?: (mode: AuthMode) => void;
}

export interface CartEntry {
  readonly product: productsRecord;
  readonly quantity: number;
}

export interface GameInvite {
  readonly gameSlug: string;
  readonly gameName: string;
  readonly codes: readonly CodesRecord[];
}

export interface AccountState {
  readonly user: Pick<UsersRecord, 'balance_cents' | 'currency'>;
  readonly cart: readonly CartEntry[];
  readonly codes: readonly CodesRecord[];
  readonly activeInvite: GameInvite | null;
}

const initialProducts: productsRecord[] = [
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

let state: AccountState = {
  user: {
    balance_cents: 5000,
    currency: 'EUR',
  },
  cart: initialProducts.map((product) => ({ product, quantity: 1 })),
  codes: [],
  activeInvite: null,
};

export function getAccountState(): AccountState {
  return state;
}

export function setAccountState(next: AccountState): void {
  state = next;
}

function createMockJwt(slug: string, index: number, uid = 'local-user'): string {
  const payload = btoa(JSON.stringify({ sub: slug, uid, n: index, ts: Date.now() }));
  return `eyJhbGciOiJub25lIn0.${payload}.dev`;
}

export function issueTicketsForSlug(
  slug: string,
  uid = 'local-user',
): { ok: boolean; reason?: string } {
  const entry = state.cart.find((item) => item.product.slug === slug);
  if (!entry || entry.quantity <= 0) {
    return { ok: false, reason: 'Quantity is 0' };
  }

  const totalCost = entry.product.priceCents * entry.quantity;
  if (state.user.balance_cents < totalCost) {
    return { ok: false, reason: 'Insufficient balance' };
  }

  const nowIso = new Date().toISOString();
  const issued: CodesRecord[] = Array.from({ length: entry.quantity }, (_, idx) => ({
    id: `${slug}-${Date.now()}-${idx}`,
    code: createMockJwt(entry.product.slug, idx + 1, uid),
    uid,
    game_slug: entry.product.slug,
    game_name: entry.product.name,
    game_session_id: `session-${slug}-${Date.now()}-${idx}`,
    valid_from: nowIso,
    redeem_date: null,
    redeemed: false,
  }));

  state = {
    ...state,
    user: {
      ...state.user,
      balance_cents: state.user.balance_cents - totalCost,
    },
    codes: [...state.codes, ...issued],
    activeInvite: {
      gameSlug: entry.product.slug,
      gameName: entry.product.name,
      codes: issued,
    },
  };

  return { ok: true };
}

export function dismissInvite(): void {
  state = { ...state, activeInvite: null };
}

export function redeemCode(codeValue: string): void {
  const redeemedAt = new Date().toISOString();
  state = {
    ...state,
    codes: state.codes.map((item) =>
      item.code === codeValue ? { ...item, redeemed: true, redeem_date: redeemedAt } : item,
    ),
    activeInvite: state.activeInvite
      ? {
          ...state.activeInvite,
          codes: state.activeInvite.codes.filter((item) => item.code !== codeValue),
        }
      : null,
  };
}

// Temporary fallback until Firestore codes collection is wired
let localCodesFallback: CodesRecord[] | null = null;

function createFallbackCodes(uid: string): CodesRecord[] {
  const now = new Date().toISOString();

  return [
    {
      id: 'fallback-code-1',
      code: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJtZW1vcnktZ2FtZSJ9.dev1',
      uid,
      game_slug: 'memory-game',
      game_session_id: 'session-memory-1',
      valid_from: now,
      redeem_date: null,
      redeemed: false,
    },
    {
      id: 'fallback-code-3',
      code: 'eyXjbGciOiJub25lIn0.eyJzdW555iJtZW1vcnktZ2FtZSJ9.dev7',
      uid,
      game_slug: 'memory-game',
      game_session_id: 'session-memory-2',
      valid_from: now,
      redeem_date: null,
      redeemed: false,
    },
    {
      id: 'fallback-code-2',
      code: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJ2aXJ0dWFsLW11c2ljLWtpdCJ9.dev2',
      uid,
      game_slug: 'virtual-music-kit',
      game_session_id: 'session-music-1',
      valid_from: now,
      redeem_date: null,
      redeemed: false,
    },
  ];
}

function getProfileCodes(uid: string): CodesRecord[] {
  if (state.codes.length > 0) {
    return [...state.codes];
  }
  if (!localCodesFallback) {
    localCodesFallback = createFallbackCodes(uid);
  }
  return localCodesFallback;
}

function redeemFallbackCode(targetCode: CodesRecord): void {
  redeemCode(targetCode.code);
  if (!localCodesFallback) {
    return;
  }

  const redeemedAt = new Date().toISOString();
  localCodesFallback = localCodesFallback.map((item) =>
    item.code === targetCode.code ? { ...item, redeemed: true, redeem_date: redeemedAt } : item,
  );
}

const gamesMeta: readonly GameCatalogMeta[] = [
  {
    gameSlug: 'memory-game',
    title: 'Memory Game',
    imageSrc: withBase('/assets/images/games/memory-game-card.jpg'),
  },
  {
    gameSlug: 'virtual-music-kit',
    title: 'Music',
    imageSrc: withBase('/assets/images/games/virtual-music-kit-card.jpg'),
  },
  {
    gameSlug: 'bulls-and-cows',
    title: 'Bulls and Cows',
    imageSrc: withBase('/assets/images/games/bulls-and-cows-card.jpg'),
  },
];

export async function fetchPublicUserByUid(
  uid: string,
  idToken: string,
): Promise<Partial<UsersRecord> | null> {
  const url = FIREBASE_ENDPOINT_QUERY;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: USER_DB_NAME }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'uid' },
            op: 'EQUAL',
            value: { stringValue: uid },
          },
        },
        limit: 1,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const rows: RunQueryResponseItem[] = await response.json();
  return toUsersRecordMapper(rows as unknown as RunQueryResponseItem[]);
}

export interface ProfileSummaryItem {
  readonly label: string;
  readonly value: string;
}

export function buildProfileItems(user: UsersRecord): ProfileSummaryItem[] {
  const roleLabel = user.is_admin ? 'Admin' : user.is_contributor ? 'Contributor' : 'Player';

  return [
    { label: 'Username', value: `@${user.username}` },
    { label: 'Role', value: roleLabel },
    {
      label: 'Available Balance',
      value: `${user.currency} ${(user.balance_cents / 100).toFixed(2)}`,
    },
    { label: 'Bio', value: user.bio?.trim() || 'No bio added yet.' },
  ];
}

export function createProfilePanel(user: UsersRecord): HTMLElement {
  const displayName = user.full_name?.trim() || user.username;
  const items = buildProfileItems(user);

  const header = createElement('div', {
    className: 'profile-panel__header',
    children: [
      createElement('h2', {
        className: 'profile-panel__name',
        text: displayName,
      }),
    ],
  });

  const list = createElement('ul', {
    className: 'profile-items',
    children: items.map((entry) =>
      createElement('li', {
        className: 'profile-item',
        children: [
          createElement('span', {
            className: 'profile-item__label',
            text: entry.label,
          }),
          createElement('span', {
            className: 'profile-item__value',
            text: entry.value,
          }),
        ],
      }),
    ),
  });

  return createElement('section', {
    className: 'profile-panel',
    attributes: { 'aria-label': 'User profile data' },
    children: [header, list],
  });
}

export function renderProfilePage(options: ProfilePageOptions = {}): PageView {
  let isDestroyed = false;
  let authSeq = 0;

  const heading: HTMLHeadingElement = createElement('h1', {
    className: 'profile-page__title',
    text: 'Profile',
  });

  const statusText: HTMLParagraphElement = createElement('p', {
    className: 'profile-page__status',
    text: 'Checking session...',
  });

  const containerIntro: HTMLElement = createElement('section', {
    className: 'server container',
    children: [heading, statusText],
  });

  const loginButton = createButton({
    text: 'Log in',
    onClick: (): void => {
      if (options.onOpenAuth) {
        options.onOpenAuth(AuthMode.Login);
        return;
      }

      const url: URL = new URL(window.location.href);
      url.searchParams.set(DialogParameter.Auth, AuthMode.Login);
      window.history.pushState({}, '', url);
      window.dispatchEvent(new PopStateEvent('popstate'));
    },
  });

  const homeLink = createButton({
    text: 'Back to Home',
    variant: 'outline',
    href: getRouteHref(Route.Home),
  });

  const guestActions: HTMLElement = createElement('div', {
    className: 'profile-page__actions',
    children: [loginButton, homeLink],
  });

  const profileDetails: HTMLElement = createElement('div', {
    className: 'profile-page__details',
  });

  guestActions.hidden = true;
  profileDetails.hidden = true;

  const renderProfileSections = (currentProfile: UsersRecord, fallbackUid: string): void => {
    const codes = getProfileCodes(currentProfile.uid || fallbackUid);

    const tokensPanel = createTokensPanel({
      codes,
      gamesMeta,
      actions: {
        onCopyCode: (record: Partial<CodesRecord>) => {
          console.log('Copied code:', record.code);
        },
        onLaunchGame: (record: CodesRecord) => {
          redeemFallbackCode(record);
          renderProfileSections(currentProfile, fallbackUid);
          console.log('Launching game with JWT:', {
            gameSlug: record.game_slug,
            sessionId: record.game_session_id,
            code: record.code,
          });
        },
      },
    });

    profileDetails.replaceChildren(createProfilePanel(currentProfile), tokensPanel);
  };

  const auth = getFirebaseAuth();

  const unsubscribe = onAuthStateChanged(auth, (user: User | null): void => {
    const currentSeq = ++authSeq;

    if (isDestroyed) {
      return;
    }

    if (!user) {
      profileDetails.hidden = true;
      profileDetails.replaceChildren();
      statusText.textContent = 'You are not signed in. Log in to view your profile.';
      guestActions.hidden = false;
      return;
    }

    guestActions.hidden = true;
    profileDetails.hidden = true;
    statusText.textContent = `Signed in as ${user.email ?? user.uid}. Loading profile...`;

    void (async (): Promise<void> => {
      try {
        const token = await user.getIdToken();
        const profile = await fetchPublicUserByUid(user.uid, token);
        if (isDestroyed || currentSeq !== authSeq) {
          return;
        }
        if (!profile) {
          statusText.textContent = 'User was not found in Firestore.';
          return;
        }

        statusText.textContent = `Signed in as @${profile.username}`;
        renderProfileSections(profile as UsersRecord, user.uid);
        profileDetails.hidden = false;
      } catch (error: unknown) {
        if (isDestroyed || currentSeq !== authSeq) {
          return;
        }
        console.error('Failed to load profile from Firestore:', error);
        statusText.textContent = 'Failed to load profile data.';
      }
    })();
  });

  return {
    elements: [containerIntro, guestActions, profileDetails],
    destroy: (): void => {
      isDestroyed = true;
      unsubscribe();
    },
  };
}
