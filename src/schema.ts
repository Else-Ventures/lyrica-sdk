import { z } from 'zod';

const stringOrNumber = z.union([z.string(), z.number()]);
const booleanLike = z.union([z.boolean(), z.string(), z.number()]);

function parseJsonArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function parseNumberArray(value: unknown): number[] {
  return parseJsonArray(value).map((item) => Number(item)).filter((item) => !Number.isNaN(item));
}

function toBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes'].includes(normalized)) return true;
    if (['false', '0', 'no'].includes(normalized)) return false;
  }
  return undefined;
}

function optionalString(value: unknown): string | undefined {
  if (value == null) return undefined;
  const stringValue = String(value).trim();
  return stringValue.length > 0 ? stringValue : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  if (value == null || value === '') return undefined;
  const numberValue = Number(value);
  return Number.isNaN(numberValue) ? undefined : numberValue;
}

export const rawGammaMarketSchema = z.object({
  id: stringOrNumber,
  question: z.string().optional(),
  slug: z.string().optional(),
  active: booleanLike.optional(),
  closed: booleanLike.optional(),
  archived: booleanLike.optional(),
  enableOrderBook: booleanLike.optional(),
  liquidity: stringOrNumber.optional(),
  volume: stringOrNumber.optional(),
  volume24hr: stringOrNumber.optional(),
  endDate: z.string().optional(),
  startDate: z.string().optional(),
  eventId: stringOrNumber.optional(),
  conditionId: z.string().optional(),
  outcomes: z.unknown().optional(),
  outcomePrices: z.unknown().optional(),
}).passthrough();

export const normalizedOutcomeSchema = z.object({
  label: z.string(),
  price: z.number().optional(),
}).strict();

export const normalizedMarketSchema = z.object({
  id: z.string(),
  question: z.string(),
  slug: z.string().optional(),
  event_id: z.string().optional(),
  condition_id: z.string().optional(),
  active: z.boolean().optional(),
  closed: z.boolean().optional(),
  archived: z.boolean().optional(),
  enable_order_book: z.boolean().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  liquidity: z.number().optional(),
  volume: z.number().optional(),
  volume_24h: z.number().optional(),
  outcomes: z.array(normalizedOutcomeSchema),
}).strict();

export type RawGammaMarket = z.infer<typeof rawGammaMarketSchema>;
export type NormalizedOutcome = z.infer<typeof normalizedOutcomeSchema>;
export type NormalizedMarket = z.infer<typeof normalizedMarketSchema>;

export function normalizeMarket(raw: unknown): NormalizedMarket {
  const parsed = rawGammaMarketSchema.parse(raw);
  const outcomeLabels = parseJsonArray(parsed.outcomes);
  const outcomePrices = parseNumberArray(parsed.outcomePrices);
  const outcomes = outcomeLabels.map((label, index) => ({
    label,
    price: outcomePrices[index],
  }));

  return normalizedMarketSchema.parse({
    id: String(parsed.id),
    question: optionalString(parsed.question) ?? 'Unknown market',
    slug: optionalString(parsed.slug),
    event_id: parsed.eventId != null ? String(parsed.eventId) : undefined,
    condition_id: optionalString(parsed.conditionId),
    active: toBoolean(parsed.active),
    closed: toBoolean(parsed.closed),
    archived: toBoolean(parsed.archived),
    enable_order_book: toBoolean(parsed.enableOrderBook),
    start_date: optionalString(parsed.startDate),
    end_date: optionalString(parsed.endDate),
    liquidity: optionalNumber(parsed.liquidity),
    volume: optionalNumber(parsed.volume),
    volume_24h: optionalNumber(parsed.volume24hr),
    outcomes,
  });
}
