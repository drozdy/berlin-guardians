// tests/services/games/games-cache.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ensureGame,
  getCachedGame,
  hasGame,
  primeGames,
} from '../../../src/services/games/games-cache';
import type { productsRecord } from '../../../src/types/products';

const mockRecord: productsRecord = {
  slug: 'primed-game',
  name: 'Primed Game',
  priceCents: 1499,
  heroImageSrc: '/assets/images/games/primed-game-hero.jpg',
  url: 'https://example.com/primed-game',
};

function createJsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  } as unknown as Response;
}

function createFirestoreDocResponse(slug: string, name: string, priceCents: number) {
  // Return a single Firestore REST document object matching fetchGameDocumentById
  return createJsonResponse({
    name: `projects/demo/databases/berlin-guardians/documents/product/${slug}`,
    fields: {
      slug: { stringValue: slug },
      name: { stringValue: name },
      priceCents: { doubleValue: priceCents },
      url: { stringValue: `https://example.com/${slug}` },
    },
  });
}

describe('games-cache tests', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ignores empty or whitespace-only slugs without calling fetch', async () => {
    expect(hasGame('   ')).toBe(false);
    expect(getCachedGame('   ')).toBeUndefined();
    await expect(ensureGame('   ')).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('deduplicates concurrent ensureGame calls for the same key', async () => {
    let resolveFetch!: (value: Response) => void;
    fetchMock.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveFetch = resolve;
      }),
    );

    const p1 = ensureGame('neon-drift-dedup');
    const p2 = ensureGame('neon-drift-dedup');

    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(createFirestoreDocResponse('neon-drift-dedup', 'Neon Drift', 1499));

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1?.slug).toBe('neon-drift-dedup');
    expect(r1?.name).toBe('Neon Drift');
    expect(r1).toEqual(r2);
    expect(hasGame('neon-drift-dedup')).toBe(true);
  });

  it('clears inflight state after a failed request so retries work', async () => {
    fetchMock.mockResolvedValueOnce(createJsonResponse({}, 500));
    await expect(ensureGame('neon-drift-retry')).rejects.toThrow();
    expect(hasGame('neon-drift-retry')).toBe(false);

    fetchMock.mockResolvedValueOnce(
      createFirestoreDocResponse('neon-drift-retry', 'Neon Drift Retry', 1499),
    );

    const recovered = await ensureGame('neon-drift-retry');
    expect(recovered?.slug).toBe('neon-drift-retry');
    expect(recovered?.name).toBe('Neon Drift Retry');
    expect(hasGame('neon-drift-retry')).toBe(true);
  });

  it('returns null on 404 without caching null', async () => {
    fetchMock.mockResolvedValueOnce(createJsonResponse({}, 404));

    const result = await ensureGame('missing-game');
    expect(result).toBeNull();
    expect(hasGame('missing-game')).toBe(false);
    expect(getCachedGame('missing-game')).toBeUndefined();
  });

  it('uses primed records immediately without extra network calls', async () => {
    primeGames([mockRecord]);

    expect(hasGame('primed-game')).toBe(true);
    await expect(ensureGame('primed-game')).resolves.toEqual(mockRecord);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns null on 200 respond without data', async () => {
    fetchMock.mockResolvedValueOnce(createJsonResponse({}, 200));

    const result = await ensureGame('nullable-game');
    expect(result).toBeNull();
    expect(hasGame('nullable-game')).toBe(false);
    expect(getCachedGame('nullable-game')).toBeUndefined();
  });
});
