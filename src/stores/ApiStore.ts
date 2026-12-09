import { action, makeObservable, observable, runInAction } from 'mobx';
import { ApiError } from '../api/client';
import { loadCurrentWinners, loadGame } from '../api/operations';

export type LoadStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';
interface Request<K> {
  key: K;
  controller: AbortController;
  promise: Promise<void>;
}

// One owner per feature. Callers share its pending promise, not independent cancellation leases.
export class Feature<K, T> {
  status: LoadStatus = 'idle';
  data: T | null = null;
  error: ApiError | null = null;
  private active: Request<K> | null = null;
  private lastKey: { key: K } | null = null;
  private disposed = false;

  constructor(private readonly fetchData: (key: K, signal: AbortSignal) => Promise<T>) {
    makeObservable(this, {
      status: observable, data: observable.ref, error: observable.ref,
      load: action, cancel: action, dispose: action,
    });
  }

  load(key: K): Promise<void> {
    if (this.disposed) return Promise.resolve();
    if (this.active && Object.is(this.active.key, key)) return this.active.promise;
    this.cancel();
    this.lastKey = { key };
    this.status = 'loading';
    const request: Request<K> = { key, controller: new AbortController(), promise: Promise.resolve() };
    this.active = request;
    request.promise = this.perform(request);
    return request.promise;
  }

  private async perform(request: Request<K>): Promise<void> {
    try {
      const data = await this.fetchData(request.key, request.controller.signal);
      runInAction(() => {
        if (this.active !== request) return;
        this.data = data;
        this.status = data === null || (Array.isArray(data) && data.length === 0) ? 'empty' : 'success';
      });
    } catch (error: unknown) {
      runInAction(() => {
        if (this.active !== request) return;
        this.error = error instanceof ApiError ? error : new ApiError('network', 'Unable to load API data.');
        this.status = 'error';
      });
    } finally {
      if (this.active === request) this.active = null;
    }
  }

  retry(): Promise<void> {
    return this.lastKey ? this.load(this.lastKey.key) : Promise.resolve();
  }

  cancel(): void {
    const request = this.active;
    this.active = null; // Invalidate before abort dispatches any callbacks.
    request?.controller.abort();
    this.data = null;
    this.error = null;
    this.status = 'idle';
  }

  dispose(): void {
    this.cancel();
    this.lastKey = null;
    this.disposed = true;
  }
}

export default class ApiStore {
  readonly currentWinners = new Feature((_key: void, signal: AbortSignal) => loadCurrentWinners(signal));
  readonly game = new Feature(loadGame);

  dispose(): void {
    this.currentWinners.dispose();
    this.game.dispose();
  }
}
