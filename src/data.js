const iso = () => new Date().toISOString();
export const statuses = { fragment: 'Fragmento', draft: 'Rascunho', developing: 'Em desenvolvimento', finished: 'Finalizado' };
export const settingsDefault = { theme: 'dark', motion: 'system' };
export const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');
export function newPoem(fields = {}) {
  return {
    id: crypto.randomUUID(), ownerId: 'local-user', title: '', content: '', excerpt: '',
    tags: [], category: '', status: 'draft', favorite: false, visibility: 'private',
    createdAt: iso(), updatedAt: iso(), lastOpenedAt: null, deletedAt: null, version: 1,
    appearance: { theme: 'default', motionPreset: 'impact' }, ...fields
  };
}
const examples = [
  ['O chão também fala', 'A rua guarda o que a gente esquece,\ne devolve tudo em forma de voz.\n\nDebaixo dos passos,\na cidade escreve sem papel.', 'Rua', 'finished', true],
  ['Entre o concreto', 'No vão do concreto\numa raiz ensaia sua saída.', 'Cidade', 'fragment', false],
  ['Antes que a chuva', 'Deixei a janela aberta\npara o barulho da água\nterminar o verso.', 'Memória', 'draft', false],
  ['Mapa de mãos', 'Reconheço minha casa\nnas mãos de quem me chama.', 'Memória', 'finished', true],
  ['A margem da noite', 'O último ônibus deixa\nseu silêncio na calçada.', 'Rua', 'fragment', false]
];
const db = new Promise((resolve, reject) => {
  const request = indexedDB.open('marginalia', 1);
  request.onupgradeneeded = () => {
    const database = request.result;
    const poems = database.createObjectStore('poems', { keyPath: 'id' });
    database.createObjectStore('settings');
    database.createObjectStore('versions', { keyPath: 'id' }).createIndex('poemId', 'poemId');
    database.createObjectStore('setlists', { keyPath: 'id' });
    examples.forEach(([title, content, category, status, favorite], i) => {
      const date = new Date(Date.now() - (i + 1) * 86400000).toISOString();
      poems.put(newPoem({ title, content, category, status, favorite, tags: [category.toLowerCase()], demo: true, createdAt: date, updatedAt: date }));
    });
  };
  request.onsuccess = () => {
    request.result.onversionchange = () => request.result.close();
    resolve(request.result);
  };
  request.onerror = () => reject(request.error);
  request.onblocked = () => reject(new Error('Feche outras abas do Marginalia para liberar o armazenamento.'));
});
async function transact(names, mode, action) {
  const database = await db;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(names, mode);
    const store = name => transaction.objectStore(name);
    const request = action(store);
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onabort = () => reject(transaction.error);
  });
}
export const poems = {
  all: () => transact(['poems'], 'readonly', store => store('poems').getAll()),
  async save(poem, fields = poem, snapshot = false) {
    const database = await db;
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(['poems', 'versions'], 'readwrite');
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
    const database = await db;
    return new Promise((resolve, reject) => {
      const tx = database.transaction(tables);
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
  owner: () => transact(['settings'], 'readonly', store => store('settings').get('cloud-owner')),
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
