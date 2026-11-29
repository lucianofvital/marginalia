import { coverPhoto, getMedia, prepareImage, removeMedia, saveMedia } from './studio-media.js';
import { notebookKey } from '../data.js';
import { empty, esc, header, title } from '../ui.js';

const formats = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] };
const layouts = {
  zine: { paper: '#f2ede3', ink: '#141414', accent: '#cf341b', family: 'Cormorant Garamond, Georgia, serif' },
  poster: { paper: '#f34b26', ink: '#141414', accent: '#141414', family: 'Barlow Condensed, sans-serif' },
  lambe: { paper: '#e9decb', ink: '#212537', accent: '#324365', family: 'Barlow Condensed, sans-serif' },
  mist: { paper: '#233437', ink: '#e8ecdf', accent: '#aabda6', family: 'Instrument Sans, sans-serif' },
  book: { paper: '#181716', ink: '#f2ede3', accent: '#ff6849', family: 'Cormorant Garamond, Georgia, serif' }
};

function wrap(text, width, context) {
  return text.split(/\r?\n/).flatMap(line => {
    let segment = '';
    const lines = [];
    for (const part of line.match(/\S+\s*|^\s+/gu) || []) {
      if (context.measureText(segment + part).width > width && segment) {
        lines.push(segment.trimEnd());
        segment = '';
      }
      if (context.measureText(part).width > width) {
        for (const character of part) {
          if (context.measureText(segment + character).width > width) { lines.push(segment); segment = ''; }
          segment += character;
        }
      } else segment += part;
    }
    return [...lines, segment.trimEnd()];
  });
}

export function paginateStanzas(text, maxLines, wrapLines) {
  const pages = [];
  let page = [];
  for (const stanza of text.split(/\r?\n[ \t]*\r?\n/)) {
    const lines = wrapLines(stanza);
    if (page.length && page.length + lines.length + 1 > maxLines) {
      pages.push(page);
      page = [];
    }
    if (page.length) page.push('');
    while (lines.length > maxLines) pages.push(lines.splice(0, maxLines));
    page.push(...lines);
  }
  if (page.length || !pages.length) pages.push(page);
  return pages;
}

const formatNames = { square: 'Post quadrado', portrait: 'Post vertical', story: 'Story' };
function readPieces() {
  try {
    const value = JSON.parse(localStorage.getItem(notebookKey('marginalia-studio-pieces')) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function writePieces(pieces) {
  localStorage.setItem(notebookKey('marginalia-studio-pieces'), JSON.stringify(pieces));
}

export function design(root, { poem, id, records, notify }) {
  const pieces = readPieces();
  const piece = id?.startsWith('peca-') ? pieces.find(item => item.id === id) : null;
  if (!id) {
    const available = records.filter(item => !item.deletedAt && item.content.trim()).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    root.innerHTML = `${header('POESIA VISUAL', 'Estúdio<span>.</span>')}
      <form id="studio-poems" class="studio-start">
        <label for="studio-source">Escolha um poema</label>
        <div><select id="studio-source" required><option value="">Selecionar do acervo</option>${available.map(item => `<option value="${esc(item.id)}">${title(item)}</option>`).join('')}</select>
        <button class="primary" ${available.length ? '' : 'disabled'}>Criar peça</button></div>
      </form>
      <div class="section-head"><h2>Minhas peças</h2></div>
      ${pieces.length ? `<div class="editorial-list">${pieces.map(item => `<article class="list-row"><div><a href="#design/${encodeURIComponent(item.id)}">${esc(item.title || 'Sem título')}</a><small>${esc(formatNames[item.format])}</small></div><button type="button" class="secondary" data-remove-piece="${esc(item.id)}">Excluir</button></article>`).join('')}</div>` : empty('As peças que você salvar ficam neste dispositivo.')}
    `;
    const form = root.querySelector('#studio-poems');
    form.onsubmit = event => { event.preventDefault(); location.hash = 'design/' + encodeURIComponent(form.querySelector('select').value); };
    for (const button of root.querySelectorAll('[data-remove-piece]')) {
      button.onclick = async () => {
        if (!confirm('Excluir esta peça salva?')) return;
        try {
          const stored = readPieces();
          const item = stored.find(item => item.id === button.dataset.removePiece);
          writePieces(stored.filter(saved => saved.id !== button.dataset.removePiece));
          if (item?.mediaId) removeMedia(item.mediaId).catch(() => {});
          design(root, { records, notify });
        } catch { notify('Não foi possível excluir a peça.'); }
      };
    }
    return;
  }
  if (piece) poem = { title: piece.title, content: piece.content, id: piece.poemId };
  if (!poem || poem.deletedAt) { root.innerHTML = empty('Poema indisponível.'); return; }
  root.innerHTML = `<a class="back" href="#design">Voltar ao Estúdio</a>${header('ESTÚDIO DE PEÇAS', 'Criar peça<span>.</span>')}
    <div class="design-layout"><form class="repertoire-form" id="art-form">
      <label>Versos da peça<textarea name="content" rows="5"></textarea></label>
      <button type="button" class="text-button studio-selection" id="art-select">Usar apenas os versos selecionados</button>
      <div class="studio-controls">
      <label>Formato<select name="format"><option value="square">Post quadrado · 1080 × 1080</option><option value="portrait">Post vertical · 1080 × 1350</option><option value="story">Story · 1080 × 1920</option></select></label>
      <label>Composição<select name="layout"><option value="zine">Zine</option><option value="poster">Cartaz de rua</option><option value="book">Página de livro</option><option value="lambe">Lambe-lambe</option><option value="mist">Bruma</option></select></label>
      </div>
      <details class="studio-adjust"><summary>Ajustes da peça</summary>
      <label>Cores<select name="contrast"><option value="original">Da composição</option><option value="dark">Alto contraste escuro</option><option value="light">Alto contraste claro</option></select></label>
      <label>Tamanho do verso<input name="size" type="range" min="32" max="100" value="58"></label>
      <label>Tipografia<select name="font"><option value="original">Da composição</option><option value="serif">Literária</option><option value="sans">Limpa</option><option value="street">Condensada</option></select></label>
      <label>Alinhamento<select name="align"><option value="left">À esquerda</option><option value="center">Centralizado</option><option value="right">À direita</option></select></label>
      <label>Margem<input name="margin" type="range" min="52" max="160" value="90"></label>
      <label>Assinatura<input name="signature" placeholder="Seu nome" maxlength="80"></label></details>
      <details class="studio-adjust"><summary>Meu estilo</summary>
      <div class="actions"><button class="secondary" type="button" id="save-art-style">Guardar estilo</button><button class="secondary" type="button" id="use-art-style" disabled>Aplicar estilo salvo</button></div></details>
      <details class="studio-adjust"><summary>Foto e logo</summary>
      <label>Foto de fundo<input type="file" id="art-background" accept="image/png,image/jpeg,image/webp"></label>
      <div class="studio-controls"><label>Desfoque<input type="range" name="blur" min="0" max="30" value="0"></label><label>Escurecer<input type="range" name="shade" min="0" max="92" value="55"></label></div>
      <button type="button" class="text-button" id="remove-background" hidden>Remover foto</button>
      <label>Logo<input type="file" id="art-logo" accept="image/png,image/jpeg,image/webp"></label>
      <button type="button" class="text-button" id="remove-logo" hidden>Remover logo</button>
      </details>
      </form><section class="art-preview" aria-label="Prévia da peça">
      <canvas id="art-canvas" aria-label="Composição do poema ${title(poem)}"></canvas>
      <div class="actions"><button class="secondary" id="art-prev">Anterior</button><span id="art-pages" role="status"></span><button class="secondary" id="art-next">Próxima</button></div>
      <div class="actions"><button class="primary" id="art-download">Baixar PNG</button><button class="secondary" id="art-save">Salvar peça</button></div>
      <button class="secondary" id="art-zip" hidden>Baixar carrossel em ZIP</button></section></div>`;
  const find = selector => root.querySelector(selector);
  const form = find('#art-form');
  form.elements.content.value = poem.content;
  form.elements.format.value = piece?.format || 'portrait';
  for (const field of ['layout', 'contrast', 'size', 'margin', 'signature', 'font', 'align', 'blur', 'shade']) {
    if (piece?.[field] !== undefined) form.elements[field].value = piece[field];
  }
  const styleKey = notebookKey('marginalia-studio-style');
  const styleFields = ['format', 'layout', 'contrast', 'size', 'margin', 'signature', 'font', 'align', 'blur', 'shade'];
  const applyStyle = find('#use-art-style');
  try { applyStyle.disabled = !localStorage.getItem(styleKey); } catch {}
  find('#save-art-style').onclick = () => {
    try {
      localStorage.setItem(styleKey, JSON.stringify(Object.fromEntries(styleFields.map(field => [field, form.elements[field].value]))));
      applyStyle.disabled = false;
      notify('Estilo guardado neste dispositivo.');
    } catch { notify('Não foi possível guardar o estilo.'); }
  };
  applyStyle.onclick = () => {
    try {
      const savedStyle = JSON.parse(localStorage.getItem(styleKey));
      for (const field of styleFields) {
        if (typeof savedStyle?.[field] === 'string') form.elements[field].value = savedStyle[field];
      }
      form.oninput();
    } catch { notify('Não foi possível abrir o estilo salvo.'); }
  };
  let selection = '';
  let savedId = piece?.id;
  const contentField = form.elements.content;
  const trackSelection = () => { selection = contentField.value.slice(contentField.selectionStart, contentField.selectionEnd); };
  contentField.addEventListener('select', trackSelection);
  find('#art-select').onpointerdown = trackSelection;
  find('#art-select').onclick = () => {
    if (!selection.trim()) { notify('Selecione os versos no campo de texto.'); return; }
    contentField.value = selection;
    selection = '';
    form.oninput();
  };
  const canvas = find('#art-canvas');
  const context = canvas.getContext('2d');
  if (!context) { notify('A prévia de imagens não está disponível neste navegador.'); return; }
  let page = 0;
  const media = { background: null, logo: null };
  const images = { background: null, logo: null };
  const revisions = { background: 0, logo: 0 };
  let loading = 0;
  let saving = false;
  let exporting = false;

  async function setImage(kind, blob, revision) {
    const image = blob ? await createImageBitmap(blob) : null;
    if (!canvas.isConnected || revision !== revisions[kind]) { image?.close(); return; }
    images[kind]?.close();
    images[kind] = image;
    media[kind] = blob;
    find('#remove-' + kind).hidden = !blob;
    paint();
  }
  for (const kind of ['background', 'logo']) {
    const source = find('#art-' + kind);
    source.onchange = async () => {
      const file = source.files[0];
      source.value = '';
      if (!file) return;
      const revision = ++revisions[kind];
      loading++;
      paint();
      try { await setImage(kind, await prepareImage(file, kind === 'logo'), revision); }
      catch { if (canvas.isConnected) notify('Não foi possível abrir a imagem. Escolha PNG, JPG ou WebP.'); }
      finally { loading--; if (canvas.isConnected) paint(); }
    };
    find('#remove-' + kind).onclick = () => setImage(kind, null, ++revisions[kind]);
  }
  if (piece) {
    loading++;
    getMedia(piece.mediaId || piece.id).then(saved => Promise.all(['background', 'logo'].map(kind =>
      revisions[kind] === 0 && saved?.[kind] ? setImage(kind, saved[kind], 0) : null
    ))).catch(() => { if (canvas.isConnected) notify('Não foi possível recuperar as imagens desta peça.'); })
      .finally(() => { loading--; if (canvas.isConnected) paint(); });
  }

  function paint(target = canvas, preview = true) {
    const { format, layout, contrast, size, signature, content, font: fontChoice, align, blur, shade, margin: spacing } = form.elements;
    const [width, height] = formats[format.value];
    const style = { ...layouts[layout.value] };
    if (contrast.value === 'dark') Object.assign(style, { paper: '#141414', ink: '#ffffff', accent: '#ff6849' });
    if (contrast.value === 'light') Object.assign(style, { paper: '#ffffff', ink: '#141414', accent: '#811c12' });
    const families = { serif: 'Cormorant Garamond, Georgia, serif', sans: 'Instrument Sans, sans-serif', street: 'Barlow Condensed, sans-serif' };
    const font = Number(size.value);
    const family = families[fontChoice.value] || style.family;
    if (images.background) Object.assign(style, { ink: '#ffffff', accent: '#f2ede3' });
    const margin = Number(spacing.value);
    const leading = Math.round(font * 1.22);
    target.width = preview ? width / 2 : width;
    target.height = preview ? height / 2 : height;
    const context = target.getContext('2d');
    context.scale(preview ? .5 : 1, preview ? .5 : 1);
    context.font = `600 ${font}px ${family}`;
    const pages = paginateStanzas(content.value, Math.floor((height - margin * 2 - 180) / leading), text => wrap(text, width - margin * 2, context));
    page = Math.min(page, pages.length - 1);
    context.fillStyle = style.paper;
    context.fillRect(0, 0, width, height);
    if (images.background) {
      coverPhoto(context, images.background, width, height, Number(blur.value) * (preview ? .5 : 1));
      context.fillStyle = `rgba(12, 13, 17, ${Number(shade.value) / 100})`;
      context.fillRect(0, 0, width, height);
    }
    context.fillStyle = style.accent;
    context.fillRect(margin, margin, layout.value === 'poster' ? width - margin * 2 : 130, 7);
    if (layout.value === 'zine') {
      context.strokeStyle = style.accent;
      context.lineWidth = 2;
      context.strokeRect(margin - 16, margin - 20, width - 2 * margin + 32, height - 2 * margin + 44);
    }
    if (layout.value === 'book') {
      context.fillStyle = style.accent;
      context.fillRect(margin, height - margin - 56, width - margin * 2, 2);
    }
    context.fillStyle = style.ink;
    context.font = '700 34px Instrument Sans, sans-serif';
    const logo = images.logo;
    const logoScale = logo ? Math.min(132 / logo.width, 76 / logo.height) : 0;
    const logoWidth = logo ? logo.width * logoScale : 0;
    if (logo) context.drawImage(logo, width - margin - logoWidth, margin + 22, logoWidth, logo.height * logoScale);
    context.fillText(poem.title || 'Sem título', margin, margin + 62, width - margin * 2 - (logo ? logoWidth + 28 : 0));
    context.font = `600 ${font}px ${family}`;
    context.textAlign = align.value;
    const textX = align.value === 'center' ? width / 2 : align.value === 'right' ? width - margin : margin;
    pages[page].forEach((line, index) => context.fillText(line, textX, margin + 118 + font + index * leading));
    context.textAlign = 'left';
    context.font = '600 30px Instrument Sans, sans-serif';
    context.fillText(signature.value, margin, height - margin, width - margin * 2 - 95);
    if (pages.length > 1) {
      context.textAlign = 'right';
      context.fillText(`${page + 1}/${pages.length}`, width - margin, height - margin);
      context.textAlign = 'left';
    }
    if (!preview) return pages.length;
    find('#art-zip').hidden = pages.length < 2 || !content.value.trim();
    find('#art-pages').textContent = `Página ${page + 1} de ${pages.length}`;
    find('#art-prev').disabled = !page;
    find('#art-next').disabled = page >= pages.length - 1;
    find('#art-download').disabled = exporting || Boolean(loading) || !content.value.trim();
    find('#art-save').disabled = exporting || saving || Boolean(loading);
    find('#art-zip').disabled = exporting || Boolean(loading);
  }
  form.oninput = () => { page = 0; paint(); };
  find('#art-prev').onclick = () => { page--; paint(); };
  find('#art-next').onclick = () => { page++; paint(); };
  find('#art-download').onclick = () => {
    const number = page + 1;
    const output = document.createElement('canvas');
    paint(output, false);
    output.toBlob(blob => {
      if (!blob) { notify('Não foi possível exportar a peça.'); return; }
      const url = URL.createObjectURL(blob);
      const download = document.createElement('a');
      download.href = url;
      download.download = `marginalia-${String(number).padStart(2, '0')}.png`;
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };
  find('#art-save').onclick = async () => {
    if (!contentField.value.trim()) { notify('Inclua versos na peça antes de salvar.'); return; }
    saving = true;
    find('#art-save').disabled = true;
    const fields = Object.fromEntries(new FormData(form));
    const saved = { ...fields, id: savedId || 'peca-' + crypto.randomUUID(), poemId: poem.id, title: poem.title };
    const mediaCopy = { ...media };
    const oldMedia = readPieces().find(item => item.id === saved.id)?.mediaId;
    if (mediaCopy.background || mediaCopy.logo) saved.mediaId = 'midia-' + crypto.randomUUID();
    try {
      if (saved.mediaId) await saveMedia(saved.mediaId, mediaCopy);
      writePieces([saved, ...readPieces().filter(item => item.id !== saved.id)]);
      savedId = saved.id;
      if (oldMedia) removeMedia(oldMedia).catch(() => {});
      if (canvas.isConnected) {
        history.replaceState(null, '', '#design/' + encodeURIComponent(saved.id));
        notify('Peça salva neste dispositivo.');
      }
    } catch {
      if (saved.mediaId) removeMedia(saved.mediaId).catch(() => {});
      if (canvas.isConnected) notify('Não foi possível guardar a peça neste dispositivo.');
    } finally {
      saving = false;
      if (canvas.isConnected) find('#art-save').disabled = exporting || Boolean(loading);
    }
  };
  find('#art-zip').onclick = async event => {
    const button = event.currentTarget;
    exporting = true;
    const initialPage = page;
    const controls = [...root.querySelectorAll('#art-form input, #art-form select, #art-form textarea, .art-preview button, #art-select')].filter(control => !control.disabled);
    controls.forEach(control => { control.disabled = true; });
    button.textContent = 'Preparando carrossel…';
    try {
      const { zipSync } = await import('../../assets/vendor/fflate.mjs');
      const output = document.createElement('canvas');
      const total = paint(output, false);
      const files = {};
      for (let index = 0; index < total; index++) {
        if (!canvas.isConnected) return;
        page = index;
        paint(output, false);
        const blob = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error();
        files[`marginalia-${String(index + 1).padStart(2, '0')}.png`] = new Uint8Array(await blob.arrayBuffer());
      }
      if (!canvas.isConnected) return;
      const url = URL.createObjectURL(new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'marginalia-carrossel.zip';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { notify('Não foi possível exportar o carrossel.'); }
    finally {
      exporting = false;
      controls.forEach(control => { control.disabled = false; });
      page = initialPage;
      button.textContent = 'Baixar carrossel em ZIP';
      if (canvas.isConnected) paint();
    }
  };
  paint();
  if (document.fonts) {
    Promise.allSettled(['600 58px "Cormorant Garamond"', '600 58px "Barlow Condensed"', '700 34px "Instrument Sans"'].map(font => document.fonts.load(font)))
      .then(() => { if (canvas.isConnected) paint(); });
  }
  return () => {
    Object.values(images).forEach(image => image?.close());
    images.background = images.logo = null;
  };
}
