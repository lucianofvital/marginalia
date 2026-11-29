"""Build the browser lexicon from FalaBrasil vocab files and fserb/pt-br's ICF."""
import gzip
import json
import re
import sys
from pathlib import Path

lexicon, stress, syllables, frequency = map(Path, sys.argv[1:])
vowels = {"a", "e", "E", "i", "o", "O", "u", "a~", "e~", "i~", "o~", "u~"}
popular = "axé bagulho bregafunk boy boyzinha caô caôzeiro cabra cabuloso caatinga caipira calango chapa colé cria danado desembola desenrola eita favela firmeza frevo gíria grana irmandade jongo lacre lascou ligeiro macaxeira maloqueiro maloca maracatu massa mermão mói moleque naipe orixá oxente parça perifa pivete quebrada rap rapadura resenha rolê salve samba sarau sertão slam trampo tropa vacilo véi visse vulgo zabumba".split()

def entries(path):
    with gzip.open(path, "rt", encoding="utf-8") as source:
        return dict(line.rstrip("\n").split("\t", 1) for line in source if "\t" in line)

phones, tonics, breaks = map(entries, [lexicon, stress, syllables])
with frequency.open(encoding="utf-8") as source:
    candidates = dict.fromkeys(popular + [line.partition(",")[0] for line in source])
output = {}
for word in candidates:
    if len(output) >= 22000:
        break
    if not re.fullmatch(r"[a-zà-ÿ]{2,30}", word) or word not in phones or word not in tonics or word not in breaks:
        continue
    stress_pos = int(tonics[word]) - 1
    count = 0
    for syllable in breaks[word].split("-"):
        if stress_pos < len(syllable):
            break
        stress_pos -= len(syllable)
        count += 1
    pronunciation = phones[word].split()
    nuclei = [index for index, phoneme in enumerate(pronunciation) if phoneme in vowels]
    if 0 <= count < len(nuclei):
        output[word] = " ".join(pronunciation[nuclei[count]:])

# Pronunciation variants and independent additions for colloquial queries.
output.update({
    "caô": "o", "colé": "E", "é": "E", "fôlego": "o l e g u",
    "mói": "O j", "mermão": "a~ w~", "oxente": "e~ tS i",
    "parça": "a X s a", "perifa": "i f a", "rolê": "e", "trampo": "a~ p u",
    "véi": "E j", "visse": "i s i", "slam": "a~",
    "coloca": "O k a", "provoca": "O k a", "convoca": "O k a",
    "desloca": "O k a", "evoca": "O k a", "oca": "O k a",
})
data = json.dumps(output, ensure_ascii=False, separators=(",", ":")).encode()
Path("assets/data/rimas-pt-br.json.gz").write_bytes(gzip.compress(data, mtime=0))
print(f"{len(output)} entries")
