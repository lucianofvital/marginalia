import { recordings } from '../data.js';
import { download } from '../ui.js';

const formats = {
  mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav',
  ogg: 'audio/ogg', opus: 'audio/ogg', webm: 'audio/webm', flac: 'audio/flac', mp4: 'audio/mp4'
};
const limit = 30 * 1024 * 1024;

export function voicePanel(label, awaitingPoem = false, expanded = false) {
  return `<details id="voice-panel" ${expanded ? 'open' : ''}><summary>${label}</summary>
    <p id="voice-help">${awaitingPoem ? 'Escreva um verso para liberar o áudio.' : 'Grave ou importe áudio de até 30 MB (MP3, M4A, WAV, OGG, WebM, FLAC ou AAC). O áudio fica neste navegador.'}</p>
    <div class="actions">
      <button class="secondary" id="voice-start" type="button" disabled>Gravar</button>
      <button class="secondary" id="voice-import" type="button" disabled>Importar áudio</button>
      <input id="voice-file" type="file" accept="audio/*,.m4a,.wav,.mp3,.ogg,.opus,.webm,.flac,.aac,.mp4" hidden>
      <button class="secondary" id="voice-stop" type="button" hidden>Parar gravação</button>
      <button class="secondary" id="voice-download" type="button" hidden>Baixar áudio</button>
      <button class="secondary" id="voice-share" type="button" hidden>Compartilhar áudio</button>
      <button class="text-button" id="voice-delete" type="button" hidden>Remover áudio</button>
    </div><label id="voice-selection" hidden>Áudio para ouvir<select id="voice-takes"></select></label>
    <p id="voice-name" hidden></p><audio controls preload="metadata" hidden></audio><p role="status"></p>
  </details>`;
}

export function bindVoice(root, poem, { report } = {}) {
  const panel = root.querySelector('#voice-panel');
  const $ = selector => panel.querySelector(selector);
  const start = $('#voice-start');
  const stop = $('#voice-stop');
  const importButton = $('#voice-import');
  const input = $('#voice-file');
  const audio = $('audio');
  const name = $('#voice-name');
  const selection = $('#voice-selection');
  const select = $('#voice-takes');
  const status = $('[role=status]');
  const save = $('#voice-download');
  const share = $('#voice-share');
  const remove = $('#voice-delete');
  const canRecord = Boolean(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder);
  let recorder;
  let takes = [];
  let recording;
  let url;
  let closed = false;
  let timer;

  function tell(message) {
    status.textContent = message;
    if (!closed) report?.(message);
  }
  $('#voice-help').textContent = 'Grave ou importe áudio de até 30 MB (MP3, M4A, WAV, OGG, WebM, FLAC ou AAC). O áudio fica neste navegador.';
  function busy(active) {
    start.disabled = active || !canRecord;
    importButton.disabled = remove.disabled = active;
  }
  function asFile() {
    const type = recording.type.split(';')[0];
    const extension = Object.keys(formats).find(extension => formats[extension] === type) || 'audio';
    return recording instanceof File ? recording : new File([recording], 'recitacao.' + extension, { type: recording.type });
  }
  function show(take) {
    if (closed) return;
    if (url) {
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
    }
    url = undefined;
    recording = take?.audio;
    audio.hidden = name.hidden = save.hidden = remove.hidden = share.hidden = !recording;
    if (!recording) return;
    url = URL.createObjectURL(recording);
    audio.src = url;
    const file = asFile();
    name.textContent = file.name;
    share.hidden = !navigator.canShare?.({ files: [file] });
  }
  function list(entries, activeId = entries.at(-1)?.id) {
    if (closed) return;
    takes = entries;
    select.replaceChildren(...takes.map(({ id, audio }, index) =>
      new Option(audio.name || `Gravação ${index + 1}`, id, false, id === activeId)));
    selection.hidden = takes.length < 2;
    show(takes.find(take => take.id === activeId));
  }
  select.onchange = () => {
    status.textContent = '';
    show(takes.find(take => take.id === select.value));
  };
  async function store(blob, message) {
    const id = crypto.randomUUID();
    const entries = await recordings.add(poem.id, { id, audio: blob });
    list(entries, id);
    tell(message);
  }
  recordings.get(poem.id).then(entries => list(entries)).catch(() => {
    tell('Não foi possível abrir o áudio deste poema.');
  }).finally(() => { if (!closed) busy(false); });
  audio.onerror = () => { tell('Este navegador não conseguiu tocar o áudio. Você ainda pode baixar o arquivo.'); };
  importButton.onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file || closed) return;
    const extension = file.name.split('.').at(-1).toLowerCase();
    const guessedType = formats[extension];
    const type = file.type.startsWith('audio/') ? file.type : guessedType;
    if (!file.size || file.size > limit || !type) {
      tell('Escolha um arquivo de áudio de até 30 MB, como MP3, M4A ou WAV.');
      return;
    }
    busy(true);
    try { await store(new File([file], file.name, { type }), 'Áudio importado e salvo neste navegador.'); }
    catch { tell('Não foi possível guardar esse arquivo. Confira o espaço disponível.'); }
    finally { busy(false); }
  };
  remove.onclick = async () => {
    if (!confirm('Remover este áudio deste navegador?')) return;
    busy(true);
    try {
      list(await recordings.remove(poem.id, select.value));
      tell('Áudio removido.');
    } catch { tell('Não foi possível apagar o áudio.'); }
    finally { busy(false); }
  };
  start.onclick = async () => {
    busy(true);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed) { stream.getTracks().forEach(track => track.stop()); return; }
      const capture = new MediaRecorder(stream);
      recorder = capture;
      const chunks = [];
      capture.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      capture.onerror = () => {
        tell('A gravação foi interrompida.');
        if (capture.state !== 'inactive') capture.stop();
      };
      capture.onstop = async () => {
        clearTimeout(timer);
        stream.getTracks().forEach(track => track.stop());
        stop.hidden = true;
        try {
          const blob = new Blob(chunks, { type: capture.mimeType || chunks[0]?.type });
          if (blob.size > limit) tell('A gravação passou do limite de 30 MB. Tente uma gravação mais curta.');
          else if (blob.size) await store(blob, 'Gravação privada salva neste aparelho.');
          else tell('Nenhum áudio foi gravado.');
        } catch { tell('Não foi possível guardar o áudio.'); }
        finally { busy(false); }
      };
      capture.start(1000);
      timer = setTimeout(() => { if (capture.state === 'recording') capture.stop(); }, 10 * 60 * 1000);
      stop.hidden = false;
      tell('Gravando…');
      if (stop.getClientRects().length) stop.focus();
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      tell('Não foi possível usar o microfone. Veja se o navegador tem permissão.');
      busy(false);
    }
  };
  stop.onclick = () => { if (recorder?.state === 'recording') recorder.stop(); };
  save.onclick = () => {
    const file = asFile();
    download(file.name, file, file.type);
  };
  share.onclick = async () => {
    try { await navigator.share({ files: [asFile()] }); }
    catch (error) { if (error.name !== 'AbortError') tell('Não foi possível compartilhar. Você pode baixar o arquivo.'); }
  };
  return () => {
    closed = true;
    clearTimeout(timer);
    if (recorder?.state === 'recording') recorder.stop();
    if (url) URL.revokeObjectURL(url);
  };
}
