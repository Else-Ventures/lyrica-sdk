import { normalizeMarket, type NormalizedMarket } from './schema.js';

const DEFAULT_BASE_URL = 'https://gamma-api.polymarket.com';

export interface MarketSignalsClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export interface ListMarketsOptions {
  limit?: number;
  offset?: number;
  active?: boolean;
  closed?: boolean;
  slug?: string;
}

function buildUrl(path: string, query: Record<string, string | number | boolean | undefined>, baseUrl: string): string {
  const url = new URL(path, baseUrl);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

export class MarketSignalsClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: MarketSignalsClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? DEFAULT_BASE_URL;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async listMarkets(options: ListMarketsOptions = {}): Promise<NormalizedMarket[]> {
    const url = buildUrl('/markets', {
      limit: options.limit,
      offset: options.offset,
      active: options.active,
      closed: options.closed,
      slug: options.slug,
    }, this.baseUrl);

    const response = await this.fetchImpl(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch markets: ${response.status} ${response.statusText}`);
    }
    const payload = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error('Expected markets response to be an array');
    }
    return payload.map((market) => normalizeMarket(market));
  }

  async getMarketBySlug(slug: string): Promise<NormalizedMarket | null> {
    const markets = await this.listMarkets({ slug, limit: 1 });
    return markets[0] ?? null;
  }
}

export function createClient(options: MarketSignalsClientOptions = {}): MarketSignalsClient {
  return new MarketSignalsClient(options);
}
