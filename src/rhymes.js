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

const soundIndexes = new WeakMap();

function indexSounds(words) {
  if (soundIndexes.has(words)) return soundIndexes.get(words);
  const groups = new Map();
  for (const [word, ending] of Object.entries(words)) {
    const phones = ending.split(' ').map(canonical);
    const entry = { word, ending, phones, vowels: phones.filter(phone => vowels.test(phone)).join(' ') };
    const group = groups.get(phones[0]);
    if (group) group.push(entry);
    else groups.set(phones[0], [entry]);
  }
  soundIndexes.set(words, groups);
  return groups;
}

export function rhymeMatches(query, words, limit = 18, { includeAssonance = false, rhythm = 'all' } = {}) {
  const word = query.trim().toLocaleLowerCase('pt-BR').normalize('NFC').match(/[\p{L}\p{M}]+/gu)?.at(-1);
  const sound = word && Object.hasOwn(words, word) ? words[word] : null;
  const result = { exact: [], near: [], found: Boolean(sound) };
  if (includeAssonance) result.assonance = [];
  if (!sound) return result;
  const target = sound.split(' ').map(canonical);
  const vowelPattern = target.filter(token => vowels.test(token)).join(' ');
  const vowelCount = vowelPattern.split(' ').length;
  const matches = [];
  for (const entry of indexSounds(words).get(target[0]) || []) {
    if (entry.word === word) continue;
    const count = entry.vowels.split(' ').length;
    if ((rhythm === 'same' && count !== vowelCount) || (rhythm === 'extended' && count < 2)) continue;
    if (entry.ending === sound) {
      if (result.exact.length < limit) result.exact.push(entry.word);
      continue;
    }
    const assonant = entry.vowels === vowelPattern;
    if (includeAssonance && assonant && result.assonance.length < limit) result.assonance.push(entry.word);
    if (Math.abs(entry.phones.length - target.length) > 2) continue;
    const steps = distance(target, entry.phones);
    if (steps <= 1 || (assonant && steps <= 2)) matches.push({ candidate: entry.word, score: steps + (assonant ? 0 : 2) });
  }
  result.near = matches.sort((a, b) => a.score - b.score).slice(0, limit).map(match => match.candidate);
  return result;
}

export async function findRhymes(word, options) {
  return rhymeMatches(word, await loadDictionary(), 18, options);
}

export async function findEndings(query) {
  const suffix = query.trim().toLocaleLowerCase('pt-BR').normalize('NFC').replace(/^-/, '');
  if (!/^\p{L}{1,40}$/u.test(suffix)) return [];
  return Object.keys(await loadDictionary()).filter(word => word.endsWith(suffix)).slice(0, 40);
}

export async function searchRhymeGroups(query) {
  const word = query.trim().toLocaleLowerCase('pt-BR').normalize('NFC').match(/[\p{L}\p{M}]+/gu)?.at(-1) || '';
  if (!word) return [];
  const suffix = query.trim().startsWith('-') ? word : [...word].slice(-3).join('');
  const [rhymes, written] = await Promise.all([
    findRhymes(word, { includeAssonance: true }),
    findEndings(suffix)
  ]);
  return [
    ['Rimas perfeitas', rhymes.exact],
    ['Rimas aproximadas', rhymes.near],
    ['Vogais parecidas', rhymes.assonance],
    ['Letras finais iguais', written.filter(candidate => candidate !== word)]
  ].filter(([, words]) => words.length);
}
