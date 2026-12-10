import { CARDIO_OPTIONS, EXERCISES } from './exercises.js';
import { estimateWorkoutDuration } from './calculations.js';

const FOCUS_GROUPS = {
  balanced: ['pec', 'lats', 'quads', 'hams', 'delt', 'abs'],
  upper: ['pec', 'lats', 'delt', 'biceps', 'triceps'],
  lower: ['quads', 'hams', 'glutes', 'calves', 'abs'],
  push: ['pec', 'delt', 'triceps', 'quads'],
  pull: ['lats', 'biceps', 'trap', 'hams'],
  legs: ['quads', 'glutes', 'hams', 'calves'],
};
const EQUIPMENT = ['maquina', 'polea', 'manc', 'barra', 'corp'];

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `fl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function focusForDay(focus, index) {
  if (focus === 'upperLower') return index % 2 === 0 ? 'upper' : 'lower';
  if (focus === 'pushPull') return ['push', 'pull', 'legs'][index % 3];
  if (focus === 'selected') return 'selected';
  return focus;
}

function targetsFor(focus, selectedMuscles) {
  if (focus === 'selected') return selectedMuscles;
  return FOCUS_GROUPS[focus] ?? FOCUS_GROUPS.balanced;
}

function chooseExercise(muscle, equipment, dayIndex, variety, used) {
  const candidates = EXERCISES.filter((exercise) => exercise.primary.includes(muscle) && equipment.includes(exercise.equipment));
  if (!candidates.length) return null;
  const start = (dayIndex + variety) % candidates.length;
  return candidates.map((_, index) => candidates[(start + index) % candidates.length]).find((exercise) => !used.has(exercise.id)) ?? null;
}

function createStrengthItem(source, level, goal) {
  const sets = level === 'avanzado' ? 4 : level === 'intermedio' ? 3 : 2;
  const reps = goal === 'fuerza' && source.type === 'comp' ? 5 : level === 'principiante' ? 10 : 8;
  const rest = source.type === 'comp'
    ? goal === 'fuerza' ? (level === 'principiante' ? 150 : 180) : level === 'avanzado' ? 150 : 120
    : level === 'avanzado' ? 90 : level === 'intermedio' ? 75 : 60;
  return { uid: createId(), exId: source.id, name: source.name, eq: source.equipment, type: source.type, pat: source.pattern, prim: source.primary, sec: source.secondary, sets, reps, weight: '', rest, log: [] };
}

function createCardioItem(activity, segment) {
  const option = CARDIO_OPTIONS.find((item) => item.id === activity) ?? CARDIO_OPTIONS[0];
  return { uid: createId(), exId: `cardio-${option.id}`, name: option.name, eq: 'cardio', type: 'aisl', pat: 'cardio', prim: [], sec: [], cardio: true, activity: option.id, sets: 1, reps: 0, weight: '', rest: 0, log: [{ minutes: 5, distance: '', intensity: 3, segment }] };
}

function fitToSession(exercises, level, sessionMinutes) {
  const limit = Number(sessionMinutes);
  if (!Number.isFinite(limit) || limit < 15) return exercises;
  const fitted = [...exercises];
  const duration = () => estimateWorkoutDuration(fitted, { exp: level });
  while (fitted.filter((exercise) => !exercise.cardio).length > 1 && duration().max > limit) {
    let index = fitted.length - 1;
    while (index >= 0 && fitted[index].cardio) index -= 1;
    if (index < 0) break;
    fitted.splice(index, 1);
  }
  return fitted;
}

function createDay(index, focus, selectedMuscles, equipment, level, goal, sessionMinutes, variety, cardio, focusByDay, replacementByDay, orderByDay) {
  const dayFocus = focusByDay?.[index] ?? focusForDay(focus, index);
  if (dayFocus === 'free') return { id: createId(), name: `Día ${index + 1}`, focus: dayFocus, ex: [] };
  const targets = targetsFor(dayFocus, selectedMuscles);
  const used = new Set();
  const strength = targets.map((muscle) => {
    const exercise = chooseExercise(muscle, equipment, index, variety, used);
    if (exercise) used.add(exercise.id);
    return exercise ? createStrengthItem(exercise, level, goal) : null;
  }).filter(Boolean);
  const replacements = replacementByDay?.[index] ?? {};
  const usedExercises = new Set();
  const customized = strength.map((item) => {
    const replacement = EXERCISES.find((exercise) => exercise.id === replacements[item.exId] && exercise.equipment === item.eq && exercise.primary.some((muscle) => targets.includes(muscle)));
    const selected = replacement && !usedExercises.has(replacement.id) ? replacement : EXERCISES.find((exercise) => exercise.id === item.exId);
    if (!selected || usedExercises.has(selected.id)) return null;
    usedExercises.add(selected.id);
    return selected.id === item.exId ? item : { ...createStrengthItem(selected, level, goal), sets: item.sets, reps: item.reps, rest: item.rest };
  }).filter(Boolean);
  const preferredOrder = orderByDay?.[index] ?? [];
  const ordered = [...customized].sort((left, right) => {
    const leftIndex = preferredOrder.indexOf(left.exId);
    const rightIndex = preferredOrder.indexOf(right.exId);
    return (leftIndex < 0 ? Number.MAX_SAFE_INTEGER : leftIndex) - (rightIndex < 0 ? Number.MAX_SAFE_INTEGER : rightIndex);
  });
  const cardioItems = [createCardioItem(cardio, 'Inicio'), createCardioItem(cardio, 'Final')];
  const ex = fitToSession([...cardioItems.slice(0, 1), ...ordered, ...cardioItems.slice(1)], level, sessionMinutes);
  return { id: createId(), name: `${dayName(dayFocus, index)}`, focus: dayFocus, ex };
}

function dayName(focus, index) {
  const labels = { upper: 'Tren superior', lower: 'Tren inferior', push: 'Empuje', pull: 'Tracción', legs: 'Piernas', selected: 'Zonas elegidas', balanced: 'Cuerpo completo' };
  return `Día ${index + 1} · ${labels[focus] ?? labels.balanced}`;
}

export function generateRoutine({ days, focus, muscles = [], equipment = EQUIPMENT, level = 'principiante', goal = 'hipertrofia', sessionMinutes = '', cardio = 'cinta', variety = 0, focusByDay = {}, replacementByDay = {}, orderByDay = {} }) {
  const count = Math.max(1, Math.min(7, Number(days) || 3));
  return {
    name: focus === 'free' ? 'Rutina libre' : 'Mi rutina',
    days: Array.from({ length: count }, (_, index) => createDay(index, focus, muscles, equipment, level, goal, sessionMinutes, variety, cardio, focusByDay, replacementByDay, orderByDay)),
  };
}

export { EQUIPMENT as AVAILABLE_EQUIPMENT };
