// State Dynamics Lab v2 integration. Copyright 2026 Donald Tuttle. MPL-2.0.
// pack.mjs places this code in the same private scope as the pinned Lab modules.

// Browsers can differ in low-order bits. Inspect only if the full native
// reconstruction has the same structure, hashes, strings and discrete values.
// This never changes a failed exact check into a pass or permits a fork.
function numericDistance(a, b) {
  if (a === b) return 0;
  if (Number.isFinite(a) && Number.isFinite(b)) {
    return Number.isInteger(a) && Number.isInteger(b) ? Infinity : Math.abs(a - b);
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
      Array.isArray(a) !== Array.isArray(b)) return Infinity;
  const keys = Object.keys(a), other = Object.keys(b);
  if (keys.length !== other.length) return Infinity;
  let diff = 0;
  for (const [i, key] of keys.entries()) {
    if (other[i] !== key) return Infinity;
    diff = Math.max(diff, numericDistance(a[key], b[key]));
    if (diff > 1e-12) return Infinity;
  }
  return diff;
}

function replay(data) {
  if (data?.schemaVersion !== SESSION_SCHEMA_VERSION) {
    throw Error('Expected a State Dynamics Lab v2 session.');
  }
  const n = data.frameCount;
  if (!Number.isInteger(n) || n < 0 || n > 16384 ||
      ![data.frames, data.stimulusSchedule, data.eventCounts].every(a => Array.isArray(a) && a.length === n) ||
      !Array.isArray(data.hashes) || data.hashes.length !== n + 1) {
    throw Error('Incomplete State Dynamics Lab v2 timeline. Check the original export.');
  }
  if (![SESSION_PROVENANCE.engineGitBlob, PRE_LEDGER_ENGINE_BLOB].includes(data.provenance?.engineGitBlob)) {
    throw Error('Unrecognized State Dynamics Lab v2 engine revision.');
  }

  // Preserve all original checks, including full export replay.
  let report;
  try {
    report = evaluateSessionCompliance(data);
  } catch {
    throw Error('Malformed State Dynamics Lab v2 session. Check the original export.');
  }
  let maxAbsError = 0;
  if (!report.compliant && report.failures.length === 1 && report.failures[0].id === 'replay-consistency') {
    try {
      maxAbsError = numericDistance(replaySessionExport(data), data);
    } catch { maxAbsError = Infinity; }
  }
  const readOnly = maxAbsError > 0 && maxAbsError <= 1e-12;
  if (!report.compliant && !readOnly) {
    const failures = report.failures.map(check => check.name).join(', ');
    throw Error('State Dynamics v2 verification failed (' + failures +
      '). Use the original export and the same browser that recorded it.');
  }

  const steps = simulateTimeline(data, n, {});
  for (const [i, step] of steps.entries()) {
    if (step.stateHash !== data.hashes[i + 1] || (!readOnly && !sameJson(step.frame, data.frames[i]))) {
      throw Error('State Dynamics replay differs from the recording at step ' + i + '.');
    }
    step.frame = data.frames[i];
  }
  return { data, steps, checks: report.checks, maxAbsError,
    classification: readOnly ? 'READ-ONLY' : 'EXACT REPLAY' };
}

// Reproduce the original warm start, summary writes and pulse schedule. A fork
// changes future settings only. SimulationSession.setMechanisms() would reset
// the run, so use the engine's public stepSimulation API on a fresh context.
function simulateTimeline(data, at, changes) {
  const context = createContext(data.runId, data.seedInput, data.config);
  let state = createInitialState(data.stateId, context.seed, context.config.D);
  initializeSmoothedState(state, context);
  return data.stimulusSchedule.map((recorded, i) => {
    if (i === at + 1 && changes.memory !== undefined) {
      context.config.mechanisms.memory = changes.memory;
    }
    const pulse = recorded === 'pulse';
    const stimulus = i > at && !pulse && changes.stimulus !== undefined ? changes.stimulus : recorded;
    context.config.stimulus = stimulus;
    const { nextState, frame, events } = stepSimulation(state, context);
    state = nextState;
    return { frame, currentState: state, events, stateHash: hashState(state), stimulus, pulse };
  });
}

function differentState(a, b) {
  // Compare unrounded values. The display hashes round coordinates to six decimals.
  return a.coherence !== b.coherence || a.inputStrength !== b.inputStrength ||
    a.basinId !== b.basinId || a.latent.some((x, i) => x !== b.latent[i]);
}

function fork(original, at, changes = {}) {
  if (original.classification !== 'EXACT REPLAY') throw Error('Forks require exact replay.');
  if (!Number.isInteger(at) || at < -1 || at >= original.steps.length) {
    throw Error('Select a recorded step, or -1 for the initial state.');
  }
  if (changes === null || typeof changes !== 'object' || Array.isArray(changes) ||
      Object.keys(changes).some(k => k !== 'memory' && k !== 'stimulus') ||
      (changes.memory !== undefined && typeof changes.memory !== 'boolean') ||
      (changes.stimulus !== undefined && !PERSISTENT_STIMULI.includes(changes.stimulus))) {
    throw Error('A fork can change memory recall or a persistent input mode.');
  }
  const steps = simulateTimeline(original.data, at, changes);
  let firstDifference = null;
  let firstProjectionDifference = null;
  for (const [i, step] of steps.entries()) {
    const base = original.steps[i];
    if (firstDifference === null && differentState(step.currentState, base.currentState)) {
      firstDifference = i;
    }
    if (firstProjectionDifference === null && step.events[0]?.basinId !== base.events[0]?.basinId) {
      firstProjectionDifference = i;
    }
  }
  if ((firstDifference !== null && firstDifference <= at) ||
      (firstProjectionDifference !== null && firstProjectionDifference <= at)) {
    throw Error('The fork changed its shared prefix.');
  }
  return { steps, at, firstDifference, firstProjectionDifference };
}

function demo() {
  const session = createSession({ seed: '0x51e1d', config: { stimulus: 'periodic' } });
  session.stepMany(96);
  return session.exportData();
}
