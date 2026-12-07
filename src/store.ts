// Access to the data files the build wrote.

export interface Store {
  /** The parsed file at a path relative to the data directory, or null when there is none. */
  get<T>(path: string): Promise<T | null>;
}

export class MemoryStore implements Store {
  constructor(private readonly files: Map<string, unknown>) {}

  async get<T>(path: string): Promise<T | null> {
    return (this.files.get(path) as T | undefined) ?? null;
  }
}

interface AssetFetcher {
  fetch(input: Request | string): Promise<Response>;
}

// The manifest and the search index are read by most calls and never change
// within one deployment, so one parsed copy per isolate is kept.
const KEPT = new Set(["manifest.json", "search.json"]);
const kept = new Map<string, Promise<unknown>>();

export class AssetStore implements Store {
  constructor(private readonly assets: AssetFetcher) {}

  get<T>(path: string): Promise<T | null> {
    if (!KEPT.has(path)) return this.read<T>(path);
    let pending = kept.get(path);
    if (!pending) {
      pending = this.read<T>(path).catch((error) => {
        kept.delete(path);
        throw error;
      });
      kept.set(path, pending);
    }
    return pending as Promise<T | null>;
  }

  private async read<T>(path: string): Promise<T | null> {
    const response = await this.assets.fetch(`https://assets.invalid/data/${path}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Data file ${path} could not be read (status ${response.status})`);
    return (await response.json()) as T;
  }
}
