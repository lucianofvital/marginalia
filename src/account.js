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
        url.hash = 'inicio';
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

export function reloadNotebook(path = 'inicio') {
  history.replaceState(null, '', '#' + path);
  location.reload();
}
