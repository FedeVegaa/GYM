<script>
  import { onMount } from 'svelte';
  import { createLocalRepository } from './lib/storage/localRepository.js';
  import { cloneData } from './lib/domain/schema.js';
  import TabBar from './lib/ui/TabBar.svelte';
  import SurfaceCard from './lib/ui/SurfaceCard.svelte';
  import RoutineEditor from './lib/ui/RoutineEditor.svelte';
  import SessionRecorder from './lib/ui/SessionRecorder.svelte';
  import ProgressOverview from './lib/ui/ProgressOverview.svelte';
  import RoutinePreferences from './lib/ui/RoutinePreferences.svelte';
  import SectionTabs from './lib/ui/SectionTabs.svelte';
  import BodyOverview from './lib/ui/BodyOverview.svelte';
  import AdviceOverview from './lib/ui/AdviceOverview.svelte';
  import MethodOverview from './lib/ui/MethodOverview.svelte';
  import { generateRoutine } from './lib/domain/routineGenerator.js';
  import { formatAvailableMinutes } from './lib/domain/calculations.js';
  import { analyzeRoutine, applyRecommendation, routineObservations, scoreRoutine } from './lib/domain/routineAnalysis.js';
  import { registerSW } from 'virtual:pwa-register';

  const repository = createLocalRepository();
  let dataReady = $state(false);
  let theme = $state(initialTheme());
  let state = $state(null);
  let selectedTab = $state('home');
  let lastTab = $state('home');
  let trainingSection = $state('rutina');
  let progressSection = $state('resumen');
  let bodySection = $state('cuerpo');
  let status = $state('Comprobando el almacenamiento local…');
  let storagePersistenceStatus = $state('Comprobando las opciones de conservación de datos…');
  let backupText = $state('');
  let localBackups = $state([]);
  let importText = $state('');
  let setupStep = $state(1);
  let onboardingActive = $state(false);
  let profileDraft = $state({ days: 3, exp: 'principiante', goal: 'hipertrofia', activity: '', sleep: '', sessionMinutes: '', focus: 'balanced', focusAuto: true, equipment: ['maquina', 'polea', 'manc', 'barra', 'corp'], muscles: [], cardio: 'cinta', variety: 0 });
  let profileError = $state('');
  let message = $state('');
  let activeWorkout = $state(null);
  let updateAvailable = $state(false);
  let updateInProgress = $state(false);
  let offlineReady = $state(false);
  let updateSW = null;

  function initialTheme() {
    const saved = repository.loadTheme();
    if (saved) return saved;
    try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
    catch (error) { return 'light'; }
  }

  const recentSession = $derived.by(() => [...(state?.sessions ?? [])].sort((left, right) => left.date.localeCompare(right.date)).at(-1) ?? null);
  const dashboardAnalysis = $derived(state?.routine ? analyzeRoutine(state.routine, state.profile) : null);
  const dashboardScore = $derived(dashboardAnalysis ? scoreRoutine(dashboardAnalysis, state.profile, state.sessions ?? []) : null);
  const dashboardObservation = $derived(state?.routine ? routineObservations(state.routine, state.profile)[0] : '');
  const nextRoutineDay = $derived.by(() => {
    const days = state?.routine?.days ?? [];
    if (!days.length) return null;
    const lastIndex = days.findIndex((day) => day.name === recentSession?.dayName);
    return days[lastIndex < 0 ? 0 : (lastIndex + 1) % days.length];
  });

  onMount(() => {
    if ('serviceWorker' in navigator) updateSW = registerSW({ immediate: true, onNeedRefresh: () => { updateAvailable = true; }, onOfflineReady: () => { offlineReady = true; } });
    clearLegacyCaches().catch(() => {});
    checkStoragePersistence().catch(() => { storagePersistenceStatus = 'Los datos quedan en este navegador. Descarga un respaldo periódico por seguridad.'; });
    theme = repository.loadTheme() || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    applyThemeToDocument();
    const result = repository.load();
    if (!result.ok) {
      status = 'No se pudo leer el almacenamiento. Los datos existentes se mantienen intactos.';
      dataReady = true;
      return;
    }
    state = result.value;
    onboardingActive = !result.value.setupComplete;
    if (onboardingActive) {
      selectedTab = 'body';
      bodySection = 'datos';
    }
    refreshLocalBackups();
    const savedProfileValues = result.value.setupComplete
      ? result.value.profile
      : Object.fromEntries(Object.entries(result.value.profile).filter(([, value]) => value !== '' && value !== null && value !== undefined));
    profileDraft = { ...profileDraft, ...savedProfileValues };
    const savedDraft = repository.loadOnboardingDraft();
    if (!result.value.setupComplete && savedDraft) {
      const { profile: savedProfile, step, ...savedPreferences } = savedDraft;
      profileDraft = { ...profileDraft, ...savedPreferences, ...(savedProfile ?? {}) };
      if (savedDraft.focus && savedDraft.focusAuto == null) profileDraft.focusAuto = false;
      setupStep = savedDraft.step === 2 ? 2 : 1;
      selectedTab = 'body';
      bodySection = 'datos';
    }
    status = result.found ? 'Datos locales compatibles encontrados.' : 'Aún no hay datos guardados en este dispositivo.';
    const sessionDraft = repository.loadSessionDraft();
    if (sessionDraft?.id && Array.isArray(sessionDraft.items) && sessionDraft.items.every((item) => item && Array.isArray(item.log))) {
      activeWorkout = sessionDraft;
      selectedTab = 'train';
      trainingSection = 'registrar';
    }
    dataReady = true;
  });

  async function clearLegacyCaches() {
    if (!('caches' in window)) return;
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('forja-lab-')).map((name) => caches.delete(name)));
  }

  async function checkStoragePersistence() {
    const storage = navigator.storage;
    if (typeof storage?.persisted !== 'function') {
      storagePersistenceStatus = 'Este navegador no informa si protege el almacenamiento local. Guarda respaldos periódicos.';
      return;
    }
    let persistent = await storage.persisted();
    const installed = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    if (!persistent && installed && typeof storage.persist === 'function') persistent = await storage.persist();
    storagePersistenceStatus = persistent
      ? 'El navegador indicó que conserva este almacenamiento bajo presión de espacio. Mantén un respaldo externo.'
      : installed
        ? 'El navegador no confirmó protección frente a limpieza automática. Descarga un respaldo periódico.'
        : 'Para reforzar la conservación, añade Forja Lab a la pantalla de inicio y guarda respaldos periódicos.';
  }

  async function applyAppUpdate() {
    if (!updateAvailable || activeWorkout || !updateSW || updateInProgress) return;
    updateInProgress = true;
    try {
      await updateSW(true);
    } catch (error) {
      message = 'No se pudo actualizar ahora. Inténtalo de nuevo cuando tengas conexión.';
      updateInProgress = false;
    }
  }

  function exportBackup() {
    const result = repository.exportBackup();
    if (result.ok) { message = 'Respaldo listo para copiar.'; backupText = result.value; return; }
    const raw = repository.exportStoredState();
    message = raw.ok ? 'Se preparó una copia local sin validar para recuperación.' : 'No se pudo preparar el respaldo.';
    if (raw.ok) backupText = raw.value;
  }

  function refreshLocalBackups() {
    localBackups = repository.listBackups();
  }

  function restoreLocalBackup(key) {
    if (!window.confirm('Restaurar esta copia reemplazará los datos actuales de este dispositivo. ¿Continuar?')) return;
    const result = repository.restoreBackup(key);
    if (!result.ok) { message = 'No se pudo restaurar esa copia local.'; return; }
    const restored = repository.load();
    if (!restored.ok) { message = 'La copia se guardó, pero no se pudo volver a leer.'; return; }
    state = restored.value;
    profileDraft = { ...profileDraft, ...state.profile };
    onboardingActive = !state.setupComplete;
    if (onboardingActive) { setupStep = 1; bodySection = 'datos'; }
    selectedTab = 'home';
    message = 'Copia local restaurada.';
    refreshLocalBackups();
  }

  function importBackup() {
    if (!window.confirm('Restaurar este respaldo reemplazará los datos actuales de este dispositivo. ¿Continuar?')) return;
    const result = repository.importBackup(importText);
    if (!result.ok) { message = 'El respaldo no es válido o no se pudo guardar.'; return; }
    const restored = repository.load();
    if (!restored.ok) { message = 'El respaldo se guardó, pero no se pudo volver a leer.'; return; }
    state = restored.value;
    profileDraft = { ...profileDraft, ...state.profile };
    onboardingActive = !state.setupComplete;
    if (onboardingActive) { setupStep = 1; bodySection = 'datos'; selectedTab = 'body'; }
    else selectedTab = 'home';
    message = 'Respaldo restaurado.';
    refreshLocalBackups();
  }

  function saveProfile(event) {
    event.preventDefault();
    const returningToApp = Boolean(state?.setupComplete);
    if (!returningToApp && setupStep === 2 && (profileDraft.focus === 'selected' || Object.values(profileDraft.focusByDay ?? {}).includes('selected')) && !profileDraft.muscles?.length) { profileError = 'Toca una zona del mapa o elige al menos un músculo.'; return; }
    const profile = { ...state.profile, days: Number(profileDraft.days), exp: profileDraft.exp, goal: profileDraft.goal, activity: profileDraft.activity, sleep: profileDraft.sleep, sessionMinutes: profileDraft.sessionMinutes === '' ? '' : Number(profileDraft.sessionMinutes) };
    if (!returningToApp && setupStep === 1) {
      const result = repository.save({ ...state, setupComplete: false, profile });
      if (!result.ok) { profileError = 'No se pudo guardar. Libera espacio o exporta el respaldo actual.'; return; }
      state = repository.load().value;
      refreshLocalBackups();
      setupStep = 2;
      profileError = '';
      saveProfileDraft();
      return;
    }
    const routine = returningToApp ? state.routine : generateRoutine({ days: profileDraft.days, focus: profileDraft.focus, muscles: profileDraft.muscles, equipment: profileDraft.equipment, level: profileDraft.exp, goal: profileDraft.goal, sessionMinutes: profileDraft.sessionMinutes, cardio: profileDraft.cardio, variety: profileDraft.variety, focusByDay: profileDraft.focusByDay, replacementByDay: profileDraft.replacementByDay, orderByDay: profileDraft.orderByDay });
    const next = { ...state, setupComplete: true, profile, routine };
    const result = repository.save(next);
    if (!result.ok) { profileError = 'No se pudo guardar. Libera espacio o exporta el respaldo actual.'; return; }
    state = repository.load().value;
    onboardingActive = false;
    refreshLocalBackups();
    repository.clearOnboardingDraft();
    profileError = '';
    status = 'Perfil guardado en este dispositivo.';
    selectedTab = returningToApp ? lastTab : 'train';
    if (!returningToApp) trainingSection = 'rutina';
  }

  function saveProfileDraft() {
    const result = repository.saveOnboardingDraft({ ...profileDraft, step: setupStep });
    if (!result.ok) { profileError = 'No se pudieron guardar tus preferencias en este dispositivo. Evita recargar hasta completar la rutina.'; return false; }
    if (profileError.startsWith('No se pudieron guardar tus preferencias')) profileError = '';
    return true;
  }

  function updateAvailableDays(event) {
    const days = Number(event.currentTarget.value);
    const focusAuto = profileDraft.focusAuto;
    const focus = focusAuto ? (days === 2 || days === 4 ? 'upperLower' : days >= 5 ? 'pushPull' : 'balanced') : profileDraft.focus;
    profileDraft = { ...profileDraft, days, focus, focusAuto };
    saveProfileDraft();
  }

  function updateExperience(event) {
    profileDraft = { ...profileDraft, exp: event.currentTarget.value, variety: (profileDraft.variety || 0) + 1 };
    saveProfileDraft();
  }

  function updateFocus(value) {
    profileDraft = { ...profileDraft, ...value };
    saveProfileDraft();
  }

  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    applyThemeToDocument();
    repository.saveTheme(theme);
  }

  function applyThemeToDocument() {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#F5F5F7');
  }

  function openBodyData() {
    lastTab = selectedTab;
    selectedTab = 'body';
    bodySection = 'datos';
    onboardingActive = !state?.setupComplete;
  }

  function selectTab(tab) {
    lastTab = tab;
    selectedTab = tab;
    if (tab === 'train' && activeWorkout) trainingSection = 'registrar';
  }

  function selectTrainingSection(section) { trainingSection = section; }
  function selectProgressSection(section) { progressSection = section; }
  function selectBodySection(section) { bodySection = section; }
  function navigateTo(tab, section = '') {
    selectTab(tab);
    if (tab === 'train' && section) trainingSection = section;
    if (tab === 'progress' && section) progressSection = section;
    if (tab === 'body' && section) bodySection = section;
  }

  function saveRoutine(routine) {
    const result = repository.save({ ...state, routine });
    if (!result.ok) { message = 'No se pudo guardar la rutina. Exporta un respaldo y libera espacio.'; return false; }
    state = repository.load().value;
    refreshLocalBackups();
    message = '';
    return true;
  }

  function saveRoutineVersion(routine) {
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const version = { id: globalThis.crypto?.randomUUID?.() ?? `version-${Date.now()}`, date, name: routine.name, routine: cloneData(routine) };
    const result = repository.save({ ...state, versions: [...(state.versions ?? []), version] });
    if (!result.ok) { message = 'No se pudo guardar la versión de la rutina.'; return; }
    state = repository.load().value;
    message = 'Versión de rutina guardada.';
    refreshLocalBackups();
  }

  function applyRoutineRecommendation(recommendation) {
    const routine = applyRecommendation(state.routine, recommendation, state.sessions ?? [], state.profile);
    if (routine === state.routine) { message = 'La sugerencia ya no está disponible dentro de los límites actuales.'; return { ok: false, message }; }
    if (!saveRoutine(routine)) return { ok: false, message };
    message = recommendation.kind === 'add'
      ? `Se agregó ${recommendation.exercise.name} a ${recommendation.dayName}.`
      : recommendation.kind === 'reduce'
        ? `Se quitó una serie de ${recommendation.exercise.name} en ${recommendation.dayName}.`
        : `Se ajustaron las repeticiones de ${recommendation.exercise.name} en ${recommendation.dayName}.`;
    return { ok: true };
  }

  function restoreRoutineVersion(version) {
    if (!window.confirm(`¿Restaurar “${version.name}”? La rutina actual será reemplazada.`)) return;
    const result = repository.save({ ...state, routine: cloneData(version.routine) });
    if (!result.ok) { message = 'No se pudo restaurar esa versión.'; return; }
    state = repository.load().value;
    selectedTab = 'train';
    trainingSection = 'rutina';
    message = `Rutina “${version.name}” restaurada.`;
    refreshLocalBackups();
  }

  function deleteRoutineVersion(id) {
    const result = repository.save({ ...state, versions: (state.versions ?? []).filter((version) => version.id !== id) });
    if (!result.ok) { message = 'No se pudo borrar esa versión.'; return; }
    state = repository.load().value;
    message = 'Versión eliminada.';
    refreshLocalBackups();
  }

  function saveCustomExercise(exercise) {
    const custom = [...(state.custom ?? []).filter((item) => item.id !== exercise.id), exercise];
    const result = repository.save({ ...state, custom });
    if (!result.ok) { message = 'No se pudo guardar el ejercicio personalizado.'; return; }
    state = repository.load().value;
    refreshLocalBackups();
  }

  function startDay(day) {
    if (activeWorkout) { selectedTab = 'train'; trainingSection = 'registrar'; return; }
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    activeWorkout = {
      id: globalThis.crypto?.randomUUID?.() ?? `session-${Date.now()}`,
      date,
      dayName: day.name,
      items: day.ex.map((exercise) => ({ ...cloneData(exercise), log: exercise.cardio
        ? exercise.log.map((interval) => ({ ...interval, minutes: '', distance: '', intensity: interval.intensity || 3, done: false, warm: false }))
        : Array.from({ length: Math.max(1, Number(exercise.sets) || 3) }, () => ({ w: '', r: exercise.reps || 10, done: false, warm: false })) })),
    };
    selectedTab = 'train';
    trainingSection = 'registrar';
  }

  function startFreeSession() {
    if (activeWorkout) { selectedTab = 'train'; trainingSection = 'registrar'; return; }
    const now = new Date();
    activeWorkout = { id: globalThis.crypto?.randomUUID?.() ?? `session-${Date.now()}`, date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`, dayName: 'Sesión libre', items: [] };
    selectedTab = 'train';
    trainingSection = 'registrar';
  }

  function editSession(session) {
    if (activeWorkout) {
      if (activeWorkout.id !== session.id) message = 'Termina o descarta el borrador actual antes de editar otra sesión.';
      selectedTab = 'train';
      trainingSection = 'registrar';
      return;
    }
    activeWorkout = cloneData(session);
    selectedTab = 'train';
    trainingSection = 'registrar';
  }

  function saveSession(session) {
    const exists = state.sessions.some((item) => item.id === session.id);
    const sessions = exists
      ? state.sessions.map((item) => item.id === session.id ? { ...session, ex: false } : item)
      : [...state.sessions, { ...session, ex: false }];
    const result = repository.save({ ...state, sessions });
    if (!result.ok) { message = 'No se pudo guardar la sesión. Exporta un respaldo y libera espacio.'; return; }
    state = repository.load().value;
    refreshLocalBackups();
    repository.clearSessionDraft();
    activeWorkout = null;
    selectedTab = 'progress';
    progressSection = 'registros';
    message = exists ? 'Sesión actualizada.' : 'Sesión guardada en este dispositivo.';
  }

  function saveSessionDraft(draft) {
    activeWorkout = draft;
    const result = repository.saveSessionDraft(draft);
    if (!result.ok) message = 'No se pudo guardar el borrador localmente. Mantén esta pestaña abierta hasta guardar la sesión.';
  }

  function deleteSession(id) {
    if (activeWorkout?.id === id) { message = 'Termina o descarta la edición actual antes de eliminar esta sesión.'; selectedTab = 'train'; trainingSection = 'registrar'; return; }
    const result = repository.save({ ...state, sessions: state.sessions.filter((session) => session.id !== id) });
    if (!result.ok) { message = 'No se pudo actualizar el historial.'; return; }
    state = repository.load().value;
    refreshLocalBackups();
    message = 'Sesión eliminada.';
  }

  function discardSessionDraft() {
    repository.clearSessionDraft();
    activeWorkout = null;
    message = 'Borrador descartado.';
  }

  function leaveSessionDraft(draft) {
    saveSessionDraft(draft);
    selectedTab = 'home';
  }

  const trainingSections = [{ id: 'rutina', label: 'Rutina' }, { id: 'registrar', label: 'Registrar' }];
  const progressSections = [{ id: 'resumen', label: 'Resumen' }, { id: 'actividad', label: 'Actividad' }, { id: 'registros', label: 'Registros' }, { id: 'ejercicios', label: 'Ejercicios' }, { id: 'musculos', label: 'Músculos' }, { id: 'planificacion', label: 'Planificación' }, { id: 'versiones', label: 'Versiones' }];
  const bodySections = [{ id: 'cuerpo', label: 'Cuerpo' }, { id: 'datos', label: 'Datos' }, { id: 'consejos', label: 'Consejos' }, { id: 'metodo', label: 'Método' }];
</script>

<svelte:head><title>Forja Lab</title></svelte:head>

<div class="page">
  <header class="topbar">
    <a class="brand" href="/" onclick={(event) => { event.preventDefault(); if (!onboardingActive) navigateTo('home'); }}>Forja <strong>Lab</strong></a>
    <span class="sync-status" role="status" aria-live="polite">{state?.setupComplete ? 'Guardado en este dispositivo' : onboardingActive ? 'Configuración inicial' : 'Configura tu perfil para empezar'}</span>
    <div class="top-actions">
      <button class="profile-button" type="button" aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} onclick={toggleTheme}>{theme === 'dark' ? '☼' : '◐'}</button>
    </div>
  </header>
  {#if offlineReady}<p class="offline-ready" role="status">Forja Lab está preparada para abrirse sin conexión.</p>{/if}
  {#if updateAvailable}<div class="update-banner" role="status"><span>{activeWorkout ? 'Hay una actualización. Guarda o descarta la sesión antes de aplicarla.' : updateInProgress ? 'Instalando la actualización…' : 'Hay una actualización disponible.'}</span><button type="button" onclick={applyAppUpdate} disabled={Boolean(activeWorkout) || updateInProgress} aria-busy={updateInProgress}>{#if updateInProgress}<span class="inline-spinner" aria-hidden="true"></span>Actualizando{:else}Actualizar{/if}</button></div>{/if}
  <main class="content">
    {#if !dataReady}
      <SurfaceCard title="Abriendo Forja Lab"><p role="status">Comprobando los datos guardados en este dispositivo…</p></SurfaceCard>
    {:else if !state}
      <SurfaceCard title="No se pudieron abrir tus datos"><p role="alert">{status} No se ha iniciado una configuración nueva ni se han borrado datos.</p><div class="routine-actions"><button type="button" class="secondary" onclick={exportBackup}>Preparar copia de recuperación</button><button type="button" onclick={() => window.location.reload()}>Intentar de nuevo</button></div>{#if message}<p class="feedback" role="status">{message}</p>{/if}{#if backupText}<label for="recovery-backup">Contenido de recuperación</label><textarea id="recovery-backup" readonly bind:value={backupText}></textarea>{/if}</SurfaceCard>
    {:else if selectedTab === 'home'}
      <p class="eyebrow">INICIO</p>
      <h1>Tu entrenamiento hoy</h1>
      {#if !state?.setupComplete}
        <SurfaceCard title="Tu punto de partida" subtitle="Configura tus datos y días de entrenamiento para crear una rutina."><button type="button" onclick={openBodyData}>Configurar perfil</button></SurfaceCard>
      {:else}
        {#if activeWorkout}<SurfaceCard title="Sesión en curso" subtitle={activeWorkout.dayName}><p>Tu borrador está guardado en este dispositivo y listo para continuar.</p><button type="button" onclick={() => { selectedTab = 'train'; trainingSection = 'registrar'; }}>Continuar sesión</button></SurfaceCard>{/if}
        <SurfaceCard title="Próximo entrenamiento" subtitle={state.routine.name}>
          {#if nextRoutineDay}
            <h2>{nextRoutineDay.name}</h2><p>{nextRoutineDay.ex.length} ejercicios</p>
            <button type="button" onclick={() => startDay(nextRoutineDay)}>Registrar este día</button>
          {:else}<p class="muted">Crea un día en Entrenar para empezar.</p><button type="button" onclick={() => { selectedTab = 'train'; trainingSection = 'rutina'; }}>Crear rutina</button>{/if}
        </SurfaceCard>
        {#if dashboardScore && dashboardAnalysis?.exercises.length}<SurfaceCard title="Equilibrio de tu rutina"><div class="dashboard-score"><strong>{dashboardScore.total}<small>/100</small></strong><span>Puntuación orientativa</span></div><p>{dashboardObservation}</p><button type="button" class="secondary" onclick={() => navigateTo('body', 'consejos')}>Ver análisis y mejoras</button></SurfaceCard>{/if}
        <SurfaceCard title="Esta semana"><p>{state.sessions.filter((session) => session.date >= (() => { const now = new Date(); const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)); return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`; })()).length} sesiones registradas desde el lunes.</p><button type="button" class="secondary" onclick={() => { selectedTab = 'progress'; progressSection = 'resumen'; }}>Ver progreso</button></SurfaceCard>
        {#if recentSession}<SurfaceCard title="Última sesión"><p>{recentSession.dayName || 'Sesión libre'} · {recentSession.date}</p></SurfaceCard>{/if}
      {/if}
    {:else if selectedTab === 'train'}
      <p class="eyebrow">ENTRENAR</p><h1>{trainingSection === 'rutina' ? 'Rutinas' : 'Registrar'}</h1>
      <SectionTabs selected={trainingSection} options={trainingSections} label="Secciones de Entrenar" onselect={selectTrainingSection} />
      {#if trainingSection === 'rutina'}
        <SurfaceCard title={state?.routine?.name ?? 'Rutina'} subtitle="Edita los días y ejercicios.">
          <RoutineEditor routine={state?.routine ?? { name: 'Mi rutina', days: [] }} profile={state?.profile ?? {}} sessions={state?.sessions ?? []} custom={state?.custom ?? []} onSaveCustom={saveCustomExercise} onSave={saveRoutine} onSaveVersion={saveRoutineVersion} onStart={startDay} />
          {#if message}<p class="feedback" role="status">{message}</p>{/if}
        </SurfaceCard>
      {:else if activeWorkout}
        <SurfaceCard title={activeWorkout.dayName} subtitle="Registra las series y los intervalos que completaste.">
          {#key activeWorkout.id}<SessionRecorder session={activeWorkout} custom={state?.custom ?? []} onSave={saveSession} onDraftChange={saveSessionDraft} onCancel={leaveSessionDraft} onDiscard={discardSessionDraft} />{/key}
          {#if message}<p class="feedback" role="status">{message}</p>{/if}
        </SurfaceCard>
      {:else}
        <SurfaceCard title="Registrar sesión" subtitle="Elige un día de tu rutina o registra una sesión libre.">
          <button type="button" class="day-row" onclick={startFreeSession}><span>Sesión libre</span><span aria-hidden="true">›</span></button>
          {#each state?.routine?.days ?? [] as day}<button class="day-row" type="button" onclick={() => startDay(day)}><span>{day.name}</span><span>{day.ex.length} ejercicios <span aria-hidden="true">›</span></span></button>{/each}
          {#if !state?.routine?.days?.length}<p class="muted">También puedes empezar en blanco y agregar lo que hiciste.</p>{/if}
        </SurfaceCard>
      {/if}
    {:else if selectedTab === 'progress'}
      <p class="eyebrow">PROGRESO</p><h1>{progressSection === 'actividad' ? 'Actividad' : progressSection === 'registros' ? 'Registros' : progressSection === 'ejercicios' ? 'Ejercicios' : 'Resumen'}</h1>
      <SectionTabs selected={progressSection} options={progressSections} label="Secciones de Progreso" onselect={selectProgressSection} />
      <ProgressOverview {state} section={progressSection} onEditSession={editSession} onDeleteSession={deleteSession} onRestoreRoutine={restoreRoutineVersion} onDeleteRoutineVersion={deleteRoutineVersion} onNavigate={navigateTo} />
      {#if message}<p class="feedback" role="status">{message}</p>{/if}
    {:else}
      <p class="eyebrow">{onboardingActive ? `PASO ${setupStep} DE 2 · TU ESPACIO PERSONAL` : 'CUERPO'}</p><h1>{onboardingActive ? setupStep === 1 ? 'Tu punto de partida' : 'Elige tu rutina' : bodySection === 'datos' ? 'Datos' : bodySection === 'consejos' ? 'Consejos' : bodySection === 'metodo' ? 'Método' : 'Cuerpo'}</h1>
      {#if onboardingActive}<p class="lead">{setupStep === 1 ? 'Completa lo esencial para adaptar Forja Lab. Tus datos se guardan solo en este dispositivo.' : 'Revisa y personaliza una propuesta. Podrás cambiarla o registrar sesiones libres cuando quieras.'}</p><div class="onboarding-progress" role="img" aria-label={`Paso ${setupStep} de 2`}><span style={`width:${setupStep === 1 ? '50%' : '100%'}`}></span></div>{:else}<SectionTabs selected={bodySection} options={bodySections} label="Secciones de Cuerpo" onselect={selectBodySection} />{/if}
      {#if bodySection === 'cuerpo'}
        <BodyOverview {state} />
      {:else if bodySection === 'consejos'}
        <AdviceOverview {state} onNavigate={navigateTo} onApplyRecommendation={applyRoutineRecommendation} />
      {:else if bodySection === 'metodo'}
        <MethodOverview />
      {:else}
        {#if !onboardingActive}<p class="lead">Actualiza tus datos de perfil. Se guardan solo en este dispositivo.</p>{/if}
        <SurfaceCard title={onboardingActive ? setupStep === 1 ? 'Tu entrenamiento' : '' : 'Preferencias de entrenamiento'}>
          <form class="profile-form" onsubmit={saveProfile} oninput={saveProfileDraft} onchange={saveProfileDraft}>
            {#if !state?.setupComplete && setupStep === 2}
              <RoutinePreferences value={profileDraft} onChange={updateFocus} />
            {:else}
              <label>Días por semana<select value={profileDraft.days} onchange={updateAvailableDays}>{#each [1, 2, 3, 4, 5, 6, 7] as days}<option value={days}>{days} {days === 1 ? 'día' : 'días'}</option>{/each}</select></label>
              <label>Experiencia<select value={profileDraft.exp} onchange={updateExperience}><option value="principiante">Principiante</option><option value="intermedio">Intermedio</option><option value="avanzado">Avanzado</option></select></label>
              <label>Objetivo<select bind:value={profileDraft.goal}><option value="hipertrofia">Ganar músculo</option><option value="fuerza">Mejorar fuerza</option><option value="perdida">Reducir peso</option><option value="recomposicion">Mejorar composición corporal</option></select></label>
              <label>Actividad fuera del gimnasio<select bind:value={profileDraft.activity}><option value="">Sin indicar</option><option value="sedentario">Sedentaria</option><option value="ligero">Ligera</option><option value="moderado">Moderada</option><option value="alto">Alta</option></select></label>
              <label>Calidad del descanso<select bind:value={profileDraft.sleep}><option value="">Sin indicar</option><option value="mala">Mala</option><option value="regular">Regular</option><option value="buena">Buena</option></select></label>
              <label>Tiempo disponible por sesión · opcional<select bind:value={profileDraft.sessionMinutes}><option value="">Sin preferencia</option>{#each [30, 45, 60, 75, 90, 120] as minutes}<option value={minutes}>{formatAvailableMinutes(minutes)}</option>{/each}</select><small class="field-hint">Ajusta la propuesta inicial y ayuda a que las recomendaciones respeten el tiempo que tienes.</small></label>
            {/if}
            {#if profileError}<p class="form-error" role="alert">{profileError}</p>{/if}
          {#if !state?.setupComplete && setupStep === 2}<div class="routine-actions onboarding-actions"><button type="button" class="secondary" onclick={() => { setupStep = 1; profileError = ''; }}>Volver a mis datos</button><button type="submit">Crear mi rutina</button></div>{:else}<button type="submit">{onboardingActive ? 'Continuar: elegir rutina' : 'Guardar cambios'}</button>{/if}
          </form>
        </SurfaceCard>
        {#if !onboardingActive}<SurfaceCard title="Copias automáticas">
          <p class="data-status" role="status">{storagePersistenceStatus}</p>
          <button type="button" onclick={exportBackup}>Preparar respaldo</button>
          {#if backupText}<label for="backup-output">Respaldo JSON</label><textarea id="backup-output" readonly bind:value={backupText}></textarea>{/if}
          <details><summary>Copias automáticas</summary>
            {#if localBackups.length}{#each localBackups as backup}<div class="backup-row"><span>{new Date(`${backup.date}T12:00:00`).toLocaleDateString('es-UY', { day: 'numeric', month: 'long', year: 'numeric' })}</span><button type="button" class="secondary" onclick={() => restoreLocalBackup(backup.key)}>Restaurar</button></div>{/each}
            {:else}<p class="muted">Se guarda una copia al modificar datos en un día distinto.</p>{/if}
          </details>
          <details><summary>Restaurar desde un respaldo</summary><label for="backup-input">Contenido del respaldo</label><textarea id="backup-input" bind:value={importText}></textarea><button type="button" class="secondary" onclick={importBackup}>Validar y restaurar</button></details>
          {#if message}<p class="feedback" role="status">{message}</p>{/if}
        </SurfaceCard>{/if}
      {/if}
    {/if}
  </main>
  {#if !onboardingActive}<TabBar selected={selectedTab} onselect={selectTab} />{/if}
</div>
