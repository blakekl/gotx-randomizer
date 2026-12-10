import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { useFeature } from '../../../api/useFeature';

afterEach(cleanup);
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}
it('hides previous data immediately on a navigation key change and ignores late results', async () => {
  const first = deferred<string>();
  const second = deferred<string>();
  const signals: AbortSignal[] = [];
  const load = vi.fn((key: number, signal: AbortSignal) => { signals.push(signal); return key === 1 ? first.promise : second.promise; });
  const { result, rerender, unmount } = renderHook(({ id }) => useFeature(load, id), { initialProps: { id: 1 } });
  rerender({ id: 2 });
  expect(signals[0].aborted).toBe(true);
  expect(result.current.data).toBeNull();
  await act(async () => { second.resolve('second'); });
  await waitFor(() => expect(result.current.data).toBe('second'));
  await act(async () => { first.resolve('stale'); });
  expect(result.current.data).toBe('second');
  unmount();
});
it('aborts on unmount and cannot publish a late pool completion', async () => {
  const pending = deferred<string[]>();
  let signal!: AbortSignal;
  const load = (_key: string, ownedSignal: AbortSignal) => { signal = ownedSignal; return pending.promise; };
  const { result, unmount } = renderHook(() => useFeature(load, 'gotmWinners'));
  const feature = result.current;
  unmount();
  expect(signal.aborted).toBe(true);
  await act(async () => { pending.resolve(['late']); });
  expect(feature.data).toBeNull();
  expect(feature.status).toBe('idle');
});
