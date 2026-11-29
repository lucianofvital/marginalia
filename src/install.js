export function setupInstall() {
  const invite = document.querySelector('#install-invite');
  const open = document.querySelector('#install-open');
  const dismiss = document.querySelector('#install-dismiss');
  const dialog = document.querySelector('#install-dialog');
  const native = document.querySelector('#install-native');
  const hint = document.querySelector('#install-hint');
  const standalone = matchMedia('(display-mode: standalone)');
  const installedKey = 'marginalia-app-installed';
  let installed = false;
  let lastOfferedId;
  let prompt;
  try { installed = localStorage.getItem(installedKey) === 'yes'; } catch {}

  function recordInstallation() {
    installed = true;
    prompt = null;
    invite.hidden = true;
    dialog.close();
    try { localStorage.setItem(installedKey, 'yes'); } catch {}
  }
  standalone.addEventListener('change', () => {
    if (standalone.matches) recordInstallation();
  });
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
    native.hidden = false;
  });
  window.addEventListener('appinstalled', recordInstallation);
  dismiss.onclick = () => {
    if (invite.contains(document.activeElement)) document.querySelector('#poem-content')?.focus({ preventScroll: true });
    invite.hidden = true;
  };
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
      if (choice.outcome === 'accepted') recordInstallation();
    } catch {
      hint.textContent = 'Use o menu do navegador para instalar.';
    }
  };

  return (slot, poemId) => {
    if (!slot || installed || standalone.matches || navigator.standalone === true || lastOfferedId === poemId) return;
    lastOfferedId = poemId;
    slot.append(invite);
    invite.hidden = false;
    if (document.documentElement.dataset.motion !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.gsap?.from(invite, { opacity: 0, y: 5, duration: .24, clearProps: 'opacity,transform', overwrite: true });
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
