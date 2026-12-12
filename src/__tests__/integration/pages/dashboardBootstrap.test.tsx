import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import initializeDb from '../../../data/initDbClient';

const entry = vi.hoisted(() => ({ render: vi.fn() }));
vi.mock('react-dom/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom/client')>();
  return { ...actual, default: { ...actual, createRoot: () => entry } };
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('cold-loads every dashboard route without starting the legacy database', async () => {
  const legacy = vi.mocked(initializeDb);
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ errors: [{ message: 'Synthetic API unavailable' }] }))));
  const host = document.createElement('div');
  host.id = 'root';
  document.body.append(host);
  await import('../../../main');
  const app = entry.render.mock.calls[0][0] as ReactNode;
  for (const route of ['/', '/themes', '/themes/250', '/users', '/stats?tab=nominations']) {
    window.history.replaceState(null, '', route);
    await act(async () => { render(app); });
    expect(legacy, route).not.toHaveBeenCalled();
    cleanup();
  }
  host.remove();
});
