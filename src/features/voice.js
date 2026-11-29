import { recordings } from '../data.js';
import { download } from '../ui.js';

const formats = {
  mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav',
  ogg: 'audio/ogg', opus: 'audio/ogg', webm: 'audio/webm', flac: 'audio/flac', mp4: 'audio/mp4'
};
const limit = 30 * 1024 * 1024;

export function voicePanel(label, awaitingPoem = false) {
  return `<details id="voice-panel"><summary>${label}</summary>
    <p id="voice-help">${awaitingPoem ? 'Escreva um verso para liberar o áudio.' : 'Grave ou importe uma recitação. O áudio fica neste navegador.'}</p>
    <div class="actions">
      <button class="secondary" id="voice-start" type="button" disabled>Gravar</button>
      <button class="secondary" id="voice-import" type="button" disabled>Importar áudio</button>
      <input id="voice-file" type="file" accept="audio/*,.m4a,.wav,.mp3,.ogg,.opus,.webm,.flac,.aac" hidden>
      <button class="secondary" id="voice-stop" type="button" hidden>Parar gravação</button>
      <button class="secondary" id="voice-download" type="button" hidden>Baixar áudio</button>
      <button class="secondary" id="voice-share" type="button" hidden>Compartilhar áudio</button>
      <button class="text-button" id="voice-delete" type="button" hidden>Apagar gravação</button>
    </div><audio controls preload="metadata" hidden></audio><p role="status"></p>
  </details>`;
}

export function bindVoice(root, poem) {
  const panel = root.querySelector('#voice-panel');
  const $ = selector => panel.querySelector(selector);
  const start = $('#voice-start');
  const stop = $('#voice-stop');
  const importButton = $('#voice-import');
  const input = $('#voice-file');
  const audio = $('audio');
  const status = $('[role=status]');
  const save = $('#voice-download');
  const share = $('#voice-share');
  const remove = $('#voice-delete');
  const canRecord = Boolean(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder);
  let recorder;
  let recording;
  let url;
  let closed = false;
  let timer;

  $('#voice-help').textContent = 'Grave ou importe uma recitação. O áudio fica neste navegador.';
  function busy(active) {
    start.disabled = active || !canRecord;
    importButton.disabled = remove.disabled = active;
  }
  function asFile() {
    const type = recording.type.split(';')[0];
    const extension = Object.keys(formats).find(extension => formats[extension] === type) || 'audio';
    return new File([recording], 'recitacao.' + extension, { type: recording.type });
  }
  function show(blob) {
    if (closed || !blob?.size) return;
    if (url) URL.revokeObjectURL(url);
    recording = blob;
    url = URL.createObjectURL(blob);
    audio.src = url;
    audio.hidden = save.hidden = remove.hidden = false;
    share.hidden = !navigator.canShare?.({ files: [asFile()] });
  }
  async function store(blob, message) {
    await recordings.save(poem.id, blob);
    show(blob);
    status.textContent = message;
  }
  recordings.get(poem.id).then(show).catch(() => {
    status.textContent = 'Não foi possível abrir o áudio deste poema.';
  }).finally(() => { if (!closed) busy(false); });
  audio.onerror = () => { status.textContent = 'Este navegador não conseguiu tocar o áudio. Você ainda pode baixar o arquivo.'; };
  importButton.onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file || closed) return;
    const extension = file.name.split('.').at(-1).toLowerCase();
    const guessedType = formats[extension];
    const type = file.type.startsWith('audio/') ? file.type : guessedType;
    if (!file.size || file.size > limit || !type) {
      status.textContent = 'Escolha um arquivo de áudio de até 30 MB, como MP3, M4A ou WAV.';
      return;
    }
    if (recording && !confirm('Substituir o áudio atual por este arquivo?')) return;
    busy(true);
    try { await store(file.slice(0, file.size, type), 'Áudio importado e salvo neste navegador.'); }
    catch { status.textContent = 'Não foi possível guardar esse arquivo. Confira o espaço disponível.'; }
    finally { busy(false); }
  };
  remove.onclick = async () => {
    if (!confirm('Apagar o áudio deste navegador?')) return;
    busy(true);
    try {
      await recordings.remove(poem.id);
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
      url = recording = undefined;
      audio.hidden = save.hidden = remove.hidden = share.hidden = true;
      status.textContent = 'Áudio apagado.';
    } catch { status.textContent = 'Não foi possível apagar o áudio.'; }
    finally { busy(false); }
  };
  start.onclick = async () => {
    if (recording && !confirm('Substituir o áudio atual por uma nova gravação?')) return;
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
        status.textContent = 'A gravação foi interrompida.';
        if (capture.state !== 'inactive') capture.stop();
      };
      capture.onstop = async () => {
        clearTimeout(timer);
        stream.getTracks().forEach(track => track.stop());
        stop.hidden = true;
        try {
          const blob = new Blob(chunks, { type: capture.mimeType || chunks[0]?.type });
          if (blob.size) {
            await store(blob, 'Gravação privada salva neste aparelho.');
          } else status.textContent = 'Nenhum áudio foi gravado.';
        } catch { status.textContent = 'Não foi possível guardar o áudio.'; }
        finally { busy(false); }
      };
      capture.start(1000);
      timer = setTimeout(() => { if (capture.state === 'recording') capture.stop(); }, 10 * 60 * 1000);
      stop.hidden = false;
      status.textContent = 'Gravando…';
      stop.focus();
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      status.textContent = 'Não foi possível usar o microfone. Veja se o navegador tem permissão.';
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
    catch (error) { if (error.name !== 'AbortError') status.textContent = 'Não foi possível compartilhar. Você pode baixar o arquivo.'; }
  };
  return () => {
    closed = true;
    clearTimeout(timer);
    if (recorder?.state === 'recording') recorder.stop();
    if (url) URL.revokeObjectURL(url);
  };
}
