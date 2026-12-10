import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { runInAction } from 'mobx';
import RootContext, { RootStore } from '../../../stores/RootStore';
import Games from '../../../pages/Games/Games';
import Randomizer from '../../../pages/Randomizer/Randomizer';

const game = (id = 1) => ({ id, title: `Synthetic ${id}`, titleUsa: null, titleEu: 'Regional title', titleJp: null, titleWorld: null, titleOther: null, developer: null, genres: ['RPG'], systems: ['SNES'], year: null, imgUrl: null, timeToBeat: 12, screenscraperId: '9007199254740993', igdbId: null });
const http = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql');
  vi.stubGlobal('fetch', http);
  http.mockReset();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
function mount(page: JSX.Element) {
  const root = new RootStore();
  render(<RootContext.Provider value={root}><MemoryRouter>{page}</MemoryRouter></RootContext.Provider>);
  return root;
}
it('shows loading rather than an empty game pool while API requests are pending', () => {
  http.mockImplementation(() => new Promise(() => {}));
  mount(<Games />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading games');
  expect(http).toHaveBeenCalled();
});
it('loads all five nomination pools and searches a regional title with exact external IDs', async () => {
  http.mockImplementation(async (_url, init) => {
    const { query } = JSON.parse(init?.body as string);
    return new Response(JSON.stringify({ data: query.includes('gamesByNomination') ? { gamesByNomination: [game()] } : { nominationDataByGameId: [] } }));
  });
  mount(<Games />);
  expect(await screen.findByText('Regional title')).toBeInTheDocument();
  const calls = http.mock.calls.map(([, init]) => JSON.parse(init?.body as string).variables);
  expect(calls).toEqual(expect.arrayContaining([
    { nominationType: 'gotm', winner: true, limit: 100, offset: 0 },
    { nominationType: 'gotm', winner: false, limit: 100, offset: 0 },
    { nominationType: 'rpg', winner: true, limit: 100, offset: 0 },
    { nominationType: 'rpg', winner: false, limit: 100, offset: 0 },
    { nominationType: 'retro', limit: 100, offset: 0 },
  ]));
  expect(screen.getAllByText('Regional title')).toHaveLength(1);
});
it('keeps reroll disabled during loading and exposes an actionable retry on outage', async () => {
  http.mockRejectedValue(new TypeError('offline'));
  mount(<Randomizer />);
  expect(screen.getByRole('button', { name: 'Reroll' })).toBeDisabled();
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable');
  http.mockImplementation(async () => new Response(JSON.stringify({ data: { gamesByNomination: [] } })));
  screen.getByRole('button', { name: 'Retry' }).click();
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  expect(await screen.findByText(/There are no games left/)).toBeInTheDocument();
});
it('copies the exact ID when its decorative icon is clicked without hiding the game', async () => {
  const copy = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: copy } });
  http.mockImplementation(async () => new Response(JSON.stringify({ data: { gamesByNomination: [game()] } })));
  const root = mount(<Games />);
  const button = await screen.findByRole('button', { name: 'Copy' });
  fireEvent.click(button.querySelector('i')!);
  expect(copy).toHaveBeenCalledWith('9007199254740993');
  expect(root.settingsStore.hiddenGames).toEqual([]);
});
it('opens game details from the focused title using the keyboard', async () => {
  http.mockImplementation(async (_url, init) => {
    const { query } = JSON.parse(init?.body as string);
    return new Response(JSON.stringify({ data: query.includes('gamesByNomination') ? { gamesByNomination: [game()] } : { nominationDataByGameId: [] } }));
  });
  mount(<Games />);
  const title = await screen.findByText('Regional title');
  title.focus();
  fireEvent.keyDown(title, { key: 'Enter' });
  expect(await screen.findByTestId('game-display')).toBeInTheDocument();
});

it('filters by regional search and HLTB without refetching or persisting filters', async () => {
  http.mockImplementation(async () => new Response(JSON.stringify({ data: { gamesByNomination: [game(1), { ...game(2), titleEu: 'Different region', timeToBeat: 24 }] } })));
  const root = mount(<Games />);
  expect(await screen.findByText('Different region')).toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText('game title'), { target: { value: 'different REGION' } });
  expect(screen.queryByText('Regional title')).not.toBeInTheDocument();
  expect(screen.getByText('Different region')).toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText('game title'), { target: { value: '' } });
  runInAction(() => root.settingsStore.setHltbFilter([12, 12]));
  await waitFor(() => expect(screen.queryByText('Different region')).not.toBeInTheDocument());
  expect(screen.getByText('Regional title')).toBeInTheDocument();
  expect(http).toHaveBeenCalledTimes(5);
});

it('navigates to the last display page after narrowing a complete API pool', async () => {
  http.mockImplementation(async (_url, init) => {
    const { variables } = JSON.parse(init?.body as string);
    const rows = Array.from({ length: 101 }, (_, i) => ({ ...game(i + 1), titleEu: null, title: `Pagination ${i + 1}` }));
    return new Response(JSON.stringify({ data: { gamesByNomination: rows.slice(variables.offset, variables.offset + variables.limit) } }));
  });
  mount(<Games />);
  expect(await screen.findByText('Pagination 1')).toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText('game title'), { target: { value: 'Pagination 101' } });
  expect(await screen.findByText('Pagination 101')).toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText('game title'), { target: { value: 'Pagination' } });
  fireEvent.click(await screen.findByText('11'));
  expect(await screen.findByText('Pagination 101')).toBeInTheDocument();
  expect(screen.queryByText('Pagination 1')).not.toBeInTheDocument();
});

it('discards a late pool response after all pools are deselected', async () => {
  let finishOld!: (response: Response) => void;
  let signal: AbortSignal | undefined;
  http.mockImplementation(async (_url, init) => {
    signal = init?.signal as AbortSignal;
    return new Promise<Response>((resolve) => { finishOld = resolve; });
  });
  const root = mount(<Games />);
  runInAction(() => {
    root.settingsStore.toggleGotmRunnerUp(); root.settingsStore.toggleGotmWinners();
    root.settingsStore.toggleRetrobits(); root.settingsStore.toggleRpgRunnerUp(); root.settingsStore.toggleRpgWinners();
  });
  expect(await screen.findByText('No games match these settings.')).toBeInTheDocument();
  expect(signal?.aborted).toBe(true);
  await act(async () => { finishOld(new Response(JSON.stringify({ data: { gamesByNomination: [game()] } }))); });
  expect(screen.queryByText('Regional title')).not.toBeInTheDocument();
  expect(screen.getByText('No games match these settings.')).toBeInTheDocument();
});

it('hides and unhides through the actual settings store while preserving only existing persistence', async () => {
  const stored = new Map<string, string>();
  const read = vi.spyOn(localStorage, 'getItem').mockImplementation((key) => stored.get(key) ?? null);
  const write = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => { stored.set(key, value); });
  http.mockImplementation(async () => new Response(JSON.stringify({ data: { gamesByNomination: [game()] } })));
  const root = mount(<Games />);
  fireEvent.click(await screen.findByRole('button', { name: 'Hide' }));
  await waitFor(() => expect(screen.queryByText('Regional title')).not.toBeInTheDocument());
  expect(localStorage.getItem('completed')).toBe('[1]');
  runInAction(() => root.settingsStore.toggleHiddenGames());
  fireEvent.click(await screen.findByRole('button', { name: 'Unhide' }));
  expect(localStorage.getItem('completed')).toBe('[]');
  root.settingsStore.setMyUserName('Synthetic player');
  const reloaded = new RootStore().settingsStore;
  expect(reloaded.hiddenGames).toEqual([]);
  expect(reloaded.myUserName).toBe('Synthetic player');
  expect(reloaded.includeHiddenGames).toBe(false);
  expect(reloaded.hltbFilter).toEqual([0, Number.MAX_SAFE_INTEGER]);
  expect([...stored.keys()].sort()).toEqual(['completed', 'userName']);
  read.mockReset();
  write.mockReset();
});
