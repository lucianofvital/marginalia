import { poems } from '../data.js';
import { esc, title } from '../ui.js';

export function bindImport(root, notify, queueCloud) {
  const button = root.querySelector('#import-txt');
  const input = root.querySelector('#zip-file');
  const review = root.querySelector('#zip-review');
  let batch = [];
  button.onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    review.hidden = true;
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error();
      const { readPoemsZip } = await import('../import-poems.js');
      batch = await readPoemsZip(new Uint8Array(await file.arrayBuffer()));
      if (!batch.length) { notify('Nenhum arquivo TXT foi encontrado no ZIP.'); return; }
      const existing = new Set((await poems.all()).map(poem => poem.id));
      const fresh = batch.filter(poem => !existing.has(poem.id));
      const groups = ['Arquivo autoral', 'Em construção', 'A classificar'];
      review.innerHTML = `
        <h3>Prévia da importação</h3>
        <p>${fresh.length} novos · ${batch.length - fresh.length} já importados</p>
        ${groups.map(group => {
          const found = fresh.filter(poem => poem.category === group);
          if (!found.length) return '';
          return `<details><summary>${esc(group)} (${found.length})</summary><ul>${found.map(poem => `<li>${title(poem)}</li>`).join('')}</ul></details>`;
        }).join('')}
        <div class="actions"><button class="primary" id="confirm-zip" ${fresh.length ? '' : 'disabled'}>Adicionar ao acervo</button><button class="secondary" id="cancel-zip">Cancelar</button></div>`;
      review.hidden = false;
      review.querySelector('#cancel-zip').onclick = () => { review.hidden = true; batch = []; button.focus(); };
      review.querySelector('#confirm-zip').onclick = async event => {
        const control = event.currentTarget;
        control.disabled = true;
        try {
          const count = await poems.addMissing(batch);
          batch = [];
          review.hidden = true;
          button.focus();
          notify(`${count} poemas adicionados ao acervo.`);
          queueCloud?.();
        } catch { control.disabled = false; notify('Não foi possível gravar os poemas.'); }
      };
    } catch { notify('Não foi possível ler o ZIP. Use arquivos TXT em UTF-8 e um ZIP de até 20 MB.'); }
    finally { input.value = ''; }
  };
}
