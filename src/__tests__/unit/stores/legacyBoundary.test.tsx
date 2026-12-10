import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import RootContext, { RootStore } from '../../../stores/RootStore';
import { LegacyBoundary } from '../../../LegacyBoundary';

afterEach(cleanup);
it('withholds legacy consumers until initialization succeeds and offers retry after failure', async () => {
  const root = new RootStore();
  let finish!: () => void;
  const pending = new Promise<void>((resolve) => { finish = resolve; });
  const load = vi.spyOn(root, 'loadLegacy').mockReturnValueOnce(pending).mockRejectedValueOnce(new Error('unavailable')).mockResolvedValueOnce();
  const view = render(<RootContext.Provider value={root}><LegacyBoundary><p>Legacy content</p></LegacyBoundary></RootContext.Provider>);
  expect(screen.getByRole('status')).toHaveTextContent('Loading legacy database');
  expect(screen.queryByText('Legacy content')).not.toBeInTheDocument();
  finish();
  expect(await screen.findByText('Legacy content')).toBeInTheDocument();
  view.unmount();
  render(<RootContext.Provider value={root}><LegacyBoundary><p>Legacy content</p></LegacyBoundary></RootContext.Provider>);
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.queryByText('Legacy content')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('Legacy content')).toBeInTheDocument();
  expect(load).toHaveBeenCalledTimes(3);
});
