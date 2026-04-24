import { createClient } from '../src/index.js';

const slug = process.argv[2];
const client = createClient();

if (slug) {
  const market = await client.getMarketBySlug(slug);

  if (!market) {
    console.log(`No market found for slug: ${slug}`);
    process.exit(0);
  }

  console.log(JSON.stringify(market, null, 2));
  process.exit(0);
}

const markets = await client.listMarkets({ active: true, closed: false, limit: 1 });
console.log(JSON.stringify(markets[0] ?? null, null, 2));
