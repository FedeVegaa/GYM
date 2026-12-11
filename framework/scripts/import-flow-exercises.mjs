import { cp, mkdir, readFile, rmdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOTION_IDS } from '../src/lib/domain/exerciseMotion.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = process.argv[2] ? path.resolve(process.argv[2]) : '';
const sourceRowsPath = path.join(sourceRoot, 'data', 'exercises.json');
const targetDirectory = path.join(root, 'public', 'flow-exercises');
const licenseDirectory = path.join(root, 'public', 'licenses');
const outputPath = path.join(root, 'src', 'lib', 'domain', 'flowExercises.json');
const targetMuscles = Object.freeze({
  abs: 'abs', pectorals: 'pec', biceps: 'biceps', glutes: 'glutes', delts: 'delt',
  triceps: 'triceps', 'upper back': 'upperBack', lats: 'lats', calves: 'calves',
  quads: 'quads', forearms: 'forearms', hamstrings: 'hams', spine: 'erec', traps: 'trap',
  adductors: 'add', 'serratus anterior': 'serratus', abductors: 'abd', 'levator scapulae': 'levator',
});
const equipmentIds = Object.freeze({
  'body weight': 'corp', dumbbell: 'manc', cable: 'polea', barbell: 'barra',
  'leverage machine': 'maquina', 'smith machine': 'maquina', band: 'banda',
  'resistance band': 'banda', kettlebell: 'kettlebell', weighted: 'weighted',
  'stability ball': 'pelota', 'ez barbell': 'barra', assisted: 'maquina',
  'sled machine': 'trineo', 'medicine ball': 'pelota', rope: 'cuerda', roller: 'rodillo',
  'bosu ball': 'bosu', 'wheel roller': 'rueda', hammer: 'maquina', 'trap bar': 'barra',
  'olympic barbell': 'barra', tire: 'otro',
});
const movementPatterns = Object.freeze({
  push_h: 'eh', push_v: 'ev', pull_h: 'th', pull_v: 'tv', squat: 'rod',
  hinge: 'bis', lunge: 'rod', core: 'core', carry: 'core',
});
const musclePatterns = Object.freeze({
  biceps: 'fc', forearms: 'fc', triceps: 'xc', quads: 'er', hams: 'fr',
  glutes: 'ec', calves: 'fp', add: 'addu', abd: 'abdu', delt: 'hom',
  trap: 'enc', abs: 'core', pec: 'eh', lats: 'th', upperBack: 'th',
  erec: 'bis', serratus: 'core', neck: 'hom', levator: 'hom',
});
const knownIds = new Set([...Object.keys(MOTION_IDS), ...Object.values(MOTION_IDS)]);
const explicitDuplicates = new Set([
  'barbell-bench-press', 'barbell-squat', 'barbell-deadlift', 'barbell-romanian-deadlift',
  'barbell-front-squat', 'barbell-low-bar-squat', 'barbell-sumo-deadlift',
  'barbell-overhead-press', 'barbell-hip-thrust',
]);
const duplicateSourceIds = new Set(['1628', '0577', '0656', '1394']);

function slug(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function muscleKeys(values) {
  return [...new Set(values.map((value) => targetMuscles[value.toLowerCase()]).filter(Boolean))];
}

function patternFor(row, primary) {
  return movementPatterns[row.movementPattern] ?? musclePatterns[primary] ?? 'core';
}

function isExistingExercise(row) {
  const nameSlug = slug(row.name);
  const withoutBarbell = nameSlug.replace(/^barbell-/, '');
  return knownIds.has(nameSlug) || knownIds.has(withoutBarbell) || explicitDuplicates.has(nameSlug);
}

function toExercise(row) {
  const primary = muscleKeys([row.target]);
  const secondary = muscleKeys(row.secondaryMuscles ?? []).filter((key) => !primary.includes(key));
  const folder = `flow-exercises/${row.id}`;
  return {
    id: `flow-${row.id}`,
    name: row.id === '0697' ? `${row.name} (suelo)` : row.id === '1766' ? `${row.name} (máquina)` : row.name,
    equipment: equipmentIds[row.equipment] ?? 'otro',
    type: row.movementPattern === 'isolation' ? 'aisl' : 'comp',
    pattern: patternFor(row, primary[0]),
    primary,
    secondary,
    instructions: row.instructions,
    instructionLanguage: 'en',
    source: 'flow',
    flowMotion: {
      frames: [0, 1, 2].map((index) => `./${folder}/frame-0${index}.svg`),
      sequence: [0, 1, 2, 1],
      frameDurationMs: row.animation.frameDurationMs,
      sourceId: row.id,
    },
  };
}

async function main() {
  if (!sourceRoot) throw new Error('Indica la ruta local del repositorio flow-exercise-dataset.');
  const sourceRows = JSON.parse(await readFile(sourceRowsPath, 'utf8'));
  const included = sourceRows.filter((row) => row.animation && row.bodyPart !== 'cardio' &&
    row.movementPattern !== 'cardio' && row.target !== 'cardiovascular system' &&
    !duplicateSourceIds.has(row.id) && !isExistingExercise(row));
  await mkdir(targetDirectory, { recursive: true });
  await mkdir(licenseDirectory, { recursive: true });
  for (const row of included) {
    const sourceDirectory = path.join(sourceRoot, 'assets', row.id);
    const targetExerciseDirectory = path.join(targetDirectory, row.id);
    await mkdir(targetExerciseDirectory, { recursive: true });
    await Promise.all([0, 1, 2].map((index) => cp(
      path.join(sourceDirectory, `frame-0${index}.svg`),
      path.join(targetExerciseDirectory, `frame-0${index}.svg`),
    )));
  }
  for (const id of duplicateSourceIds) {
    const staleDirectory = path.resolve(targetDirectory, id);
    const relative = path.relative(path.resolve(targetDirectory), staleDirectory);
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error(`Ruta de recurso inesperada: ${staleDirectory}`);
    for (const index of [0, 1, 2]) {
      try { await unlink(path.join(staleDirectory, `frame-0${index}.svg`)); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    try { await rmdir(staleDirectory); }
    catch (error) { if (error.code !== 'ENOENT' && error.code !== 'ENOTEMPTY') throw error; }
  }
  await writeFile(outputPath, `${JSON.stringify(included.map(toExercise), null, 2)}\n`);
  await Promise.all(['LICENSE', 'NOTICE.md', 'ARTWORK-LICENSE'].map((file) => cp(
    path.join(sourceRoot, file), path.join(licenseDirectory, `flow-${file}`),
  )));
  for (const file of ['flow-LICENSE', 'flow-NOTICE.md', 'flow-ARTWORK-LICENSE']) {
    try { await unlink(path.join(root, 'src', 'lib', 'domain', file)); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  console.log(`Importados ${included.length} ejercicios con animación; excluidos cardio y duplicados reconocidos.`);
}

main().catch((error) => {
  console.error(`No se pudo importar Flow: ${error.message}`);
  process.exitCode = 1;
});
