import { describe, expect, test } from 'vitest';
import { createClient, normalizeMarket } from '../src/index.js';

describe('market-signals', () => {
  test('normalizes a raw gamma market object', () => {
    const normalized = normalizeMarket({
      id: 123,
      question: 'Will BTC hit 100k?',
      slug: 'btc-100k',
      active: true,
      closed: false,
      archived: false,
      enableOrderBook: true,
      liquidity: '12034.55',
      volume: '64000.10',
      volume24hr: '3400.25',
      eventId: 77,
      conditionId: 'cond-1',
      outcomes: '["Yes","No"]',
      outcomePrices: '["0.42","0.58"]',
    });

    expect(normalized).toEqual({
      id: '123',
      question: 'Will BTC hit 100k?',
      slug: 'btc-100k',
      event_id: '77',
      condition_id: 'cond-1',
      active: true,
      closed: false,
      archived: false,
      enable_order_book: true,
      start_date: undefined,
      end_date: undefined,
      liquidity: 12034.55,
      volume: 64000.1,
      volume_24h: 3400.25,
      outcomes: [
        { label: 'Yes', price: 0.42 },
        { label: 'No', price: 0.58 },
      ],
    });
  });

  test('fetches and normalizes markets via the client', async () => {
    const fetchImpl: typeof fetch = async () => new Response(JSON.stringify([
      {
        id: 'm-1',
        question: 'Will ETH be above 5k?',
        outcomes: '["Yes","No"]',
        outcomePrices: '["0.2","0.8"]',
        enableOrderBook: true,
      },
    ]), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });

    const client = createClient({ fetchImpl, baseUrl: 'https://gamma-api.polymarket.com' });
    const markets = await client.listMarkets({ limit: 1, active: true });

    expect(markets).toHaveLength(1);
    expect(markets[0]?.question).toBe('Will ETH be above 5k?');
    expect(markets[0]?.outcomes[0]?.label).toBe('Yes');
  });
});
