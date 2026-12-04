import { AlbumProject, MediaItem } from '../types/album';

const DB_NAME = 'krono_studio_db';
const DB_VERSION = 1;
const STORE_ALBUMS = 'albums';
const STORE_BLOBS = 'media_blobs';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ALBUMS)) {
        db.createObjectStore(STORE_ALBUMS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveMediaBlob(id: string, blob: Blob): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).put({ id, blob });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.warn('IndexedDB blob save failed:', err);
  }
}

export async function getMediaBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openDatabase();
    const record = await new Promise<{ id: string; blob: Blob } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_BLOBS, 'readonly');
        const req = tx.objectStore(STORE_BLOBS).get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }
    );
    db.close();
    return record?.blob ?? null;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore cleanup error
  }
}

export async function saveActiveAlbum(album: AlbumProject): Promise<void> {
  try {
    const db = await openDatabase();
    const serializable: AlbumProject = {
      ...album,
      customAudioUrl: album.customAudioUrl?.startsWith('blob:')
        ? '__idb_audio__'
        : album.customAudioUrl,
      items: album.items.map((item) => ({
        ...item,
        url: item.isStarterAsset || !item.url.startsWith('blob:') ? item.url : '__idb_blob__',
      })),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ALBUMS, 'readwrite');
      tx.objectStore(STORE_ALBUMS).put({ ...serializable, storageKey: 'active' });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.warn('IndexedDB album save failed:', err);
  }
}

export async function loadActiveAlbum(): Promise<AlbumProject | null> {
  try {
    const db = await openDatabase();
    const all = await new Promise<AlbumProject[]>((resolve, reject) => {
      const tx = db.transaction(STORE_ALBUMS, 'readonly');
      const req = tx.objectStore(STORE_ALBUMS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (!all.length) return null;
    const saved = all[0];

    const hydratedItems: MediaItem[] = [];
    for (const item of saved.items) {
      if (item.url === '__idb_blob__') {
        const blob = await getMediaBlob(item.id);
        if (blob) {
          hydratedItems.push({ ...item, url: URL.createObjectURL(blob) });
        }
      } else {
        hydratedItems.push(item);
      }
    }

    let customAudioUrl = saved.customAudioUrl;
    if (customAudioUrl === '__idb_audio__') {
      const audioBlob = await getMediaBlob(`${saved.id}_audio`);
      customAudioUrl = audioBlob ? URL.createObjectURL(audioBlob) : undefined;
    }

    return {
      ...saved,
      customAudioUrl,
      items: hydratedItems,
    };
  } catch {
    return null;
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function serializeAlbumForSharing(album: AlbumProject): Promise<AlbumProject> {
  const serializedItems: MediaItem[] = [];
  for (const item of album.items) {
    if (item.url.startsWith('blob:')) {
      const blob = await getMediaBlob(item.id);
      if (blob && blob.size <= 14 * 1024 * 1024) {
        const dataUrl = await blobToDataUrl(blob);
        serializedItems.push({ ...item, url: dataUrl });
      } else if (!blob) {
        const resp = await fetch(item.url);
        const fetchedBlob = await resp.blob();
        if (fetchedBlob.size <= 14 * 1024 * 1024) {
          serializedItems.push({ ...item, url: await blobToDataUrl(fetchedBlob) });
        }
      }
    } else {
      serializedItems.push(item);
    }
  }

  let customAudioUrl = album.customAudioUrl;
  if (customAudioUrl && customAudioUrl.startsWith('blob:')) {
    const audioBlob = await getMediaBlob(`${album.id}_audio`);
    if (audioBlob && audioBlob.size <= 10 * 1024 * 1024) {
      customAudioUrl = await blobToDataUrl(audioBlob);
    } else {
      customAudioUrl = undefined;
    }
  }

  return {
    ...album,
    customAudioUrl,
    items: serializedItems,
  };
}
