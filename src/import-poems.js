import { unzipSync } from '../assets/vendor/fflate.mjs';
import { newPoem, normalize } from './data.js';

const maxText = 2 * 1024 * 1024;
const maxBatch = 20 * 1024 * 1024;
const decoder = new TextDecoder('utf-8', { fatal: true });
const encoder = new TextEncoder();
function classification(path) {
  const folders = path.split('/').slice(0, -1).map(normalize);
  if (folders.includes('poemas completos')) return { status: 'finished', category: 'Arquivo autoral', archiveLocked: true };
  if (folders.includes('poemas em construcao')) return { status: 'developing', category: 'Em construção' };
  return { status: 'draft', category: 'A classificar' };
}
export async function readPoemsZip(bytes) {
  if (bytes.byteLength > maxBatch) throw new Error('O ZIP ultrapassa o limite de 20 MB.');
  let size = 0;
  const files = unzipSync(bytes, { filter: entry => {
    if (entry.name.startsWith('__MACOSX/') || !/\.txt$/i.test(entry.name) || entry.name.split('/').some(part => part === '..' || part.startsWith('.'))) return false;
    size += entry.originalSize;
    if (entry.originalSize > maxText || size > maxBatch) throw new Error('O texto descompactado ultrapassa o limite de importação.');
    return true;
  } });
  const records = new Map();
  for (const [path, data] of Object.entries(files)) {
    const title = path.split('/').at(-1).slice(0, -4);
    const content = decoder.decode(data);
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify([title, content])));
    const id = 'txt-' + [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
    const record = newPoem({ id, title, content, excerpt: content.slice(0, 180), ...classification(path) });
    if (!records.has(id) || record.archiveLocked) records.set(id, record);
  }
  return [...records.values()];
}
