<script>
  import { tick } from 'svelte';
  import { CARDIO_OPTIONS, EQUIPMENT_NAMES, EXERCISES, loadFlowExercises, MUSCLE_NAMES, PATTERN_NAMES } from '../domain/exercises.js';
  import ExerciseDetailSheet from './ExerciseDetailSheet.svelte';
  import MotionThumbnail from './MotionThumbnail.svelte';
  import SelectSheet from './SelectSheet.svelte';
  import { createSheetGesture } from './sheetGesture.js';
  import { estimateWorkoutDuration } from '../domain/calculations.js';

  let { routine, profile = {}, sessions, custom = [], onSaveCustom, onSave, onSaveVersion, onStart, mode = 'app' } = $props();
  let activeDayId = $state('');
  let query = $state('');
  let selectedMuscle = $state('');
  let visibleExerciseLimit = $state(60);
  let flowExercises = $state([]);
  let loadingFlowExercises = $state(false);
  let flowLoadError = $state('');
  let showPicker = $state(false);
  let pending = $state(null);
  let replaceUid = $state('');
  let showCustomForm = $state(false);
  let customDraft = $state({ name: '', eq: 'maquina', type: 'comp', pat: 'eh', prim: 'pec', sec: '' });
  let duplicateMessage = $state('');
  let addedExerciseIds = $state([]);
  let routineError = $state('');
  let activeDetail = $state(null);
  let activeEditorUid = $state('');
  let dayNameDraft = $state('');
  let confirmRemoveDayId = $state('');
  let draggedDayId = $state('');
  let dropDayId = $state('');
  let dayOrderPreview = $state(null);
  let dragPoint = $state({ x: 0, y: 0 });
  let dayPressTimer;
  let dayPressActive = $state(false);
  let daySwipeActive = false;
  let dayStartX = 0;
  let dayLastX = 0;
  let suppressDayClick = $state(false);
  let pickerDialog = $state(null);
  let pickerSearch = $state(null);
  let focusBeforePicker = null;
  let focusBeforeEditor = null;
  let detailReturnTarget = null;
  let editorDialog = $state(null);
  const pickerGesture = createSheetGesture(closePicker);
  const editorGesture = createSheetGesture(closeEditor);

  $effect(() => {
    if (!routine.days.some((day) => day.id === activeDayId)) activeDayId = routine.days[0]?.id ?? '';
    const currentName = routine.days.find((day) => day.id === activeDayId)?.name ?? '';
    if (currentName !== dayNameDraft) dayNameDraft = currentName;
  });

  const activeDay = $derived(routine.days.find((day) => day.id === activeDayId) ?? null);
  const activeEditor = $derived(activeDay?.ex.find((exercise) => exercise.uid === activeEditorUid) ?? null);
  const activeEditorIndex = $derived(activeDay?.ex.findIndex((exercise) => exercise.uid === activeEditorUid) ?? -1);
  const availableExercises = $derived([...EXERCISES, ...flowExercises, ...custom.map((exercise) => ({ ...exercise, equipment: exercise.eq, pattern: exercise.pat, primary: exercise.prim, secondary: exercise.sec }))]);
  const muscleFilterOptions = $derived([
    { value: '', label: 'Todos los músculos', description: `${availableExercises.length} ejercicios` },
    ...Object.entries(MUSCLE_NAMES).map(([value, label]) => ({
      value,
      label,
      description: `${availableExercises.filter((exercise) => [...(exercise.primary ?? []), ...(exercise.secondary ?? [])].includes(value)).length} ejercicios`,
    })),
  ]);
  const filteredExercises = $derived(availableExercises.filter((exercise) => {
    const muscles = [...(exercise.primary ?? []), ...(exercise.secondary ?? [])];
    const muscleText = muscles.map((muscle) => MUSCLE_NAMES[muscle] ?? muscle).join(' ');
    const equipmentText = EQUIPMENT_NAMES[exercise.equipment] ?? exercise.equipment;
    const matchesQuery = `${exercise.name} ${exercise.pattern} ${muscleText} ${equipmentText}`.toLocaleLowerCase('es').includes(query.toLocaleLowerCase('es'));
    return matchesQuery && (!selectedMuscle || muscles.includes(selectedMuscle));
  }));
  const visibleExercises = $derived(filteredExercises.slice(0, visibleExerciseLimit));

  $effect(() => {
    query;
    selectedMuscle;
    visibleExerciseLimit = 60;
  });

  function uid() { return globalThis.crypto?.randomUUID?.() ?? `fl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

  function save(next) {
    onSave(next);
  }

  async function openEditor(exercise, trigger = document.activeElement) {
    focusBeforeEditor = trigger;
    activeEditorUid = exercise.uid;
    await tick();
    editorDialog?.querySelector('button, input, select')?.focus();
  }

  function closeEditor() {
    activeEditorUid = '';
    focusBeforeEditor?.focus?.();
  }

  function handleEditorKeydown(event) {
    if (!activeEditor) return;
    if (event.key === 'Escape') { event.preventDefault(); closeEditor(); return; }
    if (event.key !== 'Tab' || !editorDialog) return;
    const focusable = [...editorDialog.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled)')];
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }

  function handleWindowKeydown(event) {
    if (activeDetail) return;
    handlePickerKeydown(event);
    handleEditorKeydown(event);
  }

  async function openPicker(replacingUid = '') {
    focusBeforePicker = document.activeElement;
    replaceUid = replacingUid;
    const targetExercise = routine.days.find((day) => day.id === activeDayId)?.ex.find((exercise) => exercise.uid === replacingUid);
    query = '';
    selectedMuscle = targetExercise?.prim?.[0] ?? '';
    showPicker = true;
    await tick();
    pickerSearch?.focus();
    if (!flowExercises.length) await loadAdditionalExercises();
  }

  async function loadAdditionalExercises() {
    if (loadingFlowExercises) return;
    loadingFlowExercises = true;
    flowLoadError = '';
    try {
      flowExercises = await loadFlowExercises();
    } catch (error) {
      flowLoadError = error.message;
    } finally {
      loadingFlowExercises = false;
    }
  }

  function closePicker() {
    showPicker = false;
    pending = null;
    duplicateMessage = '';
    replaceUid = '';
    addedExerciseIds = [];
    showCustomForm = false;
    focusBeforePicker?.focus?.();
  }

  async function closeDetail() {
    activeDetail = null;
    await tick();
    detailReturnTarget?.focus?.();
    detailReturnTarget = null;
  }

  function handlePickerKeydown(event) {
    if (!showPicker) return;
    if (event.key === 'Escape') { event.preventDefault(); closePicker(); return; }
    if (event.key !== 'Tab' || !pickerDialog) return;
    const focusable = [...pickerDialog.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), summary, a[href]')];
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }

  function createDay() {
    if (routine.days.length >= 7) return;
    const day = { id: uid(), name: `Día ${routine.days.length + 1}`, ex: [] };
    save({ ...routine, days: [...routine.days, day] });
    activeDayId = day.id;
  }

  function addExercise(source, confirmed = false) {
    if (!activeDay) return;
    if (activeDay.ex.length >= 30) { routineError = 'Este día ya tiene el máximo de 30 ejercicios.'; return; }
    const previous = activeDay.ex.find((exercise) => exercise.uid === replaceUid);
    const exists = activeDay.ex.some((exercise) => exercise.uid !== replaceUid && exercise.exId === source.id);
    if (exists && source.equipment !== 'cardio' && !confirmed) {
      pending = source;
      duplicateMessage = `${source.name} ya está en este día. Repetirlo puede sumar volumen, pero suele aportar poco si desplaza trabajo para otros grupos musculares.`;
      return;
    }
    const cardio = source.equipment === 'cardio';
    const item = cardio
      ? { uid: uid(), exId: source.id, name: source.name, eq: 'cardio', type: 'aisl', pat: 'cardio', prim: [], sec: [], cardio: true, activity: source.activity, sets: 1, reps: 0, weight: '', rest: 0, log: [{ minutes: 5, distance: '', intensity: 3, segment: 'Intervalo 1' }] }
      : { uid: uid(), exId: source.id, name: source.name, eq: source.equipment, type: source.type, pat: source.pattern, prim: source.primary, sec: source.secondary, instructions: source.instructions, instructionLanguage: source.instructionLanguage, source: source.source, flowMotion: source.flowMotion, sets: 3, reps: 10, weight: '', rest: 60, log: [] };
    const replacement = previous
      ? { ...item, uid: previous.uid, ...(previous.cardio === cardio ? { sets: previous.sets, reps: previous.reps, weight: previous.weight, rest: previous.rest, log: previous.log } : {}) }
      : item;
    const exercises = previous ? activeDay.ex.map((exercise) => exercise.uid === previous.uid ? replacement : exercise) : [...activeDay.ex, replacement];
    const days = routine.days.map((day) => day.id === activeDay.id ? { ...day, ex: exercises } : day);
    save({ ...routine, days });
    pending = null;
    duplicateMessage = '';
    addedExerciseIds = [...addedExerciseIds, source.id];
    query = '';
    if (replaceUid) closePicker();
  }

  function createCustomExercise(event) {
    event.preventDefault();
    const name = customDraft.name.trim();
    if (!name || !customDraft.prim) return;
    const exercise = {
      id: uid(), name, eq: customDraft.eq, type: customDraft.type, pat: customDraft.pat,
      prim: [customDraft.prim], sec: customDraft.sec && customDraft.sec !== customDraft.prim ? [customDraft.sec] : [],
    };
    onSaveCustom(exercise);
    addExercise({ id: exercise.id, name, equipment: exercise.eq, type: exercise.type, pattern: exercise.pat, primary: exercise.prim, secondary: exercise.sec });
    customDraft = { ...customDraft, name: '' };
  }

  function addCardio(option) {
    if (activeDay?.ex.find((exercise) => exercise.exId === `cardio-${option.id}`)?.log?.length >= 20) { routineError = 'Cada ejercicio de cardio admite hasta 20 intervalos.'; return; }
    addExercise({ id: `cardio-${option.id}`, name: option.name, equipment: 'cardio', activity: option.id });
  }

  function exerciseAlreadyAdded(exerciseId) {
    return Boolean(activeDay?.ex.some((exercise) => exercise.exId === exerciseId) || addedExerciseIds.includes(exerciseId));
  }

  function addOrConfirmExercise(source) {
    if (exerciseAlreadyAdded(source.id)) {
      if (source.equipment === 'cardio') { addCardio({ id: source.activity, name: source.name }); return; }
      pending = source;
      duplicateMessage = `${source.name} ya está en este día. Puedes añadirlo de nuevo, aunque suele ser más útil variar el estímulo.`;
      return;
    }
    addExercise(source);
  }

  function changeExercise(uid, patch) {
    const days = routine.days.map((day) => day.id === activeDayId
      ? { ...day, ex: day.ex.map((exercise) => exercise.uid === uid ? { ...exercise, ...patch } : exercise) }
      : day);
    save({ ...routine, days });
    routineError = '';
  }

  function updateNumber(uid, field, event, min, max, label, integer = false) {
    const input = event.currentTarget;
    const value = input.valueAsNumber;
    if (input.value === '' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
      routineError = `${label}: ingresa ${integer ? 'un número entero' : 'un valor'} entre ${min} y ${max}.`;
      return;
    }
    changeExercise(uid, { [field]: value });
  }

  function updateWeight(uid, event) {
    const input = event.currentTarget;
    const value = input.valueAsNumber;
    if (input.value === '') { changeExercise(uid, { weight: '' }); return; }
    if (!Number.isFinite(value) || value < 0 || value > 1000) {
      routineError = 'Kg: ingresa un valor entre 0 y 1000 o déjalo vacío.';
      return;
    }
    changeExercise(uid, { weight: value });
  }

  function removeFromEditor(uid) {
    closeEditor();
    removeExercise(uid);
  }

  function showExerciseDetails(exercise) {
    closeEditor();
    detailReturnTarget = document.activeElement;
    activeDetail = exercise;
  }

  function previewExercise(source, event) {
    detailReturnTarget = event?.currentTarget ?? document.activeElement;
    activeDetail = source.equipment === 'cardio'
      ? { exId: `cardio-${source.id}`, name: source.name, eq: 'cardio', type: 'aisl', pat: 'cardio', prim: [], sec: [], cardio: true, activity: source.id }
      : { exId: source.id, name: source.name, eq: source.equipment, type: source.type, pat: source.pattern, prim: source.primary, sec: source.secondary, instructions: source.instructions, instructionLanguage: source.instructionLanguage, source: source.source, flowMotion: source.flowMotion };
  }

  function updateRestUnit(uid, unit) {
    changeExercise(uid, { restUnit: unit });
  }

  function updateRest(uid, exercise, event) {
    const input = event.currentTarget;
    const unit = exercise.restUnit ?? 's';
    const value = input.valueAsNumber;
    const max = unit === 'min' ? 10 : 600;
    if (input.value === '' || !Number.isFinite(value) || value < 0 || value > max || (unit === 's' && !Number.isInteger(value))) {
      routineError = `Descanso: ingresa ${unit === 'min' ? 'un valor' : 'un número entero'} entre 0 y ${max} ${unit === 'min' ? 'minutos' : 'segundos'}.`;
      return;
    }
    changeExercise(uid, { rest: unit === 'min' ? Math.round(value * 60) : value });
  }

  function updateInterval(uid, exercise, index, field, event, min, max, label, optional = false) {
    const input = event.currentTarget;
    const value = input.valueAsNumber;
    if (optional && input.value === '') {
      changeExercise(uid, { log: exercise.log.map((part, partIndex) => partIndex === index ? { ...part, [field]: '' } : part) });
      return;
    }
    if (input.value === '' || !Number.isFinite(value) || value < min || value > max) {
      routineError = `${label}: ingresa un valor entre ${min} y ${max}${optional ? ' o déjalo vacío' : ''}.`;
      return;
    }
    changeExercise(uid, { log: exercise.log.map((part, partIndex) => partIndex === index ? { ...part, [field]: value } : part) });
  }

  function removeInterval(uid, exercise, index) {
    if (exercise.log.length <= 1) return;
    changeExercise(uid, { log: exercise.log.filter((_, partIndex) => partIndex !== index) });
  }

  function removeExercise(uid) {
    if (!activeDay) return;
    save({ ...routine, days: routine.days.map((day) => day.id === activeDay.id ? { ...day, ex: day.ex.filter((exercise) => exercise.uid !== uid) } : day) });
  }

  function moveExercise(index, direction) {
    if (!activeDay) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= activeDay.ex.length) return;
    const exercises = [...activeDay.ex];
    [exercises[index], exercises[nextIndex]] = [exercises[nextIndex], exercises[index]];
    save({ ...routine, days: routine.days.map((day) => day.id === activeDay.id ? { ...day, ex: exercises } : day) });
  }

  function renameDay(dayId, name) {
    dayNameDraft = name;
    save({ ...routine, days: routine.days.map((day) => day.id === dayId ? { ...day, name } : day) });
  }

  function removeDay(dayId) {
    const days = routine.days.filter((day) => day.id !== dayId);
    save({ ...routine, days });
    confirmRemoveDayId = '';
    activeDayId = days[0]?.id ?? '';
  }

  function moveDay(dayId, direction) {
    const index = routine.days.findIndex((day) => day.id === dayId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= routine.days.length) return;
    const days = [...routine.days];
    [days[index], days[target]] = [days[target], days[index]];
    save({ ...routine, days });
  }

  function reorderDays(days, dayId, targetId) {
    const from = days.findIndex((day) => day.id === dayId);
    const to = days.findIndex((day) => day.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const reordered = [...days];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    return reordered;
  }

  function moveDayTo(dayId, targetId) {
    const days = reorderDays(routine.days, dayId, targetId);
    if (days) save({ ...routine, days });
  }

  function beginDayPress(event, dayId) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.currentTarget;
    clearTimeout(dayPressTimer);
    dayPressActive = false;
    daySwipeActive = false;
    dayStartX = event.clientX;
    dayLastX = event.clientX;
    try { target.setPointerCapture(event.pointerId); } catch (error) { /* Pointer capture is optional in older browsers. */ }
    dropDayId = dayId;
    dragPoint = { x: event.clientX, y: event.clientY };
    dayPressTimer = setTimeout(() => {
      dayPressActive = true;
      draggedDayId = dayId;
      dayOrderPreview = [...routine.days];
    }, 420);
  }

  function moveDayPress(event) {
    if (!dayPressActive && !daySwipeActive && Math.abs(event.clientX - dayStartX) > 10) {
      clearTimeout(dayPressTimer);
      daySwipeActive = true;
    }
    if (daySwipeActive && !dayPressActive) {
      const tabList = event.currentTarget.closest('[role="tablist"]');
      tabList.scrollLeft += dayLastX - event.clientX;
      dayLastX = event.clientX;
      event.preventDefault();
      return;
    }
    if (!dayPressActive || !draggedDayId) return;
    event.preventDefault();
    dragPoint = { x: event.clientX, y: event.clientY };
    const targetId = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-day-id]')?.dataset.dayId;
    if (targetId && targetId !== draggedDayId && targetId !== dropDayId) {
      dayOrderPreview = reorderDays(dayOrderPreview ?? routine.days, draggedDayId, targetId) ?? dayOrderPreview;
      dropDayId = targetId;
    }
  }

  function endDayPress(event) {
    clearTimeout(dayPressTimer);
    if (daySwipeActive && event.type === 'pointerup') {
      const targetId = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-day-id]')?.dataset.dayId;
      if (targetId) activeDayId = targetId;
      suppressDayClick = true;
    }
    if (dayPressActive && draggedDayId) {
      if (event.type === 'pointerup' && dayOrderPreview?.some((day, index) => day.id !== routine.days[index]?.id)) {
        save({ ...routine, days: dayOrderPreview });
      }
      suppressDayClick = true;
    }
    dayOrderPreview = null;
    draggedDayId = '';
    dropDayId = '';
    dayPressActive = false;
    daySwipeActive = false;
    if (suppressDayClick) requestAnimationFrame(() => { suppressDayClick = false; });
  }

  function handleDayKeydown(event, dayId) {
    if (!event.altKey && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      const tabs = [...event.currentTarget.closest('[role="tablist"]').querySelectorAll('[role="tab"]')];
      const index = tabs.indexOf(event.currentTarget);
      const targetIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      const next = tabs[targetIndex];
      if (next) {
        event.preventDefault();
        activeDayId = next.dataset.dayId;
        routineError = '';
        next.focus();
      }
      return;
    }
    if (!event.altKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    moveDay(dayId, event.key === 'ArrowLeft' ? -1 : 1);
  }

  const duration = $derived(estimateWorkoutDuration(activeDay?.ex ?? [], profile));
  const visibleDays = $derived(dayOrderPreview ?? routine.days);
  const draggedDay = $derived(visibleDays.find((day) => day.id === draggedDayId) ?? null);
</script>

{#if routine.days.length === 0}
  <div class="empty-routine">
    <p>Añade tus días de entrenamiento. Puedes empezar en blanco y ajustarlo más adelante.</p>
    <button type="button" onclick={createDay}>Crear primer día</button>
  </div>
{:else}
  <div class="routine-heading">
    <h3>Días</h3>
    <button type="button" class="text-button" onclick={createDay} disabled={routine.days.length >= 7}>+ Día</button>
  </div>
  {#if mode === 'app'}<button type="button" class="secondary routine-save-version" onclick={() => onSaveVersion(routine)}>Guardar versión de la rutina</button>{/if}
  <p class="day-order-hint" id="day-order-hint">Mantén pulsado un día y deslízalo para cambiar el orden.</p>
  <div class="day-tabs" class:is-reordering={dayPressActive} role="tablist" aria-label="Días de rutina" aria-describedby="day-order-hint">
    {#each visibleDays as day (day.id)}
      <div class="day-tab-wrapper" data-day-id={day.id} class:drop-target={dayPressActive && dropDayId === day.id} class:source-day={dayPressActive && draggedDayId === day.id}>
        <button type="button" role="tab" data-day-id={day.id} id={`routine-day-${day.id}`} aria-controls="routine-day-panel" aria-describedby="day-order-hint" aria-selected={day.id === activeDayId} tabindex={day.id === activeDayId ? 0 : -1} class:active-day={day.id === activeDayId} class:day-moving={draggedDayId === day.id && dayPressActive} onkeydown={(event) => handleDayKeydown(event, day.id)} onpointerdown={(event) => beginDayPress(event, day.id)} onpointermove={moveDayPress} onpointerup={endDayPress} onpointercancel={endDayPress} oncontextmenu={(event) => event.preventDefault()} onclick={() => { if (!suppressDayClick) { activeDayId = day.id; routineError = ''; } }}>
          {day.name}<span class="day-grip" aria-hidden="true">⋮⋮</span>
        </button>
      </div>
    {/each}
  </div>
  <span class="visually-hidden" aria-live="polite">{#if dayPressActive && draggedDay}{draggedDay.name} levantado. Suéltalo sobre el día que ocupará su lugar.{/if}</span>
  {#if dayPressActive && draggedDay}
    <div class="day-drag-overlay" style={`left:${dragPoint.x}px;top:${Math.max(32, dragPoint.y - 58)}px`} aria-hidden="true"><span class="day-drag-grip">⋮⋮</span>{draggedDay.name}</div>
  {/if}
  {#if activeDay}
    <div id="routine-day-panel" role="tabpanel" aria-labelledby={`routine-day-${activeDay.id}`} tabindex="0">
    <div class="routine-day-heading" class:confirming-day-delete={confirmRemoveDayId === activeDay.id}>
      <label class="day-name">Nombre del día<input bind:value={dayNameDraft} maxlength="40" oninput={(event) => renameDay(activeDay.id, event.currentTarget.value)} /></label>
      {#if confirmRemoveDayId === activeDay.id}
        <div class="day-delete-confirm" role="group" aria-label={`Confirmar eliminación de ${activeDay.name}`}><span>¿Eliminar día?</span><button type="button" class="quiet-button" onclick={() => confirmRemoveDayId = ''}>Cancelar</button><button type="button" class="remove-link" onclick={() => removeDay(activeDay.id)}>Eliminar</button></div>
      {:else}
        <button type="button" class="quiet-button" onclick={() => confirmRemoveDayId = activeDay.id} aria-label={`Eliminar ${activeDay.name}`}>Eliminar día</button>
      {/if}
    </div>
    {#if activeDay.ex.length === 0}
      <p class="muted">Este día aún no tiene ejercicios.</p>
    {:else}
      <div class="routine-exercises">
        {#each activeDay.ex as exercise, index (exercise.uid)}
          <article class="routine-exercise">
            <div class="routine-exercise-title"><button type="button" class="exercise-thumb-button" aria-label={`Ver demostración de ${exercise.name}`} onclick={() => activeDetail = exercise}><MotionThumbnail {exercise} /></button><button type="button" class="exercise-name" aria-label={`Editar series y descanso de ${exercise.name}`} onclick={(event) => openEditor(exercise, event.currentTarget)}><span><strong>{exercise.name}</strong><small>{exercise.cardio ? 'Cardio · intervalos' : `${MUSCLE_NAMES[exercise.prim?.[0]] ?? 'Fuerza'} · ${EQUIPMENT_NAMES[exercise.eq] ?? exercise.eq}`}</small><small class="exercise-prescription">{exercise.cardio ? `${exercise.log.length} intervalos · ${exercise.log.reduce((total, part) => total + Number(part.minutes || 0), 0)} min` : `${exercise.sets} series · ${exercise.reps} reps · ${exercise.weight === '' ? 'peso abierto' : `${exercise.weight} kg`} · editar`}</small></span><span class="session-exercise-chevron" aria-hidden="true">›</span></button></div>
          </article>
        {/each}
      </div>
    {/if}
    {#if routineError}<p class="form-error" role="alert">{routineError}</p>{/if}
    <p class="estimated-time">Duración aproximada: <strong>{duration.max ? `${duration.min}–${duration.max} min` : 'se actualizará al añadir ejercicios'}</strong></p>
    <div class="routine-actions"><button type="button" class="secondary" onclick={() => openPicker()}>Añadir ejercicio</button>{#if mode === 'app'}<button type="button" onclick={() => onStart(activeDay)}>Registrar este día</button>{/if}</div>
    </div>
  {/if}
{/if}

<svelte:window onkeydown={handleWindowKeydown} />

{#if activeDetail}<ExerciseDetailSheet exercise={activeDetail} {sessions} onClose={closeDetail} />{/if}

{#if activeEditor}
  <div class="sheet-backdrop" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) closeEditor(); }}>
    <dialog bind:this={editorDialog} open class="picker-sheet routine-edit-sheet" aria-modal="true" aria-labelledby="routine-editor-title">
      <div class="sheet-grabber" role="button" tabindex="0" aria-label="Desliza hacia abajo o pulsa para cerrar" onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); closeEditor(); } }} onpointerdown={editorGesture.start} onpointermove={editorGesture.move} onpointerup={editorGesture.end} onpointercancel={editorGesture.cancel}></div>
      <header class="sheet-title"><button type="button" class="exercise-thumb-button" aria-label={`Ver demostración de ${activeEditor.name}`} onclick={() => showExerciseDetails(activeEditor)}><MotionThumbnail exercise={activeEditor} /></button><div><h2 id="routine-editor-title">{activeEditor.name}</h2><p>{activeEditor.cardio ? 'Cardio · intervalos' : `${MUSCLE_NAMES[activeEditor.prim?.[0]] ?? 'Fuerza'} · ${EQUIPMENT_NAMES[activeEditor.eq] ?? activeEditor.eq}`}</p></div><button type="button" class="close-button" aria-label="Cerrar" onclick={closeEditor}>×</button></header>
      <div class="routine-edit-order"><span>Posición {activeEditorIndex + 1} de {activeDay.ex.length}</span><div><button type="button" class="quiet-button" aria-label="Mover ejercicio arriba" disabled={activeEditorIndex <= 0} onclick={() => moveExercise(activeEditorIndex, -1)}>↑</button><button type="button" class="quiet-button" aria-label="Mover ejercicio abajo" disabled={activeEditorIndex >= activeDay.ex.length - 1} onclick={() => moveExercise(activeEditorIndex, 1)}>↓</button></div></div>
      {#if activeEditor.cardio}
        <p class="muted">Cada tramo cuenta como un intervalo. Registra el tiempo, la distancia opcional y el esfuerzo previsto.</p>
        {#each activeEditor.log as interval, index}
          <p class="interval-label">{interval.segment || `Intervalo ${index + 1}`}</p>
          <div class="interval-row"><label>Minutos<input type="number" min="0.1" max="1440" step="0.1" value={interval.minutes} onchange={(event) => updateInterval(activeEditor.uid, activeEditor, index, 'minutes', event, 0.1, 1440, 'Minutos')} /></label><label>Km · opcional<input type="number" min="0" max="500" step="0.1" placeholder="—" value={interval.distance} onchange={(event) => updateInterval(activeEditor.uid, activeEditor, index, 'distance', event, 0, 500, 'Kilómetros', true)} /></label><label>Esfuerzo · 1–10<input type="number" min="1" max="10" step="0.5" value={interval.intensity} onchange={(event) => updateInterval(activeEditor.uid, activeEditor, index, 'intensity', event, 1, 10, 'Esfuerzo')} /></label></div>
          {#if activeEditor.log.length > 1}<button type="button" class="remove-link session-set-remove" aria-label={`Quitar intervalo ${index + 1}`} onclick={() => removeInterval(activeEditor.uid, activeEditor, index)}>Quitar intervalo</button>{/if}
        {/each}
        <button type="button" class="secondary" disabled={activeEditor.log.length >= 20} onclick={() => changeExercise(activeEditor.uid, { log: [...activeEditor.log, { minutes: 5, distance: '', intensity: 3, segment: `Intervalo ${activeEditor.log.length + 1}` }] })}>+ Intervalo</button>
      {:else}
        <div class="routine-edit-fields"><label>Series<input type="number" min="1" max="20" step="1" value={activeEditor.sets} onchange={(event) => updateNumber(activeEditor.uid, 'sets', event, 1, 20, 'Series', true)} /></label><label>Repeticiones<input type="number" min="1" max="100" step="1" value={activeEditor.reps} onchange={(event) => updateNumber(activeEditor.uid, 'reps', event, 1, 100, 'Repeticiones', true)} /></label><label>Peso · kg<input type="number" min="0" max="1000" step="0.5" placeholder="Opcional" value={activeEditor.weight} onchange={(event) => updateWeight(activeEditor.uid, event)} /></label><label>Descanso<div class="rest-input-row"><input aria-label="Duración del descanso" type="number" min="0" max={activeEditor.restUnit === 'min' ? 10 : 600} step={activeEditor.restUnit === 'min' ? 0.25 : 1} value={activeEditor.restUnit === 'min' ? Number(activeEditor.rest || 0) / 60 : Number(activeEditor.rest || 0)} onchange={(event) => updateRest(activeEditor.uid, activeEditor, event)} /><SelectSheet label={`Unidad de descanso para ${activeEditor.name}`} value={activeEditor.restUnit ?? 's'} compact options={[{ value: 's', label: 'segundos' }, { value: 'min', label: 'minutos' }]} onselect={(unit) => updateRestUnit(activeEditor.uid, unit)} /></div></label></div>
      {/if}
      {#if routineError}<p class="form-error" role="alert">{routineError}</p>{/if}
      <button type="button" class="secondary editor-demo-link" onclick={() => showExerciseDetails(activeEditor)}>{activeEditor.cardio ? 'Ver estadísticas e indicaciones' : 'Ver demostración, estadísticas e instrucciones'}</button>
      <div class="routine-edit-actions"><button type="button" class="quiet-button" onclick={() => { const uid = activeEditor.uid; closeEditor(); openPicker(uid); }}>Cambiar ejercicio</button><button type="button" class="remove-link" onclick={() => removeFromEditor(activeEditor.uid)}>Quitar ejercicio</button></div>
    </dialog>
  </div>
{/if}

{#if showPicker}
  <div class="sheet-backdrop" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) closePicker(); }}>
    <dialog bind:this={pickerDialog} open class="picker-sheet" aria-modal="true" aria-labelledby="picker-title">
      <div class="sheet-grabber" role="button" tabindex="0" aria-label="Desliza hacia abajo o pulsa para cerrar" onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); closePicker(); } }} onpointerdown={pickerGesture.start} onpointermove={pickerGesture.move} onpointerup={pickerGesture.end} onpointercancel={pickerGesture.cancel}></div>
      <header class="sheet-title"><h2 id="picker-title">{replaceUid ? 'Cambiar ejercicio' : 'Añadir ejercicio'}</h2><button type="button" class="close-button" aria-label="Cerrar" onclick={closePicker}>×</button></header>
      {#if duplicateMessage && pending}
        <div class="duplicate-warning" role="alert"><strong>Ya está en este día</strong><p>{duplicateMessage}</p><div class="routine-actions"><button type="button" class="secondary" onclick={() => { pending = null; duplicateMessage = ''; }}>Cancelar</button><button type="button" onclick={() => addExercise(pending, true)}>Añadir de todos modos</button></div></div>
      {:else}
        <label>Buscar ejercicio<input bind:this={pickerSearch} type="search" bind:value={query} placeholder="Nombre o músculo" /></label>
        <SelectSheet label="Filtrar por músculo" bind:value={selectedMuscle} options={muscleFilterOptions} />
        <details class="cardio-choices"><summary>Cardio</summary>{#each CARDIO_OPTIONS as option}<div class="picker-row-card"><button type="button" class="picker-row-thumb" aria-label={`Ver información de ${option.name}`} onclick={(event) => previewExercise({ id: option.id, name: option.name, equipment: 'cardio' }, event)}><MotionThumbnail exercise={{ id: `cardio-${option.id}`, name: option.name, cardio: true }} /></button><button type="button" class="picker-row-action" aria-label={`Ver información de ${option.name}`} onclick={(event) => previewExercise({ id: option.id, name: option.name, equipment: 'cardio' }, event)}><span class="picker-copy"><strong>{option.name}</strong><small>Cardio · intervalos editables</small></span><span aria-hidden="true">›</span></button><button type="button" class="picker-add-action" aria-label={`${exerciseAlreadyAdded(`cardio-${option.id}`) ? 'Añadir otra vez' : 'Añadir'} ${option.name}`} onclick={() => addCardio(option)}><span class:picker-added={exerciseAlreadyAdded(`cardio-${option.id}`)} aria-hidden="true">{exerciseAlreadyAdded(`cardio-${option.id}`) ? '✓' : '+'}</span></button></div>{/each}</details>
        <div class="exercise-choices" aria-label="Ejercicios de fuerza">
          {#if loadingFlowExercises}<p class="muted" role="status">Cargando biblioteca ampliada…</p>{/if}
          {#if flowLoadError}<p class="form-error" role="alert">{flowLoadError} <button type="button" class="text-button" onclick={loadAdditionalExercises}>Reintentar</button></p>{/if}
          {#each visibleExercises as exercise (exercise.id)}
            <div class="picker-row-card"><button type="button" class="picker-row-thumb" aria-label={`Ver demostración de ${exercise.name}`} onclick={(event) => previewExercise(exercise, event)}><MotionThumbnail {exercise} /></button><button type="button" class="picker-row-action" aria-label={`Ver demostración e información de ${exercise.name}`} onclick={(event) => previewExercise(exercise, event)}><span class="picker-copy"><strong>{exercise.name}</strong><small>{MUSCLE_NAMES[exercise.primary[0]] ?? 'Fuerza'} · {EQUIPMENT_NAMES[exercise.equipment] ?? exercise.equipment}{exercise.instructionLanguage === 'en' ? ' · inglés' : ''}</small></span><span aria-hidden="true">›</span></button><button type="button" class="picker-add-action" aria-label={`${exerciseAlreadyAdded(exercise.id) ? 'Añadir de nuevo' : 'Añadir'} ${exercise.name}`} onclick={() => addOrConfirmExercise({ id: exercise.id, name: exercise.name, equipment: exercise.equipment, type: exercise.type, pattern: exercise.pattern, primary: exercise.primary, secondary: exercise.secondary, instructions: exercise.instructions, instructionLanguage: exercise.instructionLanguage, source: exercise.source, flowMotion: exercise.flowMotion })}><span class:picker-added={exerciseAlreadyAdded(exercise.id)} aria-hidden="true">{exerciseAlreadyAdded(exercise.id) ? '✓' : '+'}</span></button></div>
          {:else}<p class="muted">No encontramos ejercicios con ese nombre.</p>{/each}
        </div>
        {#if visibleExercises.length < filteredExercises.length}<button type="button" class="secondary show-more-exercises" onclick={() => visibleExerciseLimit += 60}>Mostrar más · {visibleExercises.length} de {filteredExercises.length}</button>{/if}
        <details class="custom-exercise-form" bind:open={showCustomForm}><summary>Crear ejercicio personalizado</summary><form onsubmit={createCustomExercise}>
          <label>Nombre<input bind:value={customDraft.name} maxlength="60" required /></label>
          <SelectSheet label="Equipamiento" bind:value={customDraft.eq} options={Object.entries(EQUIPMENT_NAMES).filter(([id]) => id !== 'cardio').map(([value, label]) => ({ value, label }))} />
          <SelectSheet label="Patrón de movimiento" bind:value={customDraft.pat} options={Object.entries(PATTERN_NAMES).filter(([id]) => id !== 'cardio').map(([value, label]) => ({ value, label }))} />
          <SelectSheet label="Músculo principal" bind:value={customDraft.prim} options={[{ value: '', label: 'Elige un músculo' }, ...Object.entries(MUSCLE_NAMES).map(([value, label]) => ({ value, label }))]} />
          <SelectSheet label="Músculo secundario · opcional" bind:value={customDraft.sec} options={[{ value: '', label: 'Ninguno' }, ...Object.entries(MUSCLE_NAMES).map(([value, label]) => ({ value, label }))]} />
          <button type="submit" disabled={!customDraft.name.trim() || !customDraft.prim}>Crear y agregar</button>
        </form></details>
      {/if}
    </dialog>
  </div>
{/if}
