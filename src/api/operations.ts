import { ApiError, isRecord, requestGraphql } from './client';

export interface CurrentWinner {
  creationDate: string;
  developer: string | null;
  gameId: number;
  genres: string[] | null;
  imgUrl: string | null;
  nominationCount: number;
  nominationType: string;
  screenscraperId: string | null;
  systems: string[] | null;
  themeDescription: string | null;
  themeId: number;
  themeTitle: string;
  timeToBeat: number | null;
  title: string;
  year: string | null;
  yearCategory: string;
}

export interface ApiGame {
  id: number;
  title: string;
  titleUsa: string | null;
  titleEu: string | null;
  titleJp: string | null;
  titleWorld: string | null;
  titleOther: string | null;
  developer: string | null;
  genres: string[] | null;
  systems: string[] | null;
  year: string | null;
  imgUrl: string | null;
  timeToBeat: number | null;
  screenscraperId: string | null;
  igdbId: string | null;
}

const CURRENT_WINNERS = `query CurrentWinners($limit: Int!, $offset: Int!) {
  currentWinners(limit: $limit, offset: $offset) {
    creationDate developer gameId genres imgUrl nominationCount nominationType
    screenscraperId systems themeDescription themeId themeTitle timeToBeat title
    year yearCategory
  }
}`;
const GAME = `query Game($id: Int!) {
  game(id: $id) {
    id title titleUsa titleEu titleJp titleWorld titleOther developer genres systems
    year imgUrl timeToBeat screenscraperId igdbId
  }
}`;

function payloadError(): never {
  throw new ApiError('payload', 'API data does not match the operation contract.');
}
function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : payloadError();
}
function text(value: unknown): string {
  return typeof value === 'string' ? value : payloadError();
}
function nullableText(value: unknown): string | null {
  return value === null ? null : text(value);
}
function integer(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value)
    && value >= -2147483648 && value <= 2147483647 ? value : payloadError();
}
function nullableInteger(value: unknown): number | null {
  return value === null ? null : integer(value);
}
function strings(value: unknown): string[] | null {
  if (value === null) return null;
  if (!Array.isArray(value)) return payloadError();
  return Array.from(value, (item: unknown) => text(item));
}

// The sole wire-to-domain seam. Do not coerce IDs or nullable fields into legacy SQLite models.
function winner(value: unknown): CurrentWinner {
  const row = record(value);
  return {
    creationDate: text(row.creationDate), developer: nullableText(row.developer),
    gameId: integer(row.gameId), genres: strings(row.genres),
    imgUrl: nullableText(row.imgUrl), nominationCount: integer(row.nominationCount),
    nominationType: text(row.nominationType), screenscraperId: nullableText(row.screenscraperId),
    systems: strings(row.systems), themeDescription: nullableText(row.themeDescription),
    themeId: integer(row.themeId), themeTitle: text(row.themeTitle),
    timeToBeat: nullableInteger(row.timeToBeat), title: text(row.title),
    year: nullableText(row.year), yearCategory: text(row.yearCategory),
  };
}
function game(value: unknown): ApiGame | null {
  if (value === null) return null;
  const row = record(value);
  return {
    id: integer(row.id), title: text(row.title), titleUsa: nullableText(row.titleUsa),
    titleEu: nullableText(row.titleEu), titleJp: nullableText(row.titleJp),
    titleWorld: nullableText(row.titleWorld), titleOther: nullableText(row.titleOther),
    developer: nullableText(row.developer), genres: strings(row.genres), systems: strings(row.systems),
    year: nullableText(row.year), imgUrl: nullableText(row.imgUrl),
    timeToBeat: nullableInteger(row.timeToBeat), screenscraperId: nullableText(row.screenscraperId),
    igdbId: nullableText(row.igdbId),
  };
}

// Keep this single-root operation at 100 rows, below the default API complexity budget.
const PAGE_SIZE = 100;
const MAX_OFFSET = 100000;
export async function loadCurrentWinners(signal: AbortSignal): Promise<CurrentWinner[]> {
  const result: CurrentWinner[] = [];
  const seenPages = new Set<string>();
  for (let offset = 0; offset <= MAX_OFFSET; offset += PAGE_SIZE) {
    const data = await requestGraphql(CURRENT_WINNERS, { limit: PAGE_SIZE, offset }, signal);
    if (!Array.isArray(data.currentWinners)) return payloadError();
    if (data.currentWinners.length > PAGE_SIZE) {
      throw new ApiError('pagination', 'API page exceeded the requested limit.');
    }
    const page = Array.from(data.currentWinners, (item: unknown) => winner(item));
    if (page.length === PAGE_SIZE) {
      // No unique nomination ID is exposed here: do not deduplicate games or categories.
      const signature = JSON.stringify(page);
      if (seenPages.has(signature)) {
        throw new ApiError('pagination', 'API pagination did not progress.');
      }
      seenPages.add(signature);
    }
    result.push(...page);
    if (page.length < PAGE_SIZE) return result;
  }
  throw new ApiError('pagination', 'Complete dataset exceeds supported pagination range.');
}

export async function loadGame(id: number, signal: AbortSignal): Promise<ApiGame | null> {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new ApiError('input', 'Game ID must be a positive GraphQL Int.');
  }
  const data = await requestGraphql(GAME, { id }, signal);
  return game(data.game);
}

export const GAME_POOLS = {
  gotmRunnerUp: { nominationType: 'gotm', winner: false },
  gotmWinners: { nominationType: 'gotm', winner: true },
  retrobits: { nominationType: 'retro' },
  rpgRunnerUp: { nominationType: 'rpg', winner: false },
  rpgWinners: { nominationType: 'rpg', winner: true },
} as const;
export type GamePool = keyof typeof GAME_POOLS;
const POOL = `query GamesByNomination($nominationType: String!, $winner: Boolean, $limit: Int!, $offset: Int!) {
  gamesByNomination(nominationType: $nominationType, winner: $winner, limit: $limit, offset: $offset) {
    id title titleUsa titleEu titleJp titleWorld titleOther developer genres systems
    year imgUrl timeToBeat screenscraperId igdbId
  }
}`;

async function collection<T>(query: string, field: string, variables: Record<string, unknown>, parse: (value: unknown) => T, signal: AbortSignal): Promise<T[]> {
  const result: T[] = [];
  const seen = new Set<string>();
  for (let offset = 0; offset <= MAX_OFFSET; offset += PAGE_SIZE) {
    const data = await requestGraphql(query, { ...variables, limit: PAGE_SIZE, offset }, signal);
    const rows = data[field];
    if (!Array.isArray(rows)) return payloadError();
    if (rows.length > PAGE_SIZE) throw new ApiError('pagination', 'API page exceeded the requested limit.');
    const page = Array.from(rows, (item: unknown) => parse(item));
    const signature = JSON.stringify(page);
    if (page.length === PAGE_SIZE && seen.has(signature)) throw new ApiError('pagination', 'API pagination did not progress.');
    seen.add(signature);
    result.push(...page);
    if (page.length < PAGE_SIZE) return result;
  }
  throw new ApiError('pagination', 'Complete dataset exceeds supported pagination range.');
}

export async function loadGamePools(key: string, signal: AbortSignal): Promise<ApiGame[]> {
  const games = new Map<number, ApiGame>();
  for (const name of key ? key.split(',') : []) {
    if (!Object.prototype.hasOwnProperty.call(GAME_POOLS, name)) throw new ApiError('input', 'Unknown game pool.');
    const page = await collection(POOL, 'gamesByNomination', GAME_POOLS[name as GamePool], (row) => game(row) ?? payloadError(), signal);
    for (const item of page) games.set(item.id, item);
  }
  return [...games.values()];
}

export interface ApiNomination {
  gameId: number | null;
  title: string | null;
  userName: string | null;
  date: string | null;
  gameDescription: string | null;
  themeTitle: string | null;
  themeDescription: string | null;
  nominationType: string;
  winner: boolean;
}
const NOMINATIONS = `query GameNominations($gameId: Int!, $limit: Int!, $offset: Int!) {
  nominationDataByGameId(gameId: $gameId, limit: $limit, offset: $offset) {
    gameId title userName date gameDescription themeTitle themeDescription nominationType winner
  }
}`;
export async function loadGameNominations(gameId: number, signal: AbortSignal): Promise<ApiNomination[]> {
  return collection(NOMINATIONS, 'nominationDataByGameId', { gameId }, (value) => {
    const row = record(value);
    if (typeof row.winner !== 'boolean') return payloadError();
    return {
      gameId: nullableInteger(row.gameId), title: nullableText(row.title), userName: nullableText(row.userName),
      date: nullableText(row.date), gameDescription: nullableText(row.gameDescription), themeTitle: nullableText(row.themeTitle),
      themeDescription: nullableText(row.themeDescription), nominationType: text(row.nominationType), winner: row.winner,
    };
  }, signal);
}
