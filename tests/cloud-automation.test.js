import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCloudScheduler } from '../src/cloud-automation.js';

test('repete falhas com espera crescente e processa edições feitas durante uma tentativa', async context => {
  context.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  let online = true;
  let calls = 0;
  const reports = [];
  const queue = createCloudScheduler({
    debounce: 5,
    retryBase: 10,
    available: () => online,
    report(result, phase) { reports.push(phase || result?.failed || 'retry'); },
    async sync() {
      calls++;
      if (calls === 1) throw Error('rede');
      if (calls === 2) return { failed: 1 };
      if (calls === 3) queue();
      return { failed: 0 };
    }
  });

  async function tick(ms) {
    context.mock.timers.tick(ms);
    await Promise.resolve();
  }

  queue();
  queue();
  await tick(5);
  assert.equal(calls, 1);
  queue();
  await tick(9);
  assert.equal(calls, 1);
  await tick(1);
  assert.equal(calls, 2);
  await tick(19);
  assert.equal(calls, 2);
  await tick(1);
  assert.equal(calls, 3);
  await tick(0);
  assert.equal(calls, 4);
  online = false;
  queue();
  await tick(100);
  assert.equal(calls, 4);
  online = true;
  queue(true);
  await tick(0);
  assert.equal(calls, 5);
  assert.equal(reports.filter(report => report === 'syncing').length, 5);
});
