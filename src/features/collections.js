import { searchPoems, setlists } from '../data.js';
import { download, esc, header, title } from '../ui.js';

export function collections(root, { records, notify }) {
  const poems = searchPoems(records);
  root.innerHTML = `<a class="back" href="#acervo">Acervo</a>${header('', 'Coleções<span>.</span>')}
    <form id="collections" class="repertoire-form">
      <label>Editar coleção<select name="collection"><option value="">Nova coleção</option></select></label>
      <label>Nome<input name="name" maxlength="100" required></label>
      <fieldset class="repertoire-poems"><legend>Poemas</legend>${poems.map(poem => `<label><input type="checkbox" name="poem" value="${esc(poem.id)}"> ${title(poem)}</label>`).join('')}</fieldset>
      <div class="actions"><button class="primary">Salvar coleção</button><button class="secondary" id="collection-export" type="button" hidden>Baixar coleção em TXT</button></div>
    </form>`;
  const form = root.querySelector('#collections');
  const chooser = form.elements.collection;
  const exporter = root.querySelector('#collection-export');
  const save = form.querySelector('button');
  const checks = [...form.querySelectorAll('[name=poem]')];
  let items = [];
  async function load(id = '') {
    items = (await setlists.all()).filter(item => item.kind === 'collection');
    chooser.replaceChildren(...[{ name: 'Nova coleção', id: '' }, ...items].map(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.name;
      return option;
    }));
    chooser.value = id;
    select();
  }
  function select() {
    const item = items.find(item => item.id === chooser.value);
    form.elements.name.value = item?.name || '';
    checks.forEach(check => { check.checked = Boolean(item?.poemIds.includes(check.value)); });
    exporter.hidden = !item;
  }
  chooser.onchange = select;
  exporter.onclick = () => {
    const item = items.find(entry => entry.id === chooser.value);
    const contents = item.poemIds.map(id => poems.find(poem => poem.id === id)).filter(Boolean);
    download('colecao.txt', [item.name, ...contents.map(poem => (poem.title || 'Sem título') + '\n\n' + poem.content)].join('\n\n———\n\n'), 'text/plain;charset=utf-8');
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const fields = new FormData(form);
    const name = fields.get('name').trim();
    const existing = items.find(item => item.id === chooser.value);
    const poemIds = [...(existing?.poemIds || []).filter(id => !poems.some(poem => poem.id === id)), ...fields.getAll('poem')];
    if (!name || !poemIds.length) { notify('Dê um nome à coleção e selecione pelo menos um poema.'); return; }
    save.disabled = true;
    try {
      const id = existing?.id || crypto.randomUUID();
      await setlists.save({ id, kind: 'collection', name, poemIds, ownerId: 'local-user', updatedAt: new Date().toISOString() });
      await load(id);
      notify('Coleção salva neste dispositivo.');
    } catch { notify('Não foi possível salvar a coleção.'); }
    finally { save.disabled = false; }
  };
  save.disabled = true;
  load().catch(() => notify('Não foi possível carregar as coleções.')).finally(() => { save.disabled = false; });
}
