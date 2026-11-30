const iso = () => new Date().toISOString();
export const statuses = { fragment: 'Fragmento', draft: 'Rascunho', developing: 'Em desenvolvimento', finished: 'Finalizado' };
export const themes = { dark: 'Carvão', light: 'Papel', sand: 'Areia', night: 'Noite' };
export const settingsDefault = { theme: 'dark', motion: 'system', readingFont: 'serif', readingSize: 'regular', readingSpace: 'regular', startPage: 'criar' };
export const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');
export function newPoem(fields = {}) {
  return {
    id: crypto.randomUUID(), ownerId: 'local-user', title: '', content: '', excerpt: '',
    tags: [], category: '', status: 'draft', favorite: false, visibility: 'private',
    createdAt: iso(), updatedAt: iso(), lastOpenedAt: null, deletedAt: null, version: 1,
    appearance: { theme: 'default', motionPreset: 'impact' }, ...fields
  };
}
const databases = new Map();
const recordStores = ['poems', 'versions', 'setlists'];
let notebook = 'marginalia';
let scope = 'visitante';
let userId;

function database(name) {
  if (!databases.has(name)) databases.set(name, new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const table of recordStores) {
        const store = db.createObjectStore(table, { keyPath: 'id' });
        if (table === 'versions') store.createIndex('poemId', 'poemId');
      }
      db.createObjectStore('settings');
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => { request.result.close(); databases.delete(name); };
      resolve(request.result);
    };
    request.onerror = () => { databases.delete(name); reject(request.error); };
    request.onblocked = () => reject(new Error('Feche outras abas do Marginalia para liberar o armazenamento.'));
  }));
  return databases.get(name);
}

export function notebookKey(key) { return 'marginalia/' + scope + '/' + key; }
export function notebookUserId() { return userId; }

async function savedSetting(name, key) {
  const db = await database(name);
  return new Promise((resolve, reject) => {
    const tx = db.transaction('settings');
    const request = tx.objectStore('settings').get(key);
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}

async function snapshot(name) {
  const db = await database(name);
  const tables = [...recordStores, 'settings'];
  return new Promise((resolve, reject) => {
    const tx = db.transaction(tables);
    const requests = Object.fromEntries(recordStores.map(table => [table, tx.objectStore(table).getAll()]));
    const source = tx.objectStore('settings');
    const keys = source.getAllKeys();
    const values = source.getAll();
    tx.oncomplete = () => resolve({
      ...Object.fromEntries(recordStores.map(table => [table, requests[table].result])),
      settings: new Map(keys.result.map((key, index) => [key, values.result[index]]))
    });
    tx.onabort = () => reject(tx.error);
  });
}

export async function useNotebook(user, projectUrl) {
  userId = user?.id;
  scope = userId ? 'conta-' + userId : 'visitante';
  notebook = 'marginalia-' + scope;
  const owner = await savedSetting('marginalia', 'cloud-owner');
  const eligible = owner ? Boolean(userId && owner === projectUrl + '/' + userId) : !userId;
  if (!eligible) return;
  if (!await savedSetting(notebook, 'legacy-migrated')) {
    const legacy = await snapshot('marginalia');
    await transact([...recordStores, 'settings'], 'readwrite', store => {
      const settings = store('settings');
      const check = settings.get('legacy-migrated');
      check.onsuccess = () => {
        if (check.result) return;
        const poems = legacy.poems.filter(item => !item.demo && (item.content.trim() || item.title.trim()));
        const keep = new Set(poems.map(item => item.id));
        const records = { poems, versions: legacy.versions.filter(item => keep.has(item.poemId)), setlists: legacy.setlists };
        for (const name of recordStores) {
          for (const item of records[name]) {
            const table = store(name);
            const found = table.get(item.id);
            found.onsuccess = () => { if (!found.result) table.add(item); };
          }
        }
        for (const [key, value] of legacy.settings) {
          if (key === 'preferences' || (userId && (key === 'cloud-owner' || String(key).startsWith('cloud-poem/')))) settings.put(value, key);
          if (typeof key === 'string' && key.startsWith('recording/') && keep.has(key.slice('recording/'.length))) {
            const audio = settings.get(key);
            audio.onsuccess = () => { if (!audio.result) settings.put(value, key); };
          }
        }
        settings.put(true, 'legacy-migrated');
      };
    });
  }
  try {
    for (const key of Object.keys(localStorage).filter(key => key.startsWith('marginalia-'))) {
      if (!/^(marginalia-editor(?:\/|$)|marginalia-last-edit$|marginalia-fragments-order$|marginalia-studio-pieces$)/.test(key)) continue;
      if (localStorage.getItem(notebookKey(key)) === null) localStorage.setItem(notebookKey(key), localStorage.getItem(key));
      localStorage.removeItem(key);
    }
  } catch { /* Legacy keys remain available for recovery. */ }
}

export async function guestPoems() {
  const guest = await snapshot('marginalia-visitante');
  const records = new Map(guest.poems.map(item => [item.id, item]));
  if (!guest.settings.get('legacy-migrated') && !await savedSetting('marginalia', 'cloud-owner')) {
    const legacy = await snapshot('marginalia');
    for (const item of legacy.poems) if (!records.has(item.id)) records.set(item.id, item);
  }
  return [...records.values()].filter(item => !item.demo && !item.deletedAt && item.content.trim());
}
async function transact(names, mode, action) {
  const connection = await database(notebook);
  return new Promise((resolve, reject) => {
    const transaction = connection.transaction(names, mode);
    const store = name => transaction.objectStore(name);
    const request = action(store);
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onabort = () => reject(transaction.error);
  });
}
export const poems = {
  all: () => transact(['poems'], 'readonly', store => store('poems').getAll()),
  async save(poem, fields = poem, snapshot = false) {
    const connection = await database(notebook);
    return new Promise((resolve, reject) => {
      const transaction = connection.transaction(['poems', 'versions'], 'readwrite');
      const table = transaction.objectStore('poems');
      let saved;
      const request = table.get(poem.id);
      request.onsuccess = () => {
        const current = request.result;
        if (current && snapshot && (current.title !== fields.title || current.content !== fields.content)) {
          transaction.objectStore('versions').put({ id: crypto.randomUUID(), poemId: poem.id, savedAt: iso(), title: current.title, content: current.content });
        }
        saved = { ...(current || poem), ...fields, version: current ? current.version + 1 : 1 };
        if (!('lastOpenedAt' in fields) || snapshot) saved.updatedAt = iso();
        table.put(saved);
      };
      transaction.oncomplete = () => resolve(saved);
      transaction.onabort = () => reject(transaction.error);
    });
  },
  async moveToTrash(ids, inTrash) {
    const updated = [];
    const timestamp = iso();
    await transact(['poems'], 'readwrite', store => {
      const table = store('poems');
      for (const id of new Set(ids)) {
        const request = table.get(id);
        request.onsuccess = () => {
          const record = request.result;
          if (!record || Boolean(record.deletedAt) === inTrash) return;
          const change = { ...record, deletedAt: inTrash ? timestamp : null, updatedAt: timestamp, version: record.version + 1 };
          table.put(change);
          updated.push(change);
        };
      }
    });
    return updated;
  },
  async addMissing(records) {
    let count = 0;
    await transact(['poems'], 'readwrite', store => {
      const table = store('poems');
      for (const poem of records) {
        const request = table.get(poem.id);
        request.onsuccess = () => {
          if (request.result) return;
          table.add(poem);
          count++;
        };
      }
    });
    return count;
  },
  async applyCloud(poem, expected) {
    let applied = false;
    await transact(['poems', 'versions'], 'readwrite', store => {
      const table = store('poems');
      const read = table.get(poem.id);
      read.onsuccess = () => {
        const local = read.result;
        if (local?.version !== expected?.version || local?.updatedAt !== expected?.updatedAt) return;
        if (local && (local.content !== poem.content || local.title !== poem.title)) {
          store('versions').add({ id: crypto.randomUUID(), poemId: poem.id, savedAt: iso(), title: local.title, content: local.content });
        }
        table.put({ ...poem, version: (local?.version || 0) + 1, lastOpenedAt: local?.lastOpenedAt || null });
        applied = true;
      };
    });
    return applied;
  },
  versions: id => transact(['versions'], 'readonly', store => store('versions').index('poemId').getAll(id)),
  clearDemo: () => transact(['poems', 'versions'], 'readwrite', store => {
    const cursor = store('poems').openCursor();
    cursor.onsuccess = () => {
      const entry = cursor.result;
      if (!entry) return;
      if (entry.value.demo) {
        entry.delete();
        const versions = store('versions').index('poemId').openCursor(entry.key);
        versions.onsuccess = () => {
          const version = versions.result;
          if (version) { version.delete(); version.continue(); }
        };
      }
      entry.continue();
    };
  })
};
export const settings = {
  get: async () => ({ ...settingsDefault, ...await transact(['settings'], 'readonly', store => store('settings').get('preferences')) }),
  set: value => transact(['settings'], 'readwrite', store => store('settings').put(value, 'preferences'))
};
export function searchPoems(records, { query = '', category = '', status = '', sort = 'updatedAt', trash = false, favorite = false } = {}) {
  const terms = normalize(query.trim()).split(/\s+/);
  return records.filter(poem => {
    if (!poem.title.trim() && !poem.content.trim()) return false;
    if (Boolean(poem.deletedAt) !== trash || category && poem.category !== category || status && poem.status !== status || favorite && !poem.favorite) return false;
    const haystack = normalize([poem.title, poem.content, poem.category, ...poem.tags].join(' '));
    return terms.every(term => haystack.includes(term));
  }).sort((a, b) => sort === 'title'
    ? (a.title || 'Sem título').localeCompare(b.title || 'Sem título', 'pt-BR')
    : b[sort].localeCompare(a[sort]));
}
export const backup = {
  async export() {
    const tables = ['poems', 'versions', 'setlists', 'settings'];
    const connection = await database(notebook);
    return new Promise((resolve, reject) => {
      const tx = connection.transaction(tables);
      const requests = Object.fromEntries(tables.map(name => [name, name === 'settings' ? tx.objectStore(name).get('preferences') : tx.objectStore(name).getAll()]));
      tx.oncomplete = () => resolve({ format: 'marginalia', version: 1, exportedAt: iso(), ...Object.fromEntries(tables.map(name => [name, requests[name].result ?? settingsDefault])) });
      tx.onabort = () => reject(tx.error);
    });
  },
  restore: (data, replace = false) => transact(['poems', 'versions', 'setlists', 'settings'], 'readwrite', store => {
    for (const table of ['poems', 'versions', 'setlists']) {
      if (replace) {
        store(table).clear();
        for (const item of data[table]) store(table).add(item);
        continue;
      }
      for (const item of data[table]) {
        const target = store(table);
        const existing = target.get(item.id);
        existing.onsuccess = () => { if (!existing.result) target.add(item); };
      }
    }
    store('settings').put(data.settings, 'preferences');
  })
};
export const setlists = {
  all: () => transact(['setlists'], 'readonly', store => store('setlists').getAll()),
  save: list => transact(['setlists'], 'readwrite', store => store('setlists').put(list))
};

export const cloudState = {
  async bind(identity) {
    let allowed = false;
    await transact(['settings'], 'readwrite', store => {
      const table = store('settings');
      const request = table.get('cloud-owner');
      request.onsuccess = () => {
        allowed = request.result === undefined || request.result === identity;
        if (allowed && request.result === undefined) table.add(identity, 'cloud-owner');
      };
    });
    return allowed;
  },
  get: id => transact(['settings'], 'readonly', store => store('settings').get('cloud-poem/' + id)),
  set: (id, value) => transact(['settings'], 'readwrite', store => store('settings').put(value, 'cloud-poem/' + id))
};

// Audio stays in the current notebook and is exported separately from the text backup.
function audioTakes(value) {
  if (Array.isArray(value)) return value;
  return value ? [{ id: 'legacy', audio: value }] : [];
}

function changeTakes(id, change) {
  const key = 'recording/' + id;
  let updated;
  return transact(['settings'], 'readwrite', store => {
    const table = store('settings');
    const request = table.get(key);
    request.onsuccess = () => {
      updated = change(audioTakes(request.result));
      if (updated.length) table.put(updated, key);
      else table.delete(key);
    };
  }).then(() => updated);
}

export const recordings = {
  get: async id => audioTakes(await transact(['settings'], 'readonly', store => store('settings').get('recording/' + id))),
  remove: (id, takeId) => changeTakes(id, takes => takes.filter(take => take.id !== takeId)),
  add: (id, take) => changeTakes(id, takes => [...takes, take])
};
