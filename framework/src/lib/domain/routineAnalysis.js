import { EXERCISES, MUSCLE_NAMES } from './exercises.js';
import { estimateWorkoutDuration, formatAvailableMinutes } from './calculations.js';

const MINOR = new Set(['erec', 'add', 'abd']);
const CREDIT = 0.5;
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const average = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
const sum = (values) => values.reduce((total, value) => total + value, 0);
const repsFactor = (reps) => reps < 1 ? 0 : reps < 5 ? 0.6 : reps <= 30 ? 1 : 0.5;
const threshold = (muscle) => MINOR.has(muscle) ? { moderate: 2, high: 6, over: 16 } : { moderate: 5, high: 10, over: 20 };
const muscles = Object.keys(MUSCLE_NAMES);
const MAX_DAY_EXERCISES = 10;
const MAX_DAY_STRENGTH_SETS = 25;
const MAX_UNSPECIFIED_SESSION_MINUTES = 90;
const MAX_UNSPECIFIED_EXTENSION_MINUTES = 12;
const RECENT_SESSION_WINDOW_DAYS = 28;

function dayMetrics(day, profile = {}) {
  const duration = estimateWorkoutDuration(day.ex, profile);
  return {
    exercises: day.ex.length,
    strengthSets: day.ex.filter((exercise) => !exercise.cardio).reduce((total, exercise) => total + (Number(exercise.sets) || 0), 0),
    ...duration,
  };
}

function sessionLimit(day, profile) {
  const preferred = Number(profile.sessionMinutes);
  return Number.isFinite(preferred) && preferred >= 15
    ? preferred
    : Math.min(MAX_UNSPECIFIED_SESSION_MINUTES, dayMetrics(day, profile).max + MAX_UNSPECIFIED_EXTENSION_MINUTES);
}

function chooseDayForAddition(routine, exercise, sets, profile) {
  return routine.days.map((day) => {
    const before = dayMetrics(day, profile);
    const nextExercise = { exId: exercise.id, eq: exercise.equipment, sets, reps: 10, rest: exercise.type === 'comp' ? 120 : 75 };
    const after = { ...dayMetrics({ ...day, ex: [...day.ex, nextExercise] }, profile), exercises: before.exercises + 1, strengthSets: before.strengthSets + sets };
    return { day, before, after, limit: sessionLimit(day, profile) };
  }).filter(({ day, before, after, limit }) => day.focus !== 'free' &&
    before.exercises < MAX_DAY_EXERCISES && before.strengthSets + sets <= MAX_DAY_STRENGTH_SETS &&
    after.max <= limit && !day.ex.some((entry) => entry.exId === exercise.id))
    .sort((left, right) => left.after.max - right.after.max || left.before.exercises - right.before.exercises)[0] ?? null;
}

function addRecommendation(routine, profile, present, equipment, recommendations, id, muscle, candidateIds, sets, reason) {
  const exercise = candidateIds.map((candidateId) => EXERCISES.find((item) => item.id === candidateId))
    .find((item) => item && !present.has(item.id) && (!equipment.size || equipment.has(item.equipment)));
  if (!exercise) return false;
  const placement = chooseDayForAddition(routine, exercise, sets, profile);
  if (!placement) return false;
  const { day, before, after, limit } = placement;
  recommendations.push({ id, kind: 'add', muscle, exercise, dayId: day.id, dayName: day.name, sets, reason,
    beforeExercises: before.exercises, afterExercises: after.exercises, beforeDuration: before, afterDuration: after,
    beforeSets: before.strengthSets, afterSets: after.strengthSets, sessionLimit: limit });
  present.add(exercise.id);
  return true;
}

function formatRecommendationImpact(recommendation) {
  const duration = (range) => range?.max ? `${range.min}–${range.max} min aprox.` : 'sin duración estimada';
  if (recommendation.kind === 'add') return `${recommendation.dayName}: ${recommendation.beforeExercises} → ${recommendation.afterExercises} ejercicios, ${recommendation.beforeSets} → ${recommendation.afterSets} series y ${duration(recommendation.beforeDuration)} → ${duration(recommendation.afterDuration)}.`;
  if (recommendation.kind === 'strength') return `${recommendation.exercise.name}: ${recommendation.beforeReps} → ${recommendation.afterReps} repeticiones · ${recommendation.dayName} permanece en ${duration(recommendation.afterDuration)}.`;
  return `${recommendation.dayName}: ${recommendation.beforeSets} → ${recommendation.afterSets} series y ${duration(recommendation.beforeDuration)} → ${duration(recommendation.afterDuration)}.`;
}

function recentlyLoggedExerciseIds(sessions) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - RECENT_SESSION_WINDOW_DAYS);
  return new Set(sessions.filter((session) => {
    const date = new Date(`${session.date}T12:00:00`);
    return Number.isFinite(date.getTime()) && date >= cutoff;
  }).flatMap((session) => session.items ?? []).map((exercise) => exercise.exId).filter(Boolean));
}

export function analyzeRoutine(routine, profile) {
  const strengthDays = routine.days.filter((day) => day.ex.some((exercise) => !exercise.cardio && exercise.sets > 0));
  const weekFactor = strengthDays.length ? 1 : 0;
  const muscleStats = Object.fromEntries(muscles.map((muscle) => [muscle, { direct: 0, indirect: 0, effective: 0, frequency: 0, maxPerDay: 0, byExercise: [] }]));
  const patterns = {};
  let plannedSets = 0;
  let effectiveSets = 0;
  const days = strengthDays.map((day) => {
    const dailyMuscles = {};
    let daySets = 0;
    for (const exercise of day.ex.filter((item) => !item.cardio)) {
      const sets = Number(exercise.sets) || 0;
      if (!sets) continue;
      daySets += sets;
      const effective = sets * repsFactor(Number(exercise.reps) || 0);
      plannedSets += sets * weekFactor;
      effectiveSets += effective * weekFactor;
      patterns[exercise.pat] = (patterns[exercise.pat] || 0) + effective * weekFactor;
      for (const muscle of muscles) {
        const primary = (exercise.prim ?? []).includes(muscle);
        const secondary = !primary && (exercise.sec ?? []).includes(muscle);
        if (!primary && !secondary) continue;
        const credited = effective * (primary ? 1 : CREDIT);
        dailyMuscles[muscle] = (dailyMuscles[muscle] || 0) + credited;
        const stats = muscleStats[muscle];
        stats[primary ? 'direct' : 'indirect'] += sets * weekFactor;
        stats.effective += credited * weekFactor;
        stats.byExercise.push({ name: exercise.name, day: day.name, role: primary ? 'Principal' : 'Secundario', sets, effective: credited });
      }
    }
    for (const [muscle, effective] of Object.entries(dailyMuscles)) {
      if (effective >= 1) muscleStats[muscle].frequency += weekFactor;
      muscleStats[muscle].maxPerDay = Math.max(muscleStats[muscle].maxPerDay, effective);
    }
    const duration = estimateWorkoutDuration(day.ex, profile);
    return { name: day.name, sets: daySets, muscles: dailyMuscles, ...duration };
  });
  for (const muscle of muscles) {
    const value = muscleStats[muscle].effective;
    const limits = threshold(muscle);
    muscleStats[muscle].level = value < 0.25 ? 0 : value < limits.moderate ? 1 : value < limits.high ? 2 : value <= limits.over ? 3 : 4;
  }
  const exercises = strengthDays.flatMap((day) => day.ex.filter((item) => !item.cardio && item.sets > 0));
  return { muscleStats, patterns, days, exercises, plannedSets, effectiveSets, weekFactor };
}

function pairBalance(left, right) {
  if (!left && !right) return 0;
  return clamp(Math.min(left, right) / Math.max(left, right) / 0.75);
}

export function scoreRoutine(analysis, profile, sessions = []) {
  if (!analysis.exercises.length) return { total: 0, categories: [] };
  const groups = muscles.filter((muscle) => !MINOR.has(muscle));
  const coverageWeight = (muscle) => MINOR.has(muscle) ? 0.5 : 1;
  const coverageTotal = sum(muscles.map(coverageWeight));
  const coverage = sum(muscles.map((muscle) => coverageWeight(muscle) * clamp(analysis.muscleStats[muscle].effective / threshold(muscle).moderate))) / coverageTotal;
  const pairs = [
    [(analysis.patterns.eh || 0) + (analysis.patterns.ev || 0), (analysis.patterns.th || 0) + (analysis.patterns.tv || 0)],
    [analysis.muscleStats.quads.effective, analysis.muscleStats.hams.effective],
    [average(['pec', 'delt', 'lats', 'trap', 'biceps', 'triceps'].map((key) => analysis.muscleStats[key].effective)), average(['quads', 'hams', 'glutes', 'calves'].map((key) => analysis.muscleStats[key].effective))],
    [analysis.muscleStats.biceps.effective, analysis.muscleStats.triceps.effective],
  ];
  const balance = average(pairs.map(([left, right]) => pairBalance(left, right)));
  const frequency = average(groups.map((muscle) => clamp(analysis.muscleStats[muscle].frequency / 2)));
  const volume = average(groups.map((muscle) => {
    const current = analysis.muscleStats[muscle].effective;
    const limits = threshold(muscle);
    return current <= limits.high ? current / limits.high : current <= limits.over ? 1 : Math.max(0.4, 1 - (current - limits.over) / 20);
  }));
  const weeklyMean = average(groups.map((muscle) => analysis.muscleStats[muscle].effective));
  const totalSets = sum(analysis.exercises.map((exercise) => Number(exercise.sets) || 0)) || 1;
  const seriesShare = (predicate) => sum(analysis.exercises.filter(predicate).map((exercise) => Number(exercise.sets) || 0)) / totalSets;
  const compoundShare = seriesShare((exercise) => exercise.type === 'comp');
  const strengthShare = seriesShare((exercise) => exercise.type === 'comp' && Number(exercise.reps) <= 6);
  const hypertrophyShare = seriesShare((exercise) => Number(exercise.reps) >= 6 && Number(exercise.reps) <= 20);
  const compoundPerTrainingDay = sum(analysis.exercises.filter((exercise) => exercise.type === 'comp').map((exercise) => Number(exercise.sets) || 0)) / Math.max(1, analysis.days.length);
  const activityFactor = { sedentario: 0.4, ligero: 0.65, moderado: 0.9, alto: 1 }[profile.activity] ?? 0.65;
  const goal = profile.goal === 'fuerza'
    ? 0.6 * clamp(strengthShare / 0.4) + 0.4 * clamp(compoundShare / 0.6)
    : profile.goal === 'hipertrofia'
      ? 0.65 * hypertrophyShare + 0.35 * volume
      : 0.45 * clamp(compoundPerTrainingDay / 7) + 0.3 * activityFactor + 0.25 * Math.min(1, Number(profile.days) / 3);
  const penalties = [];
  let recovery = 1;
  const deduct = (amount, reason) => { recovery -= amount; penalties.push(reason); };
  if (profile.sleep === 'mala') deduct(0.35, 'descanso indicado como malo');
  else if (profile.sleep === 'regular') deduct(0.15, 'descanso indicado como regular');
  const longDays = analysis.days.filter((day) => day.sets > 25).length;
  if (longDays) deduct(0.15, `${longDays} día(s) con más de 25 series`);
  const peaks = muscles.filter((muscle) => analysis.muscleStats[muscle].maxPerDay > 11).length;
  if (peaks) deduct(Math.min(0.3, 0.1 * peaks), `${peaks} grupo(s) con más de 11 series efectivas por día`);
  if (Number(profile.days) > 5) deduct(0.1, 'menos de dos días libres semanales');
  const over = muscles.filter((muscle) => analysis.muscleStats[muscle].level === 4).length;
  if (over) deduct(Math.min(0.2, 0.07 * over), 'volumen semanal muy alto');
  const compounds = analysis.exercises.filter((exercise) => exercise.type === 'comp');
  const loadedShare = compounds.length ? compounds.filter((exercise) => exercise.eq === 'corp' || Number(exercise.weight) > 0).length / compounds.length : 0;
  const realSessions = sessions.filter((session) => !session.ex).length;
  const viableDays = analysis.days.length ? analysis.days.filter((day) => day.max <= (Number(profile.sessionMinutes) || MAX_UNSPECIFIED_SESSION_MINUTES)).length / analysis.days.length : 0;
  const categories = [
    { name: 'Cobertura muscular', score: Math.round(20 * coverage), max: 20, detail: 'Cobertura proporcional hasta el volumen moderado orientativo de cada grupo.' },
    { name: 'Equilibrio', score: Math.round(15 * balance), max: 15, detail: 'Compara empuje/tracción, cuádriceps/isquiotibiales, tren superior/inferior y brazos.' },
    { name: 'Frecuencia', score: Math.round(15 * frequency), max: 15, detail: 'Valora la distribución semanal del trabajo efectivo en los grupos principales.' },
    { name: 'Volumen', score: Math.round(15 * volume), max: 15, detail: `Media de ${weeklyMean.toFixed(1)} series efectivas por grupo principal.` },
    { name: 'Recuperación', score: Math.round(15 * clamp(recovery)), max: 15, detail: penalties.length ? `Ajuste orientativo: ${penalties.join('; ')}.` : 'Sin ajustes según los datos opcionales de descanso y distribución.' },
    { name: 'Objetivo', score: Math.round(10 * clamp(goal)), max: 10, detail: `Prescripción contrastada con “${profile.goal || 'objetivo general'}”; no predice resultados.` },
    { name: 'Progresión y viabilidad', score: Math.round(10 * (0.55 * loadedShare + 0.25 * Math.min(1, realSessions / 6) + 0.2 * viableDays)), max: 10, detail: `${Math.round(loadedShare * 100)} % de ejercicios compuestos tienen carga inicial o son de peso corporal; se consideran tus sesiones guardadas y duración estimada.` },
  ];
  return { total: categories.reduce((total, item) => total + item.score, 0), categories };
}

const CANDIDATES = {
  pec: ['chest_m', 'pecdeck'], delt: ['lat_raise', 'rev_fly'], biceps: ['curl_cable', 'curl_db'], triceps: ['pushdown', 'oh_ext'],
  trap: ['rev_fly', 'shrug', 'facepull'], lats: ['row_m', 'pulldown', 'pullover'], erec: ['backext'], abs: ['crunch_c', 'crunch_m', 'legraise'],
  quads: ['legext', 'legpress'], hams: ['legcurl', 'legcurl_ly', 'rdl_db'], glutes: ['hipthrust', 'glute_m', 'kickback'],
  calves: ['calf_st', 'calf_se'], add: ['adduct', 'coper'], abd: ['abduct', 'cable_abd'],
};

export function buildRecommendations(routine, profile = {}, sessions = []) {
  const analysis = analyzeRoutine(routine, profile);
  const present = new Set(routine.days.flatMap((day) => day.ex.map((exercise) => exercise.exId)));
  for (const id of recentlyLoggedExerciseIds(sessions)) present.add(id);
  const equipment = new Set(routine.days.flatMap((day) => day.ex.filter((exercise) => !exercise.cardio).map((exercise) => exercise.eq)));
  const recommendations = [];
  const setTarget = ['principiante'].includes(profile.exp) ? 2 : 3;
  const push = (analysis.patterns.eh || 0) + (analysis.patterns.ev || 0);
  const pull = (analysis.patterns.th || 0) + (analysis.patterns.tv || 0);
  if (!(analysis.patterns.tv || 0)) addRecommendation(routine, profile, present, equipment, recommendations, 'pattern-tv', 'lats', ['pulldown', 'assist_pu'], setTarget, 'Falta tracción vertical en los días planificados. Esta propuesta la ubica en el día con más margen y usa equipamiento que ya aparece en tu rutina.');
  if (!(analysis.patterns.th || 0)) addRecommendation(routine, profile, present, equipment, recommendations, 'pattern-th', 'lats', ['row_m', 'row_cable'], setTarget, 'Falta tracción horizontal en tu rutina. Se prioriza un día que respete el tiempo y la cantidad de ejercicios que ya tienes.');
  else if (pull < push * 0.75) addRecommendation(routine, profile, present, equipment, recommendations, 'pattern-pull', 'lats', ['row_m', 'facepull'], setTarget, 'Tu plan incluye bastante más empuje que tracción; esta opción ayuda a equilibrar la selección semanal.');
  const musclePriority = profile.goal === 'fuerza'
    ? ['pec', 'quads', 'hams', 'lats', 'glutes', 'delt']
    : profile.goal === 'hipertrofia'
      ? ['pec', 'lats', 'quads', 'hams', 'glutes', 'delt', 'biceps', 'triceps']
      : ['quads', 'hams', 'glutes', 'lats', 'pec', 'delt', 'biceps', 'triceps'];
  const weakMuscles = musclePriority.filter((muscle) => analysis.muscleStats[muscle]?.level <= 1)
    .sort((left, right) => {
      const leftRatio = analysis.muscleStats[left].effective / threshold(left).moderate;
      const rightRatio = analysis.muscleStats[right].effective / threshold(right).moderate;
      return leftRatio - rightRatio || musclePriority.indexOf(left) - musclePriority.indexOf(right);
    });
  for (const muscle of weakMuscles) {
    if (recommendations.filter((item) => item.kind === 'add').length >= 3) break;
    const sets = MINOR.has(muscle) ? 2 : setTarget;
    addRecommendation(routine, profile, present, equipment, recommendations, `add-${muscle}`, muscle, CANDIDATES[muscle] ?? [], sets,
      `${MUSCLE_NAMES[muscle]} recibe ${analysis.muscleStats[muscle].effective.toFixed(1)} series efectivas planificadas por semana. La propuesta cubre este hueco sin superar el límite de tiempo o carga del día.`);
  }
  if (profile.goal === 'fuerza') {
    const target = routine.days.flatMap((day) => day.ex.map((exercise) => ({ day, exercise }))).find(({ exercise }) => !exercise.cardio && exercise.type === 'comp' && Number(exercise.reps) > 6);
    if (target) {
      const before = dayMetrics(target.day, profile);
      const after = dayMetrics({ ...target.day, ex: target.day.ex.map((exercise) => exercise.uid === target.exercise.uid ? { ...exercise, reps: 5 } : exercise) }, profile);
      recommendations.push({ id: `strength-${target.exercise.uid}`, kind: 'strength', muscle: target.exercise.prim?.[0] ?? 'pec', exercise: target.exercise, dayId: target.day.id, dayName: target.day.name, sets: 0,
        reason: 'Tu objetivo es fuerza y este compuesto está programado a más de seis repeticiones. El ajuste cambia solo la prescripción; la carga queda para que la determines al registrar.',
        beforeExercises: before.exercises, afterExercises: after.exercises, beforeDuration: before, afterDuration: after, beforeSets: before.strengthSets, afterSets: after.strengthSets,
        beforeReps: Number(target.exercise.reps), afterReps: 5 });
    }
  }
  for (const muscle of muscles.filter((key) => analysis.muscleStats[key].level === 4 || analysis.muscleStats[key].maxPerDay > 11)) {
    const target = routine.days.flatMap((day) => day.ex.map((exercise) => ({ day, exercise }))).filter(({ exercise }) => exercise.prim?.includes(muscle) && Number(exercise.sets) > 2).sort((left, right) => Number(right.exercise.sets) - Number(left.exercise.sets))[0];
    if (target) {
      const before = dayMetrics(target.day, profile);
      const changed = { ...target.exercise, sets: Math.max(1, Number(target.exercise.sets) - 1) };
      const afterDay = { ...target.day, ex: target.day.ex.map((exercise) => exercise.uid === target.exercise.uid ? changed : exercise) };
      const after = dayMetrics(afterDay, profile);
      recommendations.push({ id: `reduce-${muscle}`, kind: 'reduce', muscle, exercise: target.exercise, dayId: target.day.id, dayName: target.day.name, sets: changed.sets,
        reason: `${MUSCLE_NAMES[muscle]} concentra ${analysis.muscleStats[muscle].effective.toFixed(1)} series efectivas planificadas. Esta acción solo baja una serie del ejercicio indicado.`,
        beforeExercises: before.exercises, afterExercises: after.exercises, beforeDuration: before, afterDuration: after, beforeSets: before.strengthSets, afterSets: after.strengthSets });
    }
  }
  return recommendations.slice(0, 4).map((recommendation) => ({ ...recommendation, impact: formatRecommendationImpact(recommendation) }));
}

export function applyRecommendation(routine, recommendation, sessions = [], profile = {}) {
  if (recommendation.kind === 'reduce' || recommendation.kind === 'strength') {
    const target = routine.days.find((day) => day.id === recommendation.dayId)?.ex.find((exercise) => exercise.uid === recommendation.exercise.uid);
    if (!target) return routine;
    return { ...routine, days: routine.days.map((day) => day.id !== recommendation.dayId ? day : { ...day, ex: day.ex.map((exercise) => exercise.uid !== recommendation.exercise.uid ? exercise : recommendation.kind === 'reduce' ? { ...exercise, sets: Math.max(1, Number(exercise.sets) - 1) } : { ...exercise, reps: 5 }) }) };
  }
  const day = routine.days.find((item) => item.id === recommendation.dayId);
  const exercise = recommendation.exercise;
  const existingEquipment = new Set(routine.days.flatMap((item) => item.ex.filter((entry) => !entry.cardio).map((entry) => entry.eq)));
  const daySets = day?.ex.filter((item) => !item.cardio).reduce((total, item) => total + (Number(item.sets) || 0), 0) ?? 0;
  const limit = Number(recommendation.sessionLimit);
  const nextExercise = { exId: exercise.id, eq: exercise.equipment, sets: recommendation.sets, reps: 10, rest: exercise.type === 'comp' ? 120 : 75 };
  const afterDuration = estimateWorkoutDuration([...(day?.ex ?? []), nextExercise], profile);
  if (!day || day.focus === 'free' || day.ex.length >= MAX_DAY_EXERCISES || daySets + recommendation.sets > MAX_DAY_STRENGTH_SETS || (Number.isFinite(limit) && afterDuration.max > limit) || routine.days.some((item) => item.ex.some((entry) => entry.exId === exercise.id)) || recentlyLoggedExerciseIds(sessions).has(exercise.id) || (existingEquipment.size && !existingEquipment.has(exercise.equipment))) return routine;
  const item = { uid: globalThis.crypto?.randomUUID?.() ?? `fl-${Date.now()}`, exId: exercise.id, name: exercise.name, eq: exercise.equipment, type: exercise.type, pat: exercise.pattern, prim: exercise.primary, sec: exercise.secondary, sets: recommendation.sets, reps: 10, weight: '', rest: exercise.type === 'comp' ? 120 : 75, log: [] };
  return { ...routine, days: routine.days.map((entry) => entry.id === day.id ? { ...entry, ex: [...entry.ex, item] } : entry) };
}

export function routineObservations(routine, profile) {
  const analysis = analyzeRoutine(routine, profile);
  if (!analysis.exercises.length) return ['La rutina aún no tiene ejercicios de fuerza.'];
  const observations = muscles.filter((muscle) => analysis.muscleStats[muscle].level === 0).map((muscle) => `${MUSCLE_NAMES[muscle]} no reciben trabajo registrado en la rutina.`);
  const sessionLimit = Number(profile.sessionMinutes);
  if (Number.isFinite(sessionLimit) && sessionLimit >= 15) {
    const longDays = routine.days.filter((day) => estimateWorkoutDuration(day.ex, profile).max > sessionLimit);
    if (longDays.length) observations.unshift(`${longDays.map((day) => day.name).join(', ')} podría${longDays.length === 1 ? '' : 'n'} superar el tiempo disponible de ${formatAvailableMinutes(sessionLimit)}. Puedes quitar ejercicios o ajustar series y descansos.`);
  }
  for (const muscle of muscles) {
    const stats = analysis.muscleStats[muscle];
    if (stats.level === 1) observations.push(`${MUSCLE_NAMES[muscle]}: volumen bajo (${stats.effective.toFixed(1)} series efectivas por semana).`);
    if (stats.level === 4) observations.push(`${MUSCLE_NAMES[muscle]}: volumen alto (${stats.effective.toFixed(1)} series efectivas); revisa cómo recuperas.`);
    if (stats.maxPerDay > 11) observations.push(`${MUSCLE_NAMES[muscle]}: concentra ${stats.maxPerDay.toFixed(1)} series efectivas en un mismo día.`);
  }
  if (analysis.patterns.th + analysis.patterns.tv < (analysis.patterns.eh + analysis.patterns.ev) * 0.75) observations.push('Hay menos trabajo de tracción que de empuje en la rutina.');
  if (analysis.days.some((day) => day.sets > 25)) observations.push('Algún día supera 25 series de fuerza; considera repartir el volumen.');
  if (Number(profile.days) > 0 && routine.days.length !== Number(profile.days)) observations.push(`La rutina tiene ${routine.days.length} días planificados y tu perfil indica ${profile.days}.`);
  return observations;
}
