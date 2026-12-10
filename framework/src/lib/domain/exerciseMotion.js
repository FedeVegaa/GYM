const MOTION_IDS = {
  chest_m: 'bench-press', pushup: 'knee-push-up', pullover: 'straight-arm-pulldown',
  curl_m: 'cable-biceps-curl', hack: 'smith-machine-squat', legcurl: 'prone-leg-curl',
  glute_m: 'hip-thrust', kickback: 'donkey-kick', cable_abd: 'hip-abduction-machine',
  coper: 'forearm-plank', crunch_c: 'cable-crunch', crunch_m: 'machine-crunch', legraise: 'hanging-leg-raise',
  bench: 'bench-press', db_bench: 'dumbbell-bench-press', inc_db: 'incline-dumbbell-press',
  pecdeck: 'pec-deck', cable_fly: 'standing-cable-chest-fly', dips: 'dip', sh_m: 'shoulder-press-machine',
  db_ohp: 'dumbbell-shoulder-press', lat_raise: 'lateral-raise', cable_lat: 'cable-lateral-raise',
  rev_fly: 'reverse-pec-deck', facepull: 'cable-face-pull', shrug: 'dumbbell-shrug', pulldown: 'lat-pulldown',
  pullup: 'pull-up', assist_pu: 'assisted-pull-up', row_cable: 'seated-cable-row', row_m: 'chest-supported-row-machine',
  row_db: 'single-arm-dumbbell-row', row_bb: 'bent-over-row', inv_row: 'inverted-row', curl_db: 'dumbbell-curl',
  curl_cable: 'cable-biceps-curl', pushdown: 'triceps-pushdown', oh_ext: 'overhead-cable-triceps-extension',
  squat: 'squat', goblet: 'goblet-squat', legpress: 'leg-press', bulg: 'bulgarian-split-squat', lunge: 'forward-lunge',
  legext: 'seated-leg-extension', rdl: 'romanian-deadlift', rdl_db: 'dumbbell-romanian-deadlift',
  deadlift: 'conventional-deadlift', legcurl_ly: 'prone-leg-curl', hipthrust: 'hip-thrust', backext: 'back-extension',
  abduct: 'hip-abduction-machine', adduct: 'hip-adduction-machine', calf_st: 'standing-calf-raise',
  calf_se: 'seated-calf-raise', calf_bw: 'standing-calf-raise', plank: 'forearm-plank',
};

const APPROXIMATE = new Set(['lunge', 'calf_bw', 'chest_m', 'pushup', 'pullover', 'curl_m', 'kickback', 'hack', 'legcurl', 'glute_m', 'cable_abd', 'coper', 'crunch_c', 'crunch_m', 'legraise']);

export function getMotionInfo(exercise) {
  if (exercise.cardio || exercise.eq === 'cardio') return { id: null, approximate: false };
  const key = exercise.exId || exercise.id;
  return { id: MOTION_IDS[key] ?? null, approximate: APPROXIMATE.has(key) };
}

export async function renderExerciseMotion(id, title) {
  if (!id) return { available: false, svg: '' };
  const module = await import('./workoutMotion/h2.js');
  if (!module.getExercise(id)) return { available: false, svg: '' };
  return { available: true, svg: module.renderSvg(id, { size: 320, title }) };
}
