import { empty, header, options, title } from '../ui.js';
import impact from '../presets/impact.js';
import breath from '../presets/breath.js';
import collage from '../presets/collage.js';
const presets = { impact, breath, collage };
export function expression(root, { poem, reduced, intensity }) {
  if (!poem || poem.deletedAt) { root.innerHTML = empty('Poema indisponível.'); return; }
  const staticView = reduced || !window.gsap;
  root.innerHTML = `<a class="back" href="#ler/${encodeURIComponent(poem.id)}">Voltar ao poema</a>${header('LABORATÓRIO VISUAL', 'Expressão<span>.</span>')}
    <div class="expression-controls"><label>Preset<select id="preset">${options({ impact: 'Impacto', breath: 'Respiração', collage: 'Colagem' }, Object.hasOwn(presets, poem.appearance?.motionPreset) ? poem.appearance.motionPreset : 'impact')}</select></label>
    ${staticView ? '<p class="muted">Composição estática</p>' : '<button class="primary" id="play-expression">Reproduzir</button><button class="secondary" id="reset-expression">Reiniciar</button>'}</div>
    <article class="expression-page"><h2>${title(poem)}</h2><div class="expression-lines"></div></article>`;
  const stage = root.querySelector('.expression-page');
  const preset = root.querySelector('#preset');
  const play = root.querySelector('#play-expression');
  const lines = poem.content.split('\n').map(line => {
    const element = document.createElement('span');
    element.textContent = line || '\u00a0';
    return element;
  });
  stage.querySelector('.expression-lines').append(...lines);
  let timeline;
  function setup() {
    timeline?.revert();
    stage.dataset.preset = preset.value;
    if (staticView || !poem.content) return;
    play.textContent = 'Reproduzir';
    timeline = window.gsap.timeline({ paused: true, onComplete: () => { play.textContent = 'Reproduzir'; } });
    presets[preset.value](timeline, lines);
    timeline.timeScale(intensity === 'subtle' ? 1.4 : 1);
  }
  preset.onchange = setup;
  if (play) {
    play.disabled = !poem.content;
    root.querySelector('#reset-expression').disabled = !poem.content;
    play.onclick = () => {
      if (timeline.isActive()) { timeline.pause(); play.textContent = 'Retomar'; }
      else {
        if (timeline.progress() === 1) timeline.restart();
        else timeline.play();
        play.textContent = 'Pausar';
      }
    };
    root.querySelector('#reset-expression').onclick = () => { timeline.restart(); play.textContent = 'Pausar'; };
  }
  setup();
  return () => timeline?.revert();
}
