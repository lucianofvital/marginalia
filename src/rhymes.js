const vowels = /^[aeEiOou]~?$/;
const canonical = token => ({ E: 'e', O: 'o', R: 'X' })[token] || token;
let dictionary;

async function loadDictionary() {
  if (!dictionary) dictionary = Promise.all([
    import('../assets/vendor/fflate.mjs'),
    fetch(new URL('../assets/data/rimas-pt-br.json.gz', import.meta.url))
  ]).then(async ([{ gunzipSync }, response]) => {
    if (!response.ok) throw new Error('Vocabulário indisponível');
    const bytes = new Uint8Array(await response.arrayBuffer());
    return JSON.parse(new TextDecoder().decode(gunzipSync(bytes)));
  }).catch(error => { dictionary = null; throw error; });
  return dictionary;
}

function distance(left, right) {
  const row = Array.from({ length: right.length + 1 }, (_, i) => i);
  for (let i = 1; i <= left.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= right.length; j++) {
      const up = row[j];
      row[j] = Math.min(up + 1, row[j - 1] + 1, diagonal + (left[i - 1] === right[j - 1] ? 0 : 1));
      diagonal = up;
    }
  }
  return row.at(-1);
}

export function rhymeMatches(query, words, limit = 18) {
  const word = query.trim().toLocaleLowerCase('pt-BR').normalize('NFC').match(/[\p{L}\p{M}]+/gu)?.at(-1);
  const sound = word && Object.hasOwn(words, word) ? words[word] : null;
  const result = { exact: [], near: [], found: Boolean(sound) };
  if (!sound) return result;
  const target = sound.split(' ').map(canonical);
  const vowelPattern = target.filter(token => vowels.test(token)).join(' ');
  const matches = [];
  for (const [candidate, ending] of Object.entries(words)) {
    if (candidate === word) continue;
    if (ending === sound) {
      if (result.exact.length < limit) result.exact.push(candidate);
      continue;
    }
    const phones = ending.split(' ').map(canonical);
    if (phones[0] !== target[0] || Math.abs(phones.length - target.length) > 2) continue;
    const steps = distance(target, phones);
    const assonant = phones.filter(token => vowels.test(token)).join(' ') === vowelPattern;
    if (steps <= 1 || (assonant && steps <= 2)) matches.push({ candidate, score: steps + (assonant ? 0 : 2) });
  }
  result.near = matches.sort((a, b) => a.score - b.score).slice(0, limit).map(match => match.candidate);
  return result;
}
export async function findRhymes(word) { return rhymeMatches(word, await loadDictionary()); }

export async function findEndings(query) {
  const suffix = query.trim().toLocaleLowerCase('pt-BR').normalize('NFC').replace(/^-/, '');
  if (!/^\p{L}{1,40}$/u.test(suffix)) return [];
  return Object.keys(await loadDictionary()).filter(word => word.endsWith(suffix)).slice(0, 40);
}
