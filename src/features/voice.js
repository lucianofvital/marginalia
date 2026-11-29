import { recordings } from '../data.js';
import { download } from '../ui.js';

export function bindVoice(root, poem) {
  const panel = root.querySelector('#voice-panel');
  const start = panel.querySelector('#voice-start');
  const stop = panel.querySelector('#voice-stop');
  const audio = panel.querySelector('audio');
  const status = panel.querySelector('[role=status]');
  const save = panel.querySelector('#voice-download');
  const remove = panel.querySelector('#voice-delete');
  let recorder;
  let recording;
  let url;
  let closed = false;
  let timer;
  function show(blob) {
    if (closed || !blob?.size) return;
    if (url) URL.revokeObjectURL(url);
    recording = blob;
    url = URL.createObjectURL(blob);
    audio.src = url;
    audio.hidden = save.hidden = remove.hidden = false;
  }
  recordings.get(poem.id).then(show).catch(() => {});
  if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) {
    start.disabled = true;
    status.textContent = 'A gravação pelo microfone não está disponível neste navegador.';
  }
  remove.onclick = async () => {
    if (!confirm('Apagar a gravação privada deste navegador?')) return;
    try {
      await recordings.remove(poem.id);
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
      url = recording = undefined;
      audio.hidden = save.hidden = remove.hidden = true;
      status.textContent = 'Gravação apagada.';
    } catch { status.textContent = 'Não foi possível apagar a gravação.'; }
  };
  start.onclick = async () => {
    if (recording && !confirm('Gravar de novo? A nova gravação substitui a anterior neste aparelho.')) return;
    start.disabled = remove.disabled = true;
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
        stop.disabled = true;
        try {
          const blob = new Blob(chunks, { type: capture.mimeType || chunks[0]?.type });
          if (blob.size) {
            show(blob);
            await recordings.save(poem.id, blob);
            status.textContent = 'Gravação privada salva neste aparelho.';
          } else status.textContent = 'Nenhum áudio foi gravado.';
        } catch { status.textContent = 'Não foi possível guardar o áudio. Baixe uma cópia antes de sair.'; }
        finally { start.disabled = remove.disabled = false; }
      };
      capture.start(1000);
      timer = setTimeout(() => { if (capture.state === 'recording') capture.stop(); }, 10 * 60 * 1000);
      stop.disabled = false;
      status.textContent = 'Gravando…';
      stop.focus();
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      status.textContent = 'Não foi possível usar o microfone. Veja se o navegador tem permissão.';
      start.disabled = remove.disabled = false;
    }
  };
  stop.onclick = () => { if (recorder?.state === 'recording') recorder.stop(); };
  save.onclick = () => {
    const extension = recording.type.includes('mp4') ? 'm4a' : recording.type.includes('ogg') ? 'ogg' : 'webm';
    download('recitacao.' + extension, recording, recording.type);
  };
  return () => {
    closed = true;
    clearTimeout(timer);
    if (recorder?.state === 'recording') recorder.stop();
    if (url) URL.revokeObjectURL(url);
  };
}
