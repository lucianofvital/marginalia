import { cloudClient, syncPoems } from './cloud.js';
import { cloudConfig } from './cloud-config.js';

const preference = 'marginalia-cloud-auto';
let timer;
let current;
export function cloudEnabled() {
  try { return localStorage.getItem(preference); } catch { return null; }
}
export function enableCloud(userId) {
  localStorage.setItem(preference, userId);
}
export function disableCloud() {
  localStorage.removeItem(preference);
  clearTimeout(timer);
}
export function runCloudSync(client, options) {
  if (!current) {
    const operation = () => syncPoems(client, cloudConfig.url, undefined, undefined, options);
    current = (navigator.locks ? navigator.locks.request('marginalia-cloud', operation) : operation())
      .finally(() => { current = null; });
  }
  return current;
}
export function scheduleCloud(report) {
  clearTimeout(timer);
  if (!cloudEnabled() || !navigator.onLine) return;
  timer = setTimeout(async () => {
    const owner = cloudEnabled();
    if (!owner || !navigator.onLine || /^#(?:palco|ensaio|publico)(?:\/|$)/.test(location.hash)) return;
    try {
      const client = await cloudClient(cloudConfig);
      const { data } = await client.auth.getSession();
      if (data.session?.user?.id !== owner || cloudEnabled() !== owner) {
        report(null);
        return;
      }
      const pushOnly = /^#criar(?:\/|$)/.test(location.hash);
      report(await runCloudSync(client, { pushOnly }));
    } catch { report(null); }
  }, 900);
}
