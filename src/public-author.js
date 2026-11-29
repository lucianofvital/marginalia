import { cloudConfig } from './cloud-config.js';

const status = document.querySelector('#public-status');
const poems = document.querySelector('#public-poems');

async function render() {
  const url = new URL('/rest/v1/published_poems', cloudConfig.url);
  url.search = new URLSearchParams({ select: 'id,title,content', order: 'published_at.desc' });
  const response = await fetch(url, { headers: { apikey: cloudConfig.apiKey } });
  if (!response.ok) throw new Error('O acervo público ainda não está disponível.');
  const collection = await response.json();
  if (!collection.length) { status.textContent = 'Ainda não há poemas publicados.'; return; }
  status.hidden = true;
  for (const poem of collection) {
    const article = document.createElement('article');
    article.className = 'reader';
    article.id = poem.id;
    const title = document.createElement('h2');
    title.textContent = poem.title || 'Sem título';
    const content = document.createElement('div');
    content.className = 'poetry';
    content.textContent = poem.content;
    article.append(title, content);
    poems.append(article);
  }
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
render().catch(() => { status.textContent = 'O acervo público ainda não está disponível.'; });
