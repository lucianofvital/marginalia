import { searchPoems, setlists } from '../data.js';
import { empty, esc, header, icon, title } from '../ui.js';
export function stage(root, { records, id, notify, rehearsal }) {
  const all = searchPoems(records);
  let selection = all;
  let active = false;
  let offset = 0;
  let frame;
  let last = 0;
  let verse = 0;
  let accumulated = 0;
  let position = 0;
  let wake;
  let closed = false;
  const abort = new AbortController();
  const signal = abort.signal;
  root.innerHTML = `${header('RECITAL', 'Palco<span>.</span>')}
    <div class="stage-picker"><label>Repertório<select id="stage-list"><option value="">Todos os poemas</option><option value="favorites">Favoritos</option></select></label>
    <label>Poema<select id="stage-poem"></select></label><button class="secondary" id="stage-start">${icon('mic')} Abrir no palco</button></div>
    <details id="repertoire"><summary>Montar repertório</summary><form class="repertoire-form"><label>Nome<input name="name" required placeholder="Nome do repertório"></label><label>Editar repertório<select id="edit-list"><option value="">Novo repertório</option></select></label>
      <div class="repertoire-poems">${all.map(poem => `<label><input type="checkbox" name="poem" value="${esc(poem.id)}"> ${title(poem)}</label>`).join('') || empty('Crie um poema para montar um repertório.')}</div>
      <button class="primary" type="submit">Salvar repertório</button></form></details>
    <section class="live-stage" hidden role="dialog" aria-modal="true" aria-label="Leitura no palco">
      <header><button class="secondary" id="stage-close">Sair do palco</button><button class="secondary" id="stage-full">Tela cheia</button></header>
      <div class="stage-scroll" tabindex="0"><article><h2></h2><div class="stage-verses poetry"></div></article></div>
      <div class="stage-controls">
        <label>Fonte<input id="stage-size" type="range" min="24" max="100" value="46"></label>
        <label>Espaço<input id="stage-space" type="range" min="1" max="2.5" value="1.4" step=".1"></label>
        <label>Velocidade<input id="stage-speed" type="range" min="10" max="180" value="42"></label>
        <label>Leitura<select id="stage-mode"><option value="full">Integral</option><option value="verse">Por verso</option><option value="rehearse">Ensaio</option></select></label>
      </div>
      <div class="stage-clock" role="group" aria-label="Cronômetro de apresentação">
        <label for="slam-minutes">Minutos</label><input id="slam-minutes" type="number" min="1" max="60" value="3">
        <button id="slam-start" class="secondary" type="button">Iniciar tempo</button>
        <output id="slam-time" role="timer" aria-label="Tempo restante">03:00</output><span id="slam-status" role="status"></span>
      </div>
      <footer><button class="secondary" id="stage-prev">Anterior</button><button class="primary" id="stage-play" aria-pressed="false">Rolar</button><button class="secondary" id="stage-next">Próximo</button></footer>
    </section>`;
  const $ = selector => root.querySelector(selector);
  const layer = $('.live-stage');
  const scroller = $('.stage-scroll');
  const background = [...root.children].filter(node => node !== layer).concat(document.querySelector('.sidebar'), document.querySelector('.topbar'), document.querySelector('.skip')).filter(Boolean);
  const list = $('#stage-list');
  const picker = $('#stage-poem');
  const play = $('#stage-play');
  const mode = $('#stage-mode');
  if (rehearsal) mode.value = 'rehearse';
  let revealed = false;
  const speed = $('#stage-speed');
  let repertoires = [];
  let lines = [];
  const minutes = $('#slam-minutes');
  const timerButton = $('#slam-start');
  const timerOutput = $('#slam-time');
  const timerStatus = $('#slam-status');
  let deadline = 0;
  let clock;
  function duration() {
    return (minutes.valueAsNumber >= 1 && minutes.valueAsNumber <= 60 ? minutes.valueAsNumber : 3) * 60;
  }
  function displayTime(seconds) {
    timerOutput.value = [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
  }
  function stopClock() {
    clearInterval(clock);
    deadline = 0;
    minutes.disabled = false;
    timerButton.textContent = 'Iniciar tempo';
  }
  function updateClock() {
    const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    displayTime(seconds);
    const message = seconds === 0 ? 'Tempo encerrado.' : seconds <= 30 ? 'Últimos 30 segundos.' : '';
    if (timerStatus.textContent !== message) timerStatus.textContent = message;
    if (!seconds) stopClock();
  }
  minutes.oninput = () => displayTime(duration());
  timerButton.onclick = () => {
    if (deadline) {
      stopClock();
      displayTime(duration());
      timerStatus.textContent = '';
      return;
    }
    if (!minutes.reportValidity()) return;
    deadline = Date.now() + duration() * 1000;
    minutes.disabled = true;
    timerButton.textContent = 'Reiniciar tempo';
    updateClock();
    clock = setInterval(updateClock, 250);
  };
  function choices(preferred) {
    const repertoire = repertoires.find(item => item.id === list.value);
    selection = repertoire ? repertoire.poemIds.map(key => all.find(p => p.id === key)).filter(Boolean)
      : list.value === 'favorites' ? all.filter(p => p.favorite) : all;
    picker.innerHTML = selection.map(poem => `<option value="${esc(poem.id)}">${title(poem)}</option>`).join('');
    if (selection.some(poem => poem.id === preferred)) picker.value = preferred;
    $('#stage-start').disabled = !selection.length;
  }
  function loadLists(preferred) {
    return setlists.all().then(items => {
      if (closed) return;
      repertoires = items.filter(item => item.kind !== 'collection');
      const html = repertoires.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('');
      list.innerHTML = '<option value="">Todos os poemas</option><option value="favorites">Favoritos</option>' + html;
      $('#edit-list').innerHTML = '<option value="">Novo repertório</option>' + html;
      if (preferred) list.value = preferred;
      choices(id);
    }).catch(() => notify('Não foi possível carregar os repertórios.'));
  }
  function stop() {
    active = false;
    cancelAnimationFrame(frame);
    play.setAttribute('aria-pressed', String(mode.value === 'rehearse' && revealed));
    play.textContent = mode.value === 'rehearse' ? (revealed ? 'Ocultar verso' : 'Revelar verso') : mode.value === 'verse' ? 'Avançar automaticamente' : 'Rolar';
  }
  function showVerse() {
    if (mode.value === 'rehearse') {
      $('.stage-verses').textContent = revealed ? lines[verse] || '(Pausa)' : `Verso ${verse + 1} de ${lines.length} · oculto`;
      play.textContent = revealed ? 'Ocultar verso' : 'Revelar verso';
      play.setAttribute('aria-pressed', String(revealed));
      return;
    }
    $('.stage-verses').textContent = mode.value === 'verse' ? lines[verse] || '\u00a0' : lines.join('\n');
  }
  function showPoem() {
    stop();
    const poem = selection[offset];
    if (!poem) return;
    layer.querySelector('h2').textContent = poem.title.trim() || 'Sem título';
    lines = poem.content.split('\n');
    verse = 0;
    revealed = false;
    accumulated = 0;
    scroller.scrollTop = 0;
    position = 0;
    showVerse();
    picker.value = poem.id;
  }
  function tick(now) {
    if (!active) return;
    const seconds = last ? Math.min((now - last) / 1000, .1) : 0;
    last = now;
    if (mode.value === 'verse') {
      accumulated += seconds;
      if (accumulated >= 120 / Number(speed.value)) {
        accumulated = 0;
        if (verse >= lines.length - 1) { stop(); return; }
        verse++;
        showVerse();
      }
    } else {
      position += Number(speed.value) * seconds;
      scroller.scrollTop = position;
      if (position >= scroller.scrollHeight - scroller.clientHeight) { stop(); return; }
    }
    frame = requestAnimationFrame(tick);
  }
  async function keepAwake() {
    if (document.hidden || layer.hidden || !navigator.wakeLock || wake && !wake.released) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (layer.hidden || closed) await lock.release();
      else wake = lock;
    } catch {}
  }
  function open() {
    offset = selection.findIndex(poem => poem.id === picker.value);
    if (offset < 0) return;
    layer.hidden = false;
    background.forEach(node => { node.inert = true; });
    document.body.classList.add('on-stage');
    showPoem();
    scroller.focus();
    keepAwake();
  }
  function close() {
    stopClock();
    displayTime(duration());
    timerStatus.textContent = '';
    stop();
    layer.hidden = true;
    background.forEach(node => { node.inert = false; });
    document.body.classList.remove('on-stage');
    wake?.release().catch(() => {});
    if (document.fullscreenElement === layer) document.exitFullscreen().catch(() => {});
  }
  function move(direction) {
    stop();
    if (mode.value !== 'full' && verse + direction >= 0 && verse + direction < lines.length) { verse += direction; revealed = false; showVerse(); return; }
    if (mode.value === 'rehearse') { showVerse(); return; }
    offset = (offset + direction + selection.length) % selection.length;
    showPoem();
  }
  list.onchange = () => choices();
  $('#stage-start').onclick = open;
  $('#stage-close').onclick = () => { close(); $('#stage-start').focus(); };
  $('#stage-full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (layer.requestFullscreen) await layer.requestFullscreen();
      else notify('O navegador já está exibindo o palco em tela inteira disponível.');
    } catch { notify('Tela cheia indisponível neste navegador.'); }
  };
  $('#stage-next').onclick = () => move(1);
  $('#stage-prev').onclick = () => move(-1);
  $('#stage-size').oninput = event => layer.style.setProperty('--stage-size', event.target.value + 'px');
  $('#stage-space').oninput = event => layer.style.setProperty('--stage-space', event.target.value);
  mode.onchange = () => { stop(); revealed = false; verse = 0; accumulated = 0; scroller.scrollTop = 0; showVerse(); };
  play.onclick = () => {
    if (mode.value === 'rehearse') { revealed = !revealed; showVerse(); return; }
    if (active) { stop(); return; }
    last = 0;
    position = scroller.scrollTop;
    active = true;
    play.textContent = 'Pausar';
    play.setAttribute('aria-pressed', 'true');
    frame = requestAnimationFrame(tick);
  };
  scroller.addEventListener('wheel', stop, { passive: true, signal });
  scroller.addEventListener('touchstart', stop, { passive: true, signal });
  layer.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
      const controls = [...layer.querySelectorAll('button, input, select, [tabindex]')].filter(control => !control.disabled);
      const edge = event.shiftKey ? controls[0] : controls.at(-1);
      if (event.target === edge) {
        event.preventDefault();
        (event.shiftKey ? controls.at(-1) : controls[0]).focus();
      }
    }
    if (event.key === 'Escape' && !document.fullscreenElement) { close(); $('#stage-start').focus(); }
    if (event.target === scroller && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1); }
  }, { signal });
  document.addEventListener('visibilitychange', keepAwake, { signal });
  const form = $('.repertoire-form');
  const checks = [...form.querySelectorAll('[name=poem]')];
  let order = [];
  for (const check of checks) check.onchange = () => {
    order = order.filter(key => key !== check.value);
    if (check.checked) order.push(check.value);
  };
  $('#edit-list').onchange = event => {
    const existing = repertoires.find(item => item.id === event.target.value);
    form.elements.name.value = existing?.name || '';
    order = [...(existing?.poemIds || [])];
    checks.forEach(check => { check.checked = order.includes(check.value); });
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const name = form.elements.name.value.trim();
    if (!name || !order.length) { notify('Informe o nome e selecione pelo menos um poema.'); return; }
    const existing = repertoires.find(item => item.id === $('#edit-list').value);
    const entry = { id: existing?.id || crypto.randomUUID(), name, poemIds: [...order], ownerId: 'local-user', updatedAt: new Date().toISOString() };
    try {
      await setlists.save(entry);
      await loadLists(entry.id);
      if (closed) return;
      $('#edit-list').value = entry.id;
      notify('Repertório salvo.');
    } catch { notify('Não foi possível salvar o repertório.'); }
  };
  choices(id);
  loadLists();
  if (id && picker.value === id) open();
  return () => { closed = true; abort.abort(); close(); };
}
