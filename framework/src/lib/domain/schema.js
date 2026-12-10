export const STORAGE_KEYS = Object.freeze({
  state: 'forjalab.v1',
  onboarding: 'forjalab.onboarding.v1',
  draft: 'forjalab.draft.v1',
  sessionDraft: 'forjalab.session-draft.v1',
  theme: 'forja-theme',
  backupPrefix: 'forjalab.bak.',
});

function isRecord(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth;
}

function isOptionalRange(value, min, max) {
  return value == null || value === '' || (Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max);
}

function isLogEntry(value) {
  return isRecord(value) && isOptionalRange(value.w, 0, 1000) && isOptionalRange(value.r, 0, 100) &&
    isOptionalRange(value.minutes, 0, 1440) && isOptionalRange(value.distance, 0, 500) && isOptionalRange(value.intensity, 0, 10);
}

function isExercise(value) {
  return Boolean(isRecord(value) && typeof value.name === 'string' && value.name.length <= 80 &&
    isOptionalRange(value.sets, 0, 30) && isOptionalRange(value.reps, 0, 100) &&
    isOptionalRange(value.weight, 0, 1000) && isOptionalRange(value.rest, 0, 600) &&
    (!('restUnit' in value) || ['s', 'min'].includes(value.restUnit)) &&
    (!('log' in value) || (Array.isArray(value.log) && value.log.length <= 20 && value.log.every(isLogEntry))));
}

function isDay(value) {
  return Boolean(isRecord(value) && typeof value.name === 'string' && Array.isArray(value.ex) && value.ex.length <= 30 && value.ex.every(isExercise));
}

function isSession(value) {
  return Boolean(isRecord(value) && isDateKey(value.date) && Array.isArray(value.items) && value.items.length <= 30 && value.items.every(isExercise));
}

export function isAppState(value) {
  return Boolean(
    isRecord(value) && value.v === 1 && isRecord(value.profile) &&
    (!('sessionMinutes' in value.profile) || value.profile.sessionMinutes === '' || isOptionalRange(value.profile.sessionMinutes, 15, 240)) &&
    isRecord(value.routine) && typeof value.routine.name === 'string' && Array.isArray(value.routine.days) && value.routine.days.length <= 7 && value.routine.days.every(isDay) &&
    Array.isArray(value.sessions) && value.sessions.every(isSession) &&
    (!('custom' in value) || (Array.isArray(value.custom) && value.custom.every((exercise) => isRecord(exercise) && typeof exercise.name === 'string' && Array.isArray(exercise.prim) && Array.isArray(exercise.sec))))
  );
}

export function parseAppState(serialized) {
  let value;
  try {
    value = JSON.parse(serialized);
  } catch (error) {
    return { ok: false, reason: 'invalid-json' };
  }
  return isAppState(value)
    ? { ok: true, value }
    : { ok: false, reason: 'invalid-schema' };
}

export function emptyAppState() {
  return {
    v: 1,
    updatedAt: Date.now(),
    setupComplete: false,
    profile: { exp: '', goal: '', days: '', activity: '', sleep: '' },
    routine: { name: 'Mi rutina', days: [] },
    versions: [], sessions: [], custom: [],
    sim: { weeks: 12, scen: 'goal', adh: 85 },
    period: 4,
  };
}

export function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}
