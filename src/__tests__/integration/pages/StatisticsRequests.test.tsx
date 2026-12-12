import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import Statistics from '../../../pages/Statistics/Statistics';
import { StrictMode } from 'react';

vi.mock('../../../pages/Statistics/Chart', () => ({
  default: ({ data, title }: { data: { label: string; value: number }[]; title: string }) => <div data-testid={title}>{JSON.stringify(data)}</div>,
}));
const http = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql');
  vi.stubGlobal('fetch', http);
  http.mockReset();
  http.mockImplementation(async (_url, init) => {
    const { query } = JSON.parse(init?.body as string);
    const data: Record<string, unknown> = {};
    for (const match of query.matchAll(/(?:(\w+):\s*)?(\w+)\(limit:[^)]*\)\s*\{\s*(\w+)\s+(\w+)\s*\}/g)) {
      data[match[1] || match[2]] = [{ [match[3]]: 'Synthetic row', [match[4]]: 3 }];
    }
    return new Response(JSON.stringify({ data }));
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const mount = () => render(<MemoryRouter initialEntries={['/stats?tab=nominations']}><Statistics /></MemoryRouter>);
it('supports Tab and Enter navigation through every statistics tab without losing completed results', async () => {
  const user = userEvent.setup();
  const Location = () => <output data-testid="location">{useLocation().search}</output>;
  render(<MemoryRouter initialEntries={['/stats?tab=ttb&extra=old']}><Statistics /><Location /></MemoryRouter>);
  await waitFor(() => expect(screen.getByTestId('Longest Months')).toHaveTextContent('Synthetic row'));

  const tabs = [
    ['Nominations', 'nominations', 'Most Nominations Before Win'],
    ['Completions', 'completions', 'Most Completed Games - ALL'],
    ['Time to Beat', 'ttb', 'Longest Months'],
  ];
  for (const [label, tab, title] of tabs) {
    await user.tab();
    const control = screen.getByText(label, { selector: 'a' });
    expect(control).toHaveFocus();
    expect(control).toHaveAttribute('href', `/stats?tab=${tab}`);
    await user.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByTestId(title)).toHaveTextContent('Synthetic row'));
    expect(screen.getByTestId('location')).toHaveTextContent(`?tab=${tab}`);
    expect(screen.getByTestId('location')).not.toHaveTextContent('extra');
    expect(control.closest('li')).toHaveClass('is-active');
    for (const [, otherTab, otherTitle] of tabs) {
      if (otherTab !== tab) expect(screen.queryByTestId(otherTitle)).toBeNull();
    }
  }
  expect(http).toHaveBeenCalledTimes(3);

  // Return through already completed tabs using keyboard only.
  await user.tab({ shift: true });
  await user.keyboard('{Enter}');
  expect(screen.getByTestId('Most Completed Games - ALL')).toHaveTextContent('Synthetic row');
  await user.tab({ shift: true });
  await user.keyboard('{Enter}');
  expect(screen.getByTestId('Most Nominations Before Win')).toHaveTextContent('Synthetic row');
  expect(http).toHaveBeenCalledTimes(3);
});

it('batches each cold tab and makes no HTTP requests on completed tab revisits', async () => {
  mount();
  await waitFor(() => expect(screen.getByTestId('Most Nominations Before Win')).toHaveTextContent('Synthetic row'));
  expect(http).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText('Completions', { selector: 'a' }));
  await waitFor(() => expect(screen.getByTestId('Most Completed Games - ALL')).toHaveTextContent('Synthetic row'));
  expect(http).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByText('Time to Beat', { selector: 'a' }));
  await waitFor(() => expect(screen.getByTestId('Longest Months')).toHaveTextContent('Synthetic row'));
  expect(http).toHaveBeenCalledTimes(3);
  for (let cycle = 0; cycle < 6; cycle++) {
    for (const tab of ['Nominations', 'Completions', 'Time to Beat']) fireEvent.click(screen.getByText(tab, { selector: 'a' }));
  }
  expect(http).toHaveBeenCalledTimes(3);
});

it('discards the completed cache on route unmount', async () => {
  const first = mount();
  await waitFor(() => expect(screen.getByTestId('Most Nominations Before Win')).toHaveTextContent('Synthetic row'));
  first.unmount();
  mount();
  await waitFor(() => expect(screen.getByTestId('Most Nominations Before Win')).toHaveTextContent('Synthetic row'));
  expect(http).toHaveBeenCalledTimes(2);
});

for (const failure of ['429', 'network', 'malformed']) {
  it(`requires one explicit retry after ${failure} and never caches a failed attempt`, async () => {
    if (failure === 'network') http.mockRejectedValueOnce(new Error('offline'));
    else http.mockResolvedValueOnce(failure === '429' ? new Response('', { status: 429 }) : new Response('{"data":{}}'));
    mount();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(http).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('Most Nominations Before Win')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByTestId('Most Nominations Before Win')).toHaveTextContent('Synthetic row'));
    expect(http).toHaveBeenCalledTimes(2);
  });
}

it('cancels departed work and ignores its late response while retaining complete other tabs', async () => {
  let finish!: (response: Response) => void;
  let obsolete!: AbortSignal;
  http.mockImplementationOnce((_url, init) => {
    obsolete = init?.signal as AbortSignal;
    return new Promise(resolve => { finish = resolve; });
  });
  const view = mount();
  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  // Same-owner rerenders must not amplify its pending request.
  view.rerender(<MemoryRouter><Statistics /></MemoryRouter>);
  expect(http).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText('Time to Beat', { selector: 'a' }));
  await waitFor(() => expect(screen.getByTestId('Longest Months')).toHaveTextContent('Synthetic row'));
  expect(obsolete.aborted).toBe(true);
  finish(new Response('{"data":{}}'));
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  expect(screen.queryByTestId('Most Nominations Before Win')).toBeNull();
  fireEvent.click(screen.getByText('Nominations', { selector: 'a' }));
  await waitFor(() => expect(screen.getByTestId('Most Nominations Before Win')).toHaveTextContent('Synthetic row'));
  expect(http).toHaveBeenCalledTimes(3);
});

it('recovers from StrictMode effect cancellation without caching incomplete results', async () => {
  render(<StrictMode><MemoryRouter><Statistics /></MemoryRouter></StrictMode>);
  await waitFor(() => expect(screen.getByTestId('Most Nominations Before Win')).toHaveTextContent('Synthetic row'));
  expect(http.mock.calls.filter(([, init]) => !(init?.signal as AbortSignal).aborted)).toHaveLength(1);
});
