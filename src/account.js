import { cloudClient } from './cloud.js';
import { cloudConfig } from './cloud-config.js';

export const sessionKey = cloudConfig.url ? 'sb-' + new URL(cloudConfig.url).hostname.split('.')[0] + '-auth-token' : null;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function cachedAccount() {
  if (!sessionKey) return null;
  try {
    const session = JSON.parse(localStorage.getItem(sessionKey) || 'null');
    return session?.access_token && uuid.test(session.user?.id) ? session.user : null;
  } catch { return null; }
}

const recoveryKey = 'marginalia-password-recovery';
export function isRecovering() {
  try { return sessionStorage.getItem(recoveryKey) === 'active'; } catch { return false; }
}
export function clearRecovery() {
  try { sessionStorage.removeItem(recoveryKey); } catch {}
}

export async function currentAccount() {
  const url = new URL(location.href);
  const code = url.searchParams.get('code');
  if (code) {
    url.searchParams.delete('code');
    url.hash = 'entrar';
    history.replaceState(null, '', url);
    try {
      const client = await cloudClient(cloudConfig);
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      if (!error && data.session?.user) {
        if (data.redirectType === 'PASSWORD_RECOVERY' || data.redirectType === 'recovery') {
          sessionStorage.setItem(recoveryKey, 'active');
          url.hash = 'entrar/nova-senha';
        } else {
          clearRecovery();
          url.hash = 'criar';
        }
        history.replaceState(null, '', url);
        return data.session.user;
      }
    } catch {}
    url.searchParams.set('error', 'callback');
    history.replaceState(null, '', url);
  }
  const cached = cachedAccount();
  if (!cached || !navigator.onLine) return cached;
  try {
    const client = await cloudClient(cloudConfig);
    const { data, error } = await client.auth.getSession();
    return error ? cachedAccount() : data.session?.user || null;
  } catch { return cachedAccount(); }
}

export function reloadNotebook(path = 'criar') {
  history.replaceState(null, '', '#' + path);
  location.reload();
}
