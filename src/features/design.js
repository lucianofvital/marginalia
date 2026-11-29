import { empty, header, title } from '../ui.js';

const formats = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] };
const layouts = {
  zine: { paper: '#f2ede3', ink: '#141414', accent: '#cf341b', family: 'Cormorant Garamond, Georgia, serif' },
  poster: { paper: '#f34b26', ink: '#141414', accent: '#141414', family: 'Barlow Condensed, sans-serif' },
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

export function design(root, { poem, notify }) {
  if (!poem || poem.deletedAt) { root.innerHTML = empty('Poema indisponível.'); return; }
  root.innerHTML = `<a class="back" href="#ler/${encodeURIComponent(poem.id)}">Voltar ao poema</a>${header('ESTÚDIO DE PEÇAS', 'Criar peça<span>.</span>')}
    <div class="design-layout"><form class="repertoire-form" id="art-form">
      <label>Texto da peça<textarea name="content" rows="9"></textarea></label>
      <label>Formato<select name="format"><option value="square">Post quadrado · 1080 × 1080</option><option value="portrait">Post vertical · 1080 × 1350</option><option value="story">Story · 1080 × 1920</option></select></label>
      <label>Composição<select name="layout"><option value="zine">Zine</option><option value="poster">Cartaz de rua</option><option value="book">Página de livro</option></select></label>
      <label>Cores<select name="contrast"><option value="original">Da composição</option><option value="dark">Alto contraste escuro</option><option value="light">Alto contraste claro</option></select></label>
      <label>Tamanho do verso<input name="size" type="range" min="32" max="100" value="58"></label>
      <label>Margem<input name="margin" type="range" min="52" max="160" value="90"></label>
      <label>Assinatura<input name="signature" value="Chico Preto" maxlength="80"></label>
      </form><section class="art-preview" aria-label="Prévia da peça">
      <canvas id="art-canvas" aria-label="Composição do poema ${title(poem)}"></canvas>
      <div class="actions"><button class="secondary" id="art-prev">Anterior</button><span id="art-pages" role="status"></span><button class="secondary" id="art-next">Próxima</button></div>
      <button class="primary" id="art-download">Baixar página em PNG</button></section></div>`;
  const find = selector => root.querySelector(selector);
  const form = find('#art-form');
  form.elements.content.value = poem.content;
  const canvas = find('#art-canvas');
  const context = canvas.getContext('2d');
  if (!context) { notify('A prévia de imagens não está disponível neste navegador.'); return; }
  let page = 0;

  function paint() {
    const { format, layout, contrast, size, signature, content, margin: spacing } = form.elements;
    const [width, height] = formats[format.value];
    const style = { ...layouts[layout.value] };
    if (contrast.value === 'dark') Object.assign(style, { paper: '#141414', ink: '#ffffff', accent: '#ff6849' });
    if (contrast.value === 'light') Object.assign(style, { paper: '#ffffff', ink: '#141414', accent: '#811c12' });
    const font = Number(size.value);
    const margin = Number(spacing.value);
    const leading = Math.round(font * 1.22);
    canvas.width = width;
    canvas.height = height;
    context.font = `600 ${font}px ${style.family}`;
    const pages = paginateStanzas(content.value, Math.floor((height - margin * 2 - 180) / leading), text => wrap(text, width - margin * 2, context));
    page = Math.min(page, pages.length - 1);
    context.fillStyle = style.paper;
    context.fillRect(0, 0, width, height);
    context.fillStyle = style.accent;
    context.fillRect(margin, margin, layout.value === 'poster' ? width - margin * 2 : 130, 7);
    context.fillStyle = style.ink;
    context.font = '700 34px Instrument Sans, sans-serif';
    context.fillText(poem.title || 'Sem título', margin, margin + 62, width - margin * 2);
    context.font = `600 ${font}px ${style.family}`;
    pages[page].forEach((line, index) => context.fillText(line, margin, margin + 118 + font + index * leading));
    context.font = '600 30px Instrument Sans, sans-serif';
    context.fillText(signature.value, margin, height - margin, width - margin * 2 - 95);
    if (pages.length > 1) {
      context.textAlign = 'right';
      context.fillText(`${page + 1}/${pages.length}`, width - margin, height - margin);
      context.textAlign = 'left';
    }
    find('#art-pages').textContent = `Página ${page + 1} de ${pages.length}`;
    find('#art-prev').disabled = !page;
    find('#art-next').disabled = page >= pages.length - 1;
    find('#art-download').disabled = !content.value.trim();
  }
  form.oninput = () => { page = 0; paint(); };
  find('#art-prev').onclick = () => { page--; paint(); };
  find('#art-next').onclick = () => { page++; paint(); };
  find('#art-download').onclick = () => {
    const number = page + 1;
    canvas.toBlob(blob => {
      if (!blob) { notify('Não foi possível exportar a peça.'); return; }
      const url = URL.createObjectURL(blob);
      const download = document.createElement('a');
      download.href = url;
      download.download = `marginalia-${number}.png`;
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };
  paint();
  if (document.fonts) {
    Promise.allSettled(['600 58px "Cormorant Garamond"', '600 58px "Barlow Condensed"', '700 34px "Instrument Sans"'].map(font => document.fonts.load(font)))
      .then(() => { if (canvas.isConnected) paint(); });
  }
}
