export function workoutTonnage(sets) {
  return sets.reduce((total, set) => {
    const weight = Number(set?.w);
    const reps = Number(set?.r);
    return Number.isFinite(weight) && Number.isFinite(reps) && !set?.warm
      ? total + weight * reps
      : total;
  }, 0);
}

export function cardioTotals(intervals) {
  return intervals.reduce((total, interval) => ({
    minutes: total.minutes + (Number(interval?.minutes) || 0),
    distance: total.distance + (Number(interval?.distance) || 0),
  }), { minutes: 0, distance: 0 });
}

export function mondayWeekStart(date = new Date()) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

export function mondayWeekEnd(date = new Date()) {
  const end = mondayWeekStart(date);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

const EXPERIENCE_TIMING = Object.freeze({
  principiante: { transitionMin: 90, transitionMax: 180, restCompoundMin: 90, restCompoundMax: 150, restIsolationMin: 60, restIsolationMax: 105 },
  intermedio: { transitionMin: 75, transitionMax: 150, restCompoundMin: 120, restCompoundMax: 180, restIsolationMin: 75, restIsolationMax: 120 },
  avanzado: { transitionMin: 60, transitionMax: 120, restCompoundMin: 150, restCompoundMax: 210, restIsolationMin: 90, restIsolationMax: 150 },
});
const MIN_SECONDS_PER_REP = 2.5;
const MAX_SECONDS_PER_REP = 4;
const SESSION_SETUP_MIN_SECONDS = 180;
const SESSION_SETUP_MAX_SECONDS = 360;
const CARDIO_TRANSITION_MIN_SECONDS = 60;
const CARDIO_TRANSITION_MAX_SECONDS = 180;
const MINUTE_ROUNDING = 5;

function roundDown(value, increment) {
  return Math.floor(value / increment) * increment;
}

function roundUp(value, increment) {
  return Math.ceil(value / increment) * increment;
}

function strengthDuration(exercise, timing) {
  const sets = Math.max(0, Number(exercise.sets) || 0);
  if (!sets) return { minSeconds: 0, maxSeconds: 0 };
  const reps = Math.max(1, Number(exercise.reps) || 10);
  const rest = Number(exercise.rest);
  const compound = exercise.type === 'comp';
  const restMin = Number.isFinite(rest) ? Math.max(0, rest * 0.9) : compound ? timing.restCompoundMin : timing.restIsolationMin;
  const restMax = Number.isFinite(rest) ? Math.max(0, rest * 1.2) : compound ? timing.restCompoundMax : timing.restIsolationMax;
  return {
    minSeconds: sets * reps * MIN_SECONDS_PER_REP + Math.max(0, sets - 1) * restMin + timing.transitionMin,
    maxSeconds: sets * reps * MAX_SECONDS_PER_REP + Math.max(0, sets - 1) * restMax + timing.transitionMax,
  };
}

function cardioDuration(exercise) {
  const minutes = (exercise.log ?? []).reduce((total, interval) => total + Math.max(0, Number(interval.minutes) || 0), 0);
  if (!minutes) return { minSeconds: 0, maxSeconds: 0 };
  return {
    minSeconds: minutes * 60 + CARDIO_TRANSITION_MIN_SECONDS,
    maxSeconds: minutes * 60 + CARDIO_TRANSITION_MAX_SECONDS,
  };
}

export function estimateWorkoutDuration(exercises = [], profile = {}) {
  if (!Array.isArray(exercises) || !exercises.length) return { min: 0, max: 0, midpoint: 0 };
  const timing = EXPERIENCE_TIMING[profile.exp] ?? EXPERIENCE_TIMING.principiante;
  const totals = exercises.reduce((duration, exercise) => {
    const next = exercise.cardio ? cardioDuration(exercise) : strengthDuration(exercise, timing);
    return { minSeconds: duration.minSeconds + next.minSeconds, maxSeconds: duration.maxSeconds + next.maxSeconds };
  }, { minSeconds: 0, maxSeconds: 0 });
  if (!totals.maxSeconds) return { min: 0, max: 0, midpoint: 0 };
  const min = Math.max(MINUTE_ROUNDING, roundDown((totals.minSeconds + SESSION_SETUP_MIN_SECONDS) / 60, MINUTE_ROUNDING));
  const max = Math.max(min + MINUTE_ROUNDING, roundUp((totals.maxSeconds + SESSION_SETUP_MAX_SECONDS) / 60, MINUTE_ROUNDING));
  return { min, max, midpoint: Math.round((min + max) / 2 / MINUTE_ROUNDING) * MINUTE_ROUNDING };
}

export function estimateWorkoutMinutes(exercises = [], profile = {}) {
  return estimateWorkoutDuration(exercises, profile).midpoint;
}

export function formatWorkoutDuration(exercises = [], profile = {}) {
  const { min, max } = estimateWorkoutDuration(exercises, profile);
  return max ? `${min}–${max} min aprox.` : 'Sin duración estimada';
}

export function formatAvailableMinutes(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return 'Sin preferencia';
  if (value <= 60) return `${value} min`;
  const hours = Math.floor(value / 60);
  const remainder = value % 60;
  return remainder ? `${hours} h y ${remainder} min` : `${hours} h`;
}
