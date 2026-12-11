import catalog from './exercises.json';
import motionCatalog from './motionExercises.json';

export const EXERCISES = [...catalog, ...motionCatalog];
export async function loadFlowExercises() {
  try {
    const module = await import('./flowExercises.json');
    return module.default;
  } catch (error) {
    throw new Error('No se pudo cargar el catálogo de ejercicios adicionales.', { cause: error });
  }
}
export const CARDIO_OPTIONS = [
  { id: 'cinta', name: 'Cinta de correr' },
  { id: 'escaladora', name: 'Escaladora (StairMaster)' },
  { id: 'bicicleta', name: 'Bicicleta estática' },
  { id: 'eliptica', name: 'Elíptica' },
  { id: 'remo', name: 'Remo' },
  { id: 'exterior', name: 'Caminata o carrera al aire libre' },
  { id: 'otro', name: 'Otro cardio' },
];

export const MUSCLE_NAMES = {
  pec: 'Pectorales', delt: 'Deltoides', biceps: 'Bíceps', triceps: 'Tríceps',
  trap: 'Trapecios', lats: 'Dorsales', erec: 'Erectores espinales', abs: 'Abdominales',
  quads: 'Cuádriceps', hams: 'Isquiotibiales', glutes: 'Glúteos', calves: 'Gemelos',
  add: 'Aductores', abd: 'Abductores', forearms: 'Antebrazos', serratus: 'Serrato anterior',
  upperBack: 'Espalda alta', neck: 'Cuello', levator: 'Elevador de la escápula',
};

export const EQUIPMENT_NAMES = {
  maquina: 'Máquina', polea: 'Polea', manc: 'Mancuernas', barra: 'Barra', corp: 'Peso corporal', cardio: 'Cardio',
  banda: 'Banda elástica', kettlebell: 'Pesa rusa', pelota: 'Pelota', trineo: 'Trineo', cuerda: 'Cuerda',
  rodillo: 'Rodillo', bosu: 'BOSU', ergometro: 'Ergómetro', rueda: 'Rueda abdominal', otro: 'Otro equipo', weighted: 'Con peso adicional',
};

export const PATTERN_NAMES = {
  eh: 'Empuje horizontal', ev: 'Empuje vertical', th: 'Tracción horizontal', tv: 'Tracción vertical',
  rod: 'Dominante de rodilla', bis: 'Bisagra de cadera', ec: 'Extensión de cadera', er: 'Extensión de rodilla',
  fr: 'Flexión de rodilla', abdu: 'Abducción de cadera', addu: 'Aducción de cadera', fp: 'Flexión plantar',
  core: 'Core', fc: 'Flexión de codo', xc: 'Extensión de codo', hom: 'Aislamiento de hombro', enc: 'Elevación escapular', cardio: 'Cardio',
};
