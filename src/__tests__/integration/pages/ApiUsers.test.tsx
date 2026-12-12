import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RootContext, { RootStore } from '../../../stores/RootStore';
import Users from '../../../pages/Users/Users';
import UserDisplay from '../../../pages/Users/UserDisplay/UserDisplay';

const http = vi.fn<typeof fetch>();
const member = (id: number) => ({ id, name: `Member ${id}`, earnedPoints: 3.5, rank: id, nominations: 3, wins: 1, successRate: 100 / 3 });
beforeEach(() => {
  vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql');
  vi.stubGlobal('fetch', http);
  http.mockReset();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
function mount() {
  const root = new RootStore();
  // A legacy store returning no rows makes the pre-migration behavior observable.
  root.dbStore = { getNominationSuccessPercentByUser: () => [] } as unknown as RootStore['dbStore'];
  render(<RootContext.Provider value={root}><MemoryRouter><Users /></MemoryRouter></RootContext.Provider>);
}
it('shows pending member loading rather than an empty successful table', () => {
  http.mockImplementation(() => new Promise(() => {}));
  mount();
  expect(screen.getByRole('status')).toHaveTextContent('Loading members');
});
it('searches members beyond the first API page without truncating fractional points', async () => {
  http.mockImplementation(async (_url, init) => {
    const { variables } = JSON.parse(init?.body as string);
    const rows = Array.from({ length: 101 }, (_, index) => member(index + 2));
    return new Response(JSON.stringify({ data: { nominationSuccessPercentByUser: rows.slice(variables.offset, variables.offset + variables.limit) } }));
  });
  mount();
  await waitFor(() => expect(http).toHaveBeenCalledTimes(2));
  fireEvent.change(screen.getByPlaceholderText('user name'), { target: { value: 'Member 102' } });
  expect(await screen.findByText('Member 102')).toBeInTheDocument();
  expect(screen.getByText('3.5')).toBeInTheDocument();
});
it('offers Retry after a network failure and distinguishes successful empty members', async () => {
  http.mockRejectedValue(new TypeError('offline'));
  mount();
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable');
  http.mockResolvedValue(new Response(JSON.stringify({ data: { nominationSuccessPercentByUser: [] } })));
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('No members found.')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('loads member completion half points and RPG achievement points', async () => {
  http.mockImplementation(async (_url, init) => {
    const { query } = JSON.parse(init?.body as string);
    const data = query.includes('completionsByUserId') ? { completionsByUserId: [
      { id: 1, title: 'Half point', date: '2025-01-01', nominationType: 'retro', themeId: 200, rpgAchievements: false },
      { id: 2, title: 'Achievement', date: '2025-01-01', nominationType: 'rpg', themeId: 201, rpgAchievements: true },
    ] } : { nominationDataByUserId: [] };
    return new Response(JSON.stringify({ data }));
  });
  const root = new RootStore();
  root.dbStore = { getNominationsByUser: () => [], getCompletionsByUserId: () => [] } as unknown as RootStore['dbStore'];
  render(<RootContext.Provider value={root}><UserDisplay user={member(2)} /></RootContext.Provider>);
  fireEvent.click(screen.getByText('Completions'));
  expect(await screen.findByText('Half point')).toBeInTheDocument();
  expect(screen.getByText('½')).toBeInTheDocument();
  expect(screen.getByText('3.5')).toBeInTheDocument();
  expect(screen.getByText('3')).toBeInTheDocument();
});

it('renders member nominations from the public API', async () => {
  http.mockImplementation(async (_url, init) => {
    const { query } = JSON.parse(init?.body as string);
    return new Response(JSON.stringify({ data: query.includes('nominationDataByUserId') ? { nominationDataByUserId: [
      { gameId: 1, title: 'Public nomination', userName: 'Member 2', date: '2025-01-01', gameDescription: null, themeTitle: 'Published theme', themeDescription: null, nominationType: 'gotm', winner: true },
    ] } : { completionsByUserId: [] } }));
  });
  const root = new RootStore();
  root.dbStore = { getNominationsByUser: () => [], getCompletionsByUserId: () => [] } as unknown as RootStore['dbStore'];
  render(<RootContext.Provider value={root}><UserDisplay user={member(2)} /></RootContext.Provider>);
  expect(await screen.findByText('Public nomination')).toBeInTheDocument();
});

it('cannot publish a late completion response for a previously selected member', async () => {
  let release!: (response: Response) => void;
  http.mockImplementation(async (_url, init) => {
    const { query, variables } = JSON.parse(init?.body as string);
    if (query.includes('nominationDataByUserId')) return new Response(JSON.stringify({ data: { nominationDataByUserId: [] } }));
    if (variables.userId === 2) return new Promise<Response>((resolve) => { release = resolve; });
    return new Response(JSON.stringify({ data: { completionsByUserId: [{ id: 3, title: 'Current member completion', date: '2025-01-01', nominationType: 'retro', themeId: 200, rpgAchievements: false }] } }));
  });
  const view = render(<UserDisplay user={member(2)} />);
  await waitFor(() => expect(release).toBeDefined());
  view.rerender(<UserDisplay user={member(3)} />);
  fireEvent.click(screen.getByText('Completions'));
  expect(await screen.findByText('Current member completion')).toBeInTheDocument();
  await act(async () => {
    release(new Response(JSON.stringify({ data: { completionsByUserId: [{ id: 2, title: 'Stale member completion', date: '2025-01-01', nominationType: 'retro', themeId: 200, rpgAchievements: false }] } })));
  });
  await waitFor(() => expect(screen.queryByText('Stale member completion')).not.toBeInTheDocument());
  expect(screen.getByText('Current member completion')).toBeInTheDocument();
});

it('keeps successful nominations available when the independent completion panel fails', async () => {
  http.mockImplementation(async (_url, init) => {
    const { query } = JSON.parse(init?.body as string);
    return new Response(JSON.stringify(query.includes('nominationDataByUserId') ? { data: { nominationDataByUserId: [
      { gameId: 1, title: 'Retained nomination', userName: 'Member 2', date: '2025-01-01', gameDescription: null, themeTitle: 'Published theme', themeDescription: null, nominationType: 'gotm', winner: true },
    ] } } : { errors: [{ message: 'Synthetic completion failure' }] }));
  });
  render(<UserDisplay user={member(2)} />);
  expect(await screen.findByText('Retained nomination')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Completions'));
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.queryByText('No completions found.')).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('Nominations'));
  expect(screen.getByText('Retained nomination')).toBeInTheDocument();
});
