// Run with Node 24.24.0: node v2/test.mjs ../state-dynamics-engine
// Only synthetic in-memory sessions. No recordings, storage, or network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Script } from 'node:vm';
import { test } from 'node:test';

const root = process.argv[2];
if (!root) throw Error('Supply a local checkout of the State Dynamics revision in pack.mjs.');
const { createSession, PRE_LEDGER_ENGINE_BLOB } = await import(
  pathToFileURL(resolve(root, 'apps/simulator/src/session.ts')).href
);
const bundle = readFileSync(new URL('engine.js', import.meta.url), 'utf8');
const SDV2 = new Script('(() => {\n' + bundle + '\nreturn SDV2; })()').runInThisContext();
const diskCopy = data => JSON.parse(JSON.stringify(data));
const example = { seed: '0x51e1d', config: { stimulus: 'periodic' } };
const session = createSession(example);
const native = session.stepMany(96);
const data = diskCopy(session.exportData());

test('reproduces every frame, state, pulse flag, event and hash from the Lab', () => {
  const result = SDV2.replay(data);
  assert.equal(result.classification, 'EXACT REPLAY');
  assert.equal(result.checks.length, 14);
  assert.ok(result.checks.every(c => c.passed));
  assert.equal(result.steps.length, 96);
  assert.deepEqual(diskCopy(result.steps), diskCopy(native));
  assert.equal(result.steps[0].frame.coherenceScore, 0.5677356149989835);
  assert.equal(result.steps[0].frame.updateMagnitude, 0.1816299885743555);
  assert.deepEqual(result.steps.flatMap(s => s.events.map(e => e.step)), [30, 66, 74]);
  assert.equal(result.steps.at(-1).stateHash, 'e3da96f3');
});

test('recall off from the start matches a separate native Lab run', () => {
  const original = SDV2.replay(diskCopy(data));
  const without = createSession({ ...example, config: { ...example.config, mechanisms: { memory: false } } });
  const fork = SDV2.fork(original, -1, { memory: false });
  assert.deepEqual(diskCopy(fork.steps), diskCopy(without.stepMany(96)));
  assert.equal(fork.firstDifference, 13);
  assert.equal(fork.firstProjectionDifference, 30);
  assert.deepEqual(original.data, data);
  assert.deepEqual(diskCopy(original.steps), diskCopy(native));
});

test('changing input after a shared step matches the native run', () => {
  const changed = createSession(example);
  const steps = [changed.step()];
  changed.setInputMode('basin');
  steps.push(...changed.stepMany(95));
  const fork = SDV2.fork(SDV2.replay(data), 0, { stimulus: 'basin' });
  assert.equal(fork.firstDifference, 1);
  assert.equal(fork.firstProjectionDifference, 16);
  assert.deepEqual(diskCopy(fork.steps), diskCopy(steps));
});

test('honors the shared prefix, all one-tick pulses and the terminal controls', () => {
  const s = createSession({ seed: 99, config: { stimulus: 'align' } });
  s.stepMany(15);
  s.queuePulse();
  s.stepMany(16);
  s.setInputMode('disrupt');
  s.queuePulse();
  s.stepMany(18);
  s.queuePulse();
  s.stepMany(14);
  s.setInputMode('quiet');
  s.queuePulse();
  s.play();
  const before = diskCopy(s.exportData());
  const original = SDV2.replay(diskCopy(before));
  const fork = SDV2.fork(original, 30, { stimulus: 'basin' });
  assert.deepEqual(fork.steps.slice(0, 31), original.steps.slice(0, 31));
  assert.deepEqual(fork.steps.flatMap(s => s.pulse ? [s.frame.step] : []), [15, 31, 49]);
  assert.equal(fork.firstDifference, 32);
  assert.ok(fork.steps.slice(31).every(s => s.pulse || s.stimulus === 'basin'));
  assert.deepEqual(original.data, before);
  const memory = SDV2.fork(original, 30, { memory: false });
  assert.deepEqual(memory.steps.slice(0, 31), original.steps.slice(0, 31));
  assert.ok(memory.firstDifference > 30);
});

test('reconstructs full history beyond retention limits without filling in the export', () => {
  const s = createSession({ ...example, eventHistoryLimit: 1 });
  const steps = s.stepMany(300);
  const original = diskCopy(s.exportData());
  const replayed = SDV2.replay(original);
  assert.ok(replayed.data.eventHistory.truncated);
  assert.equal(replayed.data.eventHistory.events.length, 1);
  assert.equal(replayed.data.stateHistory.length, 64);
  assert.deepEqual(diskCopy(replayed.steps), diskCopy(steps));
  assert.deepEqual(original, diskCopy(s.exportData()));
});

test('supports the reviewed older engine pin with missing optional event metrics', () => {
  const old = diskCopy(data);
  old.provenance.engineGitBlob = PRE_LEDGER_ENGINE_BLOB;
  for (const event of old.eventHistory.events) {
    delete event.projectionDistance;
    delete event.normChange;
  }
  const result = SDV2.replay(diskCopy(old));
  assert.deepEqual(result.data, old);
  assert.deepEqual(diskCopy(result.steps), diskCopy(native));
});

test('does not invent samples or divergence for empty or unchanged runs', () => {
  const empty = SDV2.replay(diskCopy(createSession().exportData()));
  assert.deepEqual(empty.steps, []);
  const noWrites = createSession({ config: { mechanisms: { summaries: false } } });
  noWrites.stepMany(40);
  for (const fork of [
    SDV2.fork(empty, -1, { memory: false }),
    SDV2.fork(SDV2.replay(data), 95, { memory: false, stimulus: 'quiet' }),
    SDV2.fork(SDV2.replay(data), 12),
    SDV2.fork(SDV2.replay(diskCopy(noWrites.exportData())), -1, { memory: false }),
  ]) {
    assert.equal(fork.firstDifference, null);
    assert.equal(fork.firstProjectionDifference, null);
  }
});

test('rejects unsupported pins, invalid timelines, absent metrics and tampering', () => {
  for (const change of [
    s => { s.schemaVersion = 'state-dynamics-session/v3'; },
    s => { s.provenance.engineGitBlob = 'f'.repeat(40); },
    s => { s.frameCount = 16385; },
    s => s.hashes.pop(),
    s => s.stimulusSchedule.pop(),
    s => { s.stimulusSchedule[12] = 'quiet'; },
    s => { s.eventCounts[30] = 0; },
    s => { s.eventHistory.events[0].normChange += 0.001; },
    s => { s.hashes[10] = '00000000'; },
    s => { delete s.frames[0].smoothingConfidence; },
    s => { delete s.frames[0].projectionTriggered; },
    s => { s.frames[0].updateMagnitude = null; },
    s => { s.currentState.latent[0] = Infinity; },
    s => { s.config = null; },
  ]) {
    const broken = diskCopy(data);
    change(broken);
    assert.throws(() => SDV2.replay(broken), /State Dynamics/);
  }
  const original = SDV2.replay(data);
  for (const at of [-2, 2.5, 96]) assert.throws(() => SDV2.fork(original, at));
  for (const changes of [{ memory: 1 }, { stimulus: 'pulse' }, { noise: false }, null]) {
    assert.throws(() => SDV2.fork(original, 0, changes));
  }
});

test('demo matches the independent native session', () => {
  assert.deepEqual(diskCopy(SDV2.demo()), data);
});

test('low-order numeric differences retain the failed check, original values and read-only status', () => {
  const altered = diskCopy(data);
  const delta = 2e-15;
  altered.frames[7].coherenceScore += delta;
  altered.recentFrames[7].coherenceScore += delta;
  const view = SDV2.replay(altered);
  assert.equal(view.classification,'READ-ONLY');
  assert.equal(view.steps[7].frame.coherenceScore,altered.frames[7].coherenceScore);
  assert.deepEqual(view.checks.filter(c => !c.passed).map(c => c.id),['replay-consistency']);
  assert.ok(view.maxAbsError > 0 && view.maxAbsError <= 1e-12);
  assert.throws(() => SDV2.fork(view, 1, {memory:false}), /exact replay/);
  for (const key of ['frames','recentFrames']) altered[key][7].coherenceScore += 1e-8;
  assert.throws(() => SDV2.replay(altered), /verification failed/);
});
