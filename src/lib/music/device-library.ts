import { titleFromName } from "@/lib/music/songs";

export interface Song {
  id: string;
  owner: string;
  title: string;
  addedAt: number;
  blob: Blob;
}

const DB = "noni-music";
const STORE = "songs";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: "id" }).createIndex("owner", "owner");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function listSongs(owner: string): Promise<Song[]> {
  const songs = await run("readonly", (store) => store.index("owner").getAll(owner) as IDBRequest<Song[]>);
  return songs.sort((a, b) => a.addedAt - b.addedAt);
}

export async function addSong(owner: string, file: File): Promise<Song> {
  const song: Song = {
    id: crypto.randomUUID(),
    owner,
    title: titleFromName(file.name),
    addedAt: Date.now(),
    blob: file,
  };
  await run("readwrite", (store) => store.put(song));
  return song;
}

const urls = new Map<string, string>();

export function songUrl(song: Song): string {
  const known = urls.get(song.id);
  if (known) return known;
  const url = URL.createObjectURL(song.blob);
  urls.set(song.id, url);
  return url;
}

export async function removeSong(id: string): Promise<void> {
  await run("readwrite", (store) => store.delete(id));
  const url = urls.get(id);
  if (url) URL.revokeObjectURL(url);
  urls.delete(id);
}
