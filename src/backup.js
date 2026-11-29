import { statuses, themes } from './data.js';
const plain = value => !!value && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string';
const date = value => text(value) && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
const strings = value => Array.isArray(value) && value.every(text);
const ids = value => text(value) && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
function unique(items, valid) {
  return Array.isArray(items) && items.every(item => plain(item) && ids(item.id) && valid(item))
    && new Set(items.map(item => item.id)).size === items.length;
}
export function validateBackup(data) {
  if (!plain(data) || data.format !== 'marginalia' || data.version !== 1 || !date(data.exportedAt)) return false;
  if (!unique(data.poems, p => text(p.title) && text(p.content) && text(p.excerpt) && text(p.category)
    && strings(p.tags) && Object.hasOwn(statuses, p.status) && typeof p.favorite === 'boolean'
    && date(p.createdAt) && date(p.updatedAt) && (p.lastOpenedAt === null || date(p.lastOpenedAt))
    && (p.deletedAt === null || date(p.deletedAt)) && Number.isSafeInteger(p.version) && p.version > 0
    && plain(p.appearance) && text(p.appearance.theme) && ['impact', 'breath', 'collage'].includes(p.appearance.motionPreset)
    && (p.archiveLocked === undefined || typeof p.archiveLocked === 'boolean')
    && p.visibility === 'private' && p.ownerId === 'local-user' && (p.demo === undefined || typeof p.demo === 'boolean'))) return false;
  const poemIds = new Set(data.poems.map(p => p.id));
  return unique(data.versions, v => poemIds.has(v.poemId) && date(v.savedAt) && text(v.title) && text(v.content))
    && unique(data.setlists, s => text(s.name) && s.ownerId === 'local-user' && date(s.updatedAt) && strings(s.poemIds) && s.poemIds.every(ids))
    && plain(data.settings) && Object.hasOwn(themes, data.settings.theme)
    && ['system', 'subtle', 'off'].includes(data.settings.motion);
}
