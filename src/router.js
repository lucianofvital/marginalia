export const destinations = [
  ['inicio', 'Início', 'home'], ['acervo', 'Acervo', 'archive'], ['criar', 'Escrever', 'pen'],
  ['design', 'Estúdio', 'image'], ['perfil', 'Perfil', 'user']
];
export function route() {
  const [page = 'inicio', encoded = ''] = location.hash.slice(1).split('/');
  let id = '';
  try { id = decodeURIComponent(encoded); } catch {}
  return { page: page || 'inicio', id };
}
