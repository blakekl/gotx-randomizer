import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import GameDetails from '../../../pages/Games/GameDetails';
import GameDisplay from '../../../pages/Randomizer/GameDisplay/GameDisplay';

const game = { id: 1, title: 'Fallback title', titleUsa: null, titleEu: null, titleJp: null, titleWorld: null, titleOther: null, developer: null, genres: ['RPG'], systems: ['SNES', 'PC'], year: null, imgUrl: null, timeToBeat: null, screenscraperId: '9007199254740993', igdbId: null };
const http = vi.fn<typeof fetch>();
beforeEach(() => { vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql'); vi.stubGlobal('fetch', http); http.mockReset(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
it('loads a direct game from the API and displays fallback title and lossless ID', async () => {
  http.mockImplementation(async (_url, init) => {
    const { query } = JSON.parse(init?.body as string);
    return new Response(JSON.stringify({ data: query.includes('query Game(') ? { game } : { nominationDataByGameId: [{ gameId: 1, title: 'Fallback title', userName: 'Synthetic nominator', date: '2026-01-01', gameDescription: 'Synthetic nomination', themeTitle: 'Synthetic theme', themeDescription: null, nominationType: 'gotm', winner: true }] } }));
  });
  render(<MemoryRouter initialEntries={['/games/1']}><Routes><Route path="/games/:gameId" element={<GameDetails />} /></Routes></MemoryRouter>);
  expect(await screen.findByRole('heading', { name: 'Fallback title' })).toBeInTheDocument();
  expect(screen.getByText('9007199254740993')).toBeInTheDocument();
  expect(screen.getByText('SNES, PC')).toBeInTheDocument();
  expect(await screen.findByText('Synthetic nomination')).toBeInTheDocument();
});
it('never renders an old direct game after navigation even when its response ignores abort', async () => {
  let finishOld!: (response: Response) => void;
  let oldSignal: AbortSignal | undefined;
  http.mockImplementation(async (_url, init) => {
    const { query, variables } = JSON.parse(init?.body as string);
    if (!query.includes('query Game(')) return new Response(JSON.stringify({ data: { nominationDataByGameId: [] } }));
    if (variables.id === 1) {
      oldSignal = init?.signal as AbortSignal;
      return new Promise<Response>((resolve) => { finishOld = resolve; });
    }
    return new Response(JSON.stringify({ data: { game: { ...game, id: 2, title: 'New destination' } } }));
  });
  render(<MemoryRouter initialEntries={['/games/1']}><Link to="/games/2">Next game</Link><Routes><Route path="/games/:gameId" element={<GameDetails />} /></Routes></MemoryRouter>);
  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  fireEvent.click(screen.getByRole('link', { name: 'Next game' }));
  expect(oldSignal?.aborted).toBe(true);
  expect(await screen.findByRole('heading', { name: 'New destination' })).toBeInTheDocument();
  await act(async () => { finishOld(new Response(JSON.stringify({ data: { game } }))); });
  expect(screen.queryByRole('heading', { name: 'Fallback title' })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'New destination' })).toBeInTheDocument();
});

it('does not turn nomination transport failure into an empty nomination list', async () => {
  http.mockRejectedValue(new TypeError('offline'));
  render(<GameDisplay game={game} />);
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
});
