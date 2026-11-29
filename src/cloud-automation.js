import { notebookUserId } from './data.js';
import { cloudClient, syncPoems } from './cloud.js';
import { cloudConfig } from './cloud-config.js';

let current;
export const cloudEnabled = notebookUserId;
export function runCloudSync(client, options) {
  if (!current) {
    const operation = () => syncPoems(client, cloudConfig.url, undefined, undefined, options);
    current = (navigator.locks ? navigator.locks.request('marginalia-cloud', operation) : operation())
      .finally(() => { current = null; });
  }
  return current;
}

export function createCloudScheduler({ sync, available, report, retryBase = 3000, retryLimit = 60000, debounce = 900, maxDebounce = 4000 }) {
  let timer;
  let running = false;
  let firstQueued = null;
  let failures = 0;

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(run, delay);
  }

  async function run() {
    timer = undefined;
    if (!available() || running) return;
    firstQueued = null;
    running = true;
    report(undefined, 'syncing');
    try {
      const result = await sync();
      failures = result.failed ? failures + 1 : 0;
      report(result);
    } catch {
      failures++;
      report(null);
    } finally {
      running = false;
      if (!available()) return;
      if (failures) schedule(Math.min(retryBase * 2 ** (failures - 1), retryLimit));
      else if (firstQueued !== null) schedule(0);
    }
  }

  return (restart = false) => {
    if (!available()) return;
    firstQueued ??= Date.now();
    if (running) return;
    if (restart) {
      failures = 0;
      schedule(0);
    } else if (!failures || timer === undefined) {
      schedule(Math.max(0, Math.min(debounce, firstQueued + maxDebounce - Date.now())));
    }
  };
}

const available = () => Boolean(cloudEnabled() && navigator.onLine && !document.hidden &&
  !/^#(?:palco|ensaio|publico)(?:\/|$)/.test(location.hash));

export function setupCloudSync(report) {
  return createCloudScheduler({
    available,
    report,
    async sync() {
      const owner = cloudEnabled();
      const client = await cloudClient(cloudConfig);
      const { data } = await client.auth.getSession();
      if (data.session?.user?.id !== owner || cloudEnabled() !== owner) throw new Error('Sessão indisponível.');
      return runCloudSync(client, {
        deferPull: id => location.hash === `#criar/${encodeURIComponent(id)}`
      });
    }
  });
}
