import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';


const entry = vi.hoisted(() => ({ render: vi.fn() }));
vi.mock('react-dom/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom/client')>();
  return { ...actual, default: { ...actual, createRoot: () => entry } };
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('cold-loads every dashboard route without starting the legacy database', async () => {
  vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql');
  const http = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ errors: [{ message: 'Synthetic API unavailable' }] })));
  vi.stubGlobal('fetch', http);
  const host = document.createElement('div');
  host.id = 'root';
  document.body.append(host);
  await import('../../../main');
  const app = entry.render.mock.calls[0][0] as ReactNode;
  for (const route of ['/', '/themes', '/themes/250', '/users', '/stats?tab=nominations']) {
    http.mockClear();
    window.history.replaceState(null, '', route);
    await act(async () => { render(app); });
    if (route === '/') expect(http).not.toHaveBeenCalled();
    else expect(http, route).toHaveBeenCalled();
    expect(http.mock.calls.every(([url]) => url === 'https://api.example.test/graphql'), route).toBe(true);
    cleanup();
  }
  host.remove();

});
