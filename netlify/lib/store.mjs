// One site wide Blobs store. Strong consistency so a save is always checked against the latest record.
import { getStore } from '@netlify/blobs';

let handle;
export const store = () => (handle ??= getStore({ name: 'w15_lead_desk', consistency: 'strong' }));

// Returns { data, etag } or null.
export async function readJSON(key) {
  const r = await store().getWithMetadata(key, { type: 'json' });
  return r ? { data: r.data, etag: r.etag } : null;
}

// Create only when the key does not exist. Returns the new etag, or null when the key was taken.
export async function createJSON(key, value) {
  const r = await store().setJSON(key, value, { onlyIfNew: true });
  return r.modified ? r.etag : null;
}

// Replace only when the stored record still has this etag. Returns the new etag, or null on a conflict.
export async function replaceJSON(key, value, etag) {
  // Fail closed: without an etag the write would be unconditional and could overwrite newer work.
  if (typeof etag !== 'string' || !etag) throw new Error(`No etag for ${key}: refusing an unconditional write`);
  const r = await store().setJSON(key, value, { onlyIfMatch: etag });
  return r.modified ? r.etag : null;
}

export const removeKey = (key) => store().delete(key);

// Keys and etags under a prefix, without reading any record.
export async function listKeys(prefix) {
  const { blobs } = await store().list({ prefix });
  return blobs;
}
