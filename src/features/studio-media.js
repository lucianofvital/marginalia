import { notebookKey } from '../data.js';

let connection;
function mediaDatabase() {
  if (!connection) connection = new Promise((resolve, reject) => {
    const request = indexedDB.open('marginalia-studio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('media');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch(error => { connection = null; throw error; });
  return connection;
}
async function transaction(id, mode, operation) {
  const key = notebookKey(id);
  const database = await mediaDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('media', mode);
    const request = operation(tx.objectStore('media'), key);
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}
export const getMedia = id => transaction(id, 'readonly', (store, key) => store.get(key));
export const saveMedia = (id, media) => transaction(id, 'readwrite', (store, key) => store.put(media, key));
export const removeMedia = id => transaction(id, 'readwrite', (store, key) => store.delete(key));

export async function prepareImage(file, isLogo) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Formato não aceito');
  const image = await createImageBitmap(file);
  try {
    const limit = isLogo ? 460 : 2048;
    const scale = Math.min(1, limit / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, isLogo ? 'image/png' : 'image/jpeg', .87));
    if (!blob) throw new Error('Imagem não processada');
    return blob;
  } finally { image.close(); }
}

export function coverPhoto(context, image, width, height, blur) {
  const padding = blur * 2;
  const scale = Math.max((width + padding * 2) / image.width, (height + padding * 2) / image.height);
  const drawnWidth = image.width * scale;
  const drawnHeight = image.height * scale;
  context.save();
  context.filter = blur ? `blur(${blur}px)` : 'none';
  context.drawImage(image, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
  context.restore();
}
