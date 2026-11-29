export function setupInstall() {
  const open = document.querySelector('#install-open');
  const dialog = document.querySelector('#install-dialog');
  const native = document.querySelector('#install-native');
  const hint = document.querySelector('#install-hint');
  const standalone = matchMedia('(display-mode: standalone)');
  let prompt;

  function availability() {
    open.hidden = standalone.matches || navigator.standalone === true;
    native.hidden = !prompt;
  }
  availability();
  standalone.addEventListener('change', availability);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
    availability();
  });
  window.addEventListener('appinstalled', () => {
    prompt = null;
    open.hidden = true;
    dialog.close();
  });
  open.onclick = () => {
    hint.textContent = '';
    native.hidden = !prompt;
    dialog.showModal();
  };
  native.onclick = async () => {
    const install = prompt;
    if (!install) return;
    prompt = null;
    native.hidden = true;
    try {
      await install.prompt();
      const choice = await install.userChoice;
      if (choice.outcome === 'accepted') dialog.close();
    } catch {
      hint.textContent = 'Use o menu do navegador para instalar.';
    }
  };
}

export function setupPrivacyNotice() {
  const note = document.querySelector('#privacy-note');
  const button = document.querySelector('#privacy-ok');
  const key = 'marginalia-storage-notice';
  try { note.hidden = localStorage.getItem(key) === 'seen'; } catch { note.hidden = false; }
  button.onclick = () => {
    note.hidden = true;
    try { localStorage.setItem(key, 'seen'); } catch {}
  };
}
