export const MOTION_IDS = {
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
  'sumo-deadlift': 'sumo-deadlift', 'low-bar-squat': 'low-bar-squat', 'reverse-lunge': 'reverse-lunge',
  'glute-bridge': 'glute-bridge', 'hammer-curl': 'hammer-curl', 'barbell-curl': 'barbell-curl',
  'front-squat': 'front-squat', 'overhead-press': 'overhead-press', 'landmine-press': 'landmine-press',
  'hang-clean': 'hang-clean', 'power-clean': 'power-clean', 'box-jump': 'box-jump',
  'depth-box-jump': 'depth-box-jump', 'lateral-box-jump': 'lateral-box-jump', 'dumbbell-fly': 'dumbbell-fly',
  'dumbbell-pullover': 'dumbbell-pullover', 'close-grip-bench-press': 'close-grip-bench-press', 'dumbbell-floor-press': 'dumbbell-floor-press',
  'overhead-dumbbell-triceps-extension': 'overhead-dumbbell-triceps-extension', 'lying-dumbbell-triceps-extension': 'lying-dumbbell-triceps-extension',
  'concentration-curl': 'concentration-curl', 'incline-dumbbell-curl': 'incline-dumbbell-curl', 'bent-over-dumbbell-reverse-fly': 'bent-over-dumbbell-reverse-fly',
  'barbell-upright-row': 'barbell-upright-row', 'single-leg-romanian-deadlift': 'single-leg-romanian-deadlift', 'step-up': 'step-up',
  'smith-machine-bench-press': 'smith-machine-bench-press', 'smith-machine-incline-press': 'smith-machine-incline-press',
  'standing-leg-curl-machine': 'standing-leg-curl-machine', 'machine-calf-raise': 'machine-calf-raise', 'triceps-extension-machine': 'triceps-extension-machine',
  'assisted-dip': 'assisted-dip', 'low-to-high-cable-fly': 'low-to-high-cable-fly', 'single-arm-cable-row': 'single-arm-cable-row',
  'kneeling-single-arm-lat-pulldown': 'kneeling-single-arm-lat-pulldown', 'cable-reverse-fly': 'cable-reverse-fly', 'standing-cable-chest-press': 'standing-cable-chest-press',
  'cable-pull-through': 'cable-pull-through', 'pallof-press': 'pallof-press', 'cable-woodchop': 'cable-woodchop',
  'incline-push-up': 'incline-push-up', 'pike-push-up': 'pike-push-up', 'bodyweight-squat': 'bodyweight-squat',
  'bird-dog': 'bird-dog', 'hollow-body-hold': 'hollow-body-hold', 'dead-bug': 'dead-bug',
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
