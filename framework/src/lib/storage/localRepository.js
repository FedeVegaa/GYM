import { emptyAppState, parseAppState, STORAGE_KEYS } from '../domain/schema.js';

const MAX_BACKUPS = 3;
const LEGACY_DRAFT_KEY = 'forjalab.draft.v1';

function getStorage() {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch (error) {
    return null;
  }
}

function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function createBackup(storage) {
  const previous = storage.getItem(STORAGE_KEYS.state);
  if (!previous) return;
  const key = `${STORAGE_KEYS.backupPrefix}${dateKey()}`;
  if (!storage.getItem(key)) storage.setItem(key, previous);
  const backups = Object.keys(storage).filter((item) => item.startsWith(STORAGE_KEYS.backupPrefix)).sort();
  while (backups.length > MAX_BACKUPS) storage.removeItem(backups.shift());
}

function normalizeSessionExercise(item) {
  if (Array.isArray(item.log)) return item;
  if (item.cardio) return { ...item, log: [] };
  const count = Math.max(0, Math.min(20, Number(item.sets) || 0));
  return { ...item, log: Array.from({ length: count }, () => ({ w: item.weight ?? '', r: Number(item.reps) || 0 })) };
}

function normalizeSession(session) {
  return { ...session, items: (session.items ?? []).map(normalizeSessionExercise) };
}

function normalizeStoredState(state) {
  const { weights, measures, ...cleanState } = state;
  const { age, sex, height, weight, bf, goalKg, ...profile } = cleanState.profile ?? {};
  return { ...cleanState, profile, sessions: (cleanState.sessions ?? []).map(normalizeSession) };
}

function stripStoredBodyMeasurements(storage) {
  for (const key of Object.keys(storage).filter((item) => item === STORAGE_KEYS.state || item.startsWith(STORAGE_KEYS.backupPrefix))) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = parseAppState(raw);
      if (parsed.ok) {
        const clean = normalizeStoredState(parsed.value);
        const serialized = JSON.stringify(clean);
        if (serialized !== raw) storage.setItem(key, serialized);
      }
    } catch (error) {
      // Una copia inválida no debe impedir abrir el resto de los datos.
    }
  }
}

export function createLocalRepository(storageProvider = getStorage) {
  return {
    load() {
      const storage = storageProvider();
      if (!storage) return { ok: false, reason: 'storage-unavailable' };
      try {
        stripStoredBodyMeasurements(storage);
        const raw = storage.getItem(STORAGE_KEYS.state);
        if (raw === null) return { ok: true, value: emptyAppState(), found: false };
        const parsed = parseAppState(raw);
        return parsed.ok ? { ok: true, value: normalizeStoredState(parsed.value), found: true } : parsed;
      } catch (error) {
        return { ok: false, reason: 'read-failed' };
      }
    },

    loadOnboardingDraft() {
      const storage = storageProvider();
      if (!storage) return null;
      try {
        const raw = storage.getItem(STORAGE_KEYS.onboarding);
        if (!raw) return null;
        const draft = JSON.parse(raw);
        const value = draft && typeof draft === 'object' ? draft : null;
        if (!value) return null;
        const profile = value.profile && typeof value.profile === 'object' ? value.profile : value;
        return { ...value, profile, step: value.step === 2 ? 2 : 1 };
      } catch (error) {
        return null;
      }
    },

    saveOnboardingDraft(draft) {
      const storage = storageProvider();
      if (!storage) return { ok: false, reason: 'storage-unavailable' };
      try {
        storage.setItem(STORAGE_KEYS.onboarding, JSON.stringify(draft));
        return { ok: true };
      } catch (error) {
        return { ok: false, reason: 'write-failed' };
      }
    },

    clearOnboardingDraft() {
      const storage = storageProvider();
      try { storage?.removeItem(STORAGE_KEYS.onboarding); } catch (error) { return { ok: false, reason: 'write-failed' }; }
      return { ok: true };
    },

    loadSessionDraft() {
      const storage = storageProvider();
      try {
        const raw = storage?.getItem(STORAGE_KEYS.sessionDraft);
        if (raw) return JSON.parse(raw);
        const legacyRaw = storage?.getItem(LEGACY_DRAFT_KEY);
        const legacy = legacyRaw ? JSON.parse(legacyRaw)?.g : null;
        if (!legacy || !Array.isArray(legacy.ex)) return null;
        return {
          id: `legacy-${Date.now()}`,
          date: legacy.date,
          dayName: legacy.day,
          items: legacy.ex.map((exercise) => ({
            uid: exercise.uid,
            exId: exercise.exId ?? '',
            name: exercise.name,
            eq: exercise.eq,
            type: exercise.type,
            pat: exercise.pat,
            prim: exercise.prim ?? [],
            sec: exercise.sec ?? [],
            cardio: Boolean(exercise.cardio),
            log: (exercise.sets ?? []).map((set, index) => exercise.cardio
              ? { minutes: set.m === '' || set.m == null ? '' : Number(set.m) || 0, distance: set.d === '' || set.d == null ? '' : Number(set.d) || 0, intensity: set.i === '' || set.i == null ? '' : Number(set.i) || 0, segment: set.segment || `Intervalo ${index + 1}`, done: Boolean(set.done), warm: Boolean(set.warm) }
              : { w: set.w === '' || set.w == null ? '' : Number(set.w) || 0, r: set.r === '' || set.r == null ? '' : Number(set.r) || 0, done: Boolean(set.done), warm: Boolean(set.warm) }),
          })),
        };
      } catch (error) {
        return null;
      }
    },

    saveSessionDraft(draft) {
      const storage = storageProvider();
      if (!storage) return { ok: false, reason: 'storage-unavailable' };
      try { storage?.setItem(STORAGE_KEYS.sessionDraft, JSON.stringify(draft)); return { ok: true }; } catch (error) { return { ok: false, reason: 'write-failed' }; }
    },

    clearSessionDraft() {
      const storage = storageProvider();
      try { storage?.removeItem(STORAGE_KEYS.sessionDraft); storage?.removeItem(LEGACY_DRAFT_KEY); return { ok: true }; } catch (error) { return { ok: false, reason: 'write-failed' }; }
    },

    loadTheme() {
      const storage = storageProvider();
      try { return storage?.getItem(STORAGE_KEYS.theme) ?? null; } catch (error) { return null; }
    },

    saveTheme(theme) {
      if (!['light', 'dark'].includes(theme)) return { ok: false, reason: 'invalid-theme' };
      const storage = storageProvider();
      if (!storage) return { ok: false, reason: 'storage-unavailable' };
      try { storage?.setItem(STORAGE_KEYS.theme, theme); return { ok: true }; } catch (error) { return { ok: false, reason: 'write-failed' }; }
    },

    save(state) {
      const storage = storageProvider();
      if (!storage) return { ok: false, reason: 'storage-unavailable' };
      const serialized = JSON.stringify({ ...normalizeStoredState(state), v: 1, updatedAt: Date.now() });
      if (!parseAppState(serialized).ok) return { ok: false, reason: 'invalid-schema' };
      try {
        try { createBackup(storage); } catch (error) { /* El respaldo diario es secundario al guardado solicitado. */ }
        storage.setItem(STORAGE_KEYS.state, serialized);
        return { ok: true };
      } catch (error) {
        return { ok: false, reason: 'write-failed' };
      }
    },

    exportBackup() {
      const result = this.load();
      return result.ok ? { ok: true, value: JSON.stringify(result.value, null, 2) } : result;
    },

    exportStoredState() {
      const storage = storageProvider();
      if (!storage) return { ok: false, reason: 'storage-unavailable' };
      try {
        const value = storage.getItem(STORAGE_KEYS.state);
        return value === null ? { ok: false, reason: 'state-missing' } : { ok: true, value };
      } catch (error) {
        return { ok: false, reason: 'read-failed' };
      }
    },

    importBackup(serialized) {
      const parsed = parseAppState(serialized);
      if (!parsed.ok) return parsed;
      return this.save(parsed.value);
    },

    listBackups() {
      const storage = storageProvider();
      if (!storage) return [];
      try {
        return Object.keys(storage)
          .filter((key) => key.startsWith(STORAGE_KEYS.backupPrefix))
          .sort()
          .reverse()
          .map((key) => ({ key, date: key.slice(STORAGE_KEYS.backupPrefix.length) }));
      } catch (error) {
        return [];
      }
    },

    restoreBackup(key) {
      const storage = storageProvider();
      if (!storage || typeof key !== 'string' || !key.startsWith(STORAGE_KEYS.backupPrefix)) return { ok: false, reason: 'invalid-key' };
      try {
        const raw = storage.getItem(key);
        if (!raw) return { ok: false, reason: 'backup-missing' };
        const parsed = parseAppState(raw);
        return parsed.ok ? this.save(parsed.value) : parsed;
      } catch (error) {
        return { ok: false, reason: 'read-failed' };
      }
    },
  };
}
