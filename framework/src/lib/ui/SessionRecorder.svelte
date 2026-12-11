<script>
  import { tick } from 'svelte';
  import { CARDIO_OPTIONS, EQUIPMENT_NAMES, EXERCISES, loadFlowExercises, MUSCLE_NAMES } from '../domain/exercises.js';
  import { cloneData } from '../domain/schema.js';
  import MotionThumbnail from './MotionThumbnail.svelte';
  import ExerciseDetailSheet from './ExerciseDetailSheet.svelte';
  import SelectSheet from './SelectSheet.svelte';
  import { createSheetGesture } from './sheetGesture.js';

  let { session, onSave, onCancel, onDraftChange, onDiscard, custom = [], sessions = [] } = $props();
  let draft = $state(null);
  let selectedExercise = $state('');
  let flowExercises = $state([]);
  let flowLoadError = $state('');
  let error = $state('');
  let confirmDiscard = $state(false);
  let activeItemUid = $state('');
  let activeDemo = $state(null);
  let editorDialog = $state(null);
  let editorCloseButton = $state(null);
  let focusBeforeEditor = null;
  const editorGesture = createSheetGesture(closeItemEditor);
  const activeItem = $derived(draft?.items.find((item) => item.uid === activeItemUid) ?? null);

  function uid() { return globalThis.crypto?.randomUUID?.() ?? `fl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

  $effect(() => {
    if (!draft || draft.id !== session.id) draft = cloneData(session);
  });

  $effect(() => {
    if (!draft) return;
    const snapshot = cloneData(draft);
    const timer = setTimeout(() => onDraftChange(snapshot), 250);
    return () => clearTimeout(timer);
  });

  const choices = $derived([
    ...EXERCISES.map((exercise) => ({ ...exercise, kind: 'strength' })),
    ...flowExercises.map((exercise) => ({ ...exercise, kind: 'strength' })),
    ...custom.map((exercise) => ({ ...exercise, equipment: exercise.eq, pattern: exercise.pat, primary: exercise.prim ?? [], secondary: exercise.sec ?? [], kind: 'strength' })),
    ...CARDIO_OPTIONS.map((option) => ({ id: `cardio-${option.id}`, name: option.name, equipment: 'cardio', activity: option.id, kind: 'cardio' })),
  ]);

  function addExercise() {
    if (draft.items.length >= 10) { error = 'Una sesión admite hasta 10 ejercicios.'; return; }
    const source = choices.find((choice) => choice.id === selectedExercise);
    if (!source) return;
    const item = source.kind === 'cardio'
      ? { uid: uid(), exId: source.id, name: source.name, eq: 'cardio', type: 'aisl', pat: 'cardio', prim: [], sec: [], cardio: true, activity: source.activity, sets: 1, reps: 0, weight: '', rest: 0, log: [{ minutes: '', distance: '', intensity: 3, segment: 'Intervalo 1' }] }
      : { uid: uid(), exId: source.id, name: source.name, eq: source.equipment, type: source.type, pat: source.pattern, prim: source.primary, sec: source.secondary, instructions: source.instructions, instructionLanguage: source.instructionLanguage, source: source.source, flowMotion: source.flowMotion, sets: 1, reps: 10, weight: '', rest: 60, log: [{ w: '', r: 10 }] };
    draft = { ...draft, items: [...draft.items, item] };
    selectedExercise = '';
    onDraftChange(cloneData(draft));
  }

  async function loadFlowCatalog() {
    if (flowExercises.length) return;
    flowLoadError = '';
    try {
      flowExercises = await loadFlowExercises();
    } catch (loadError) {
      flowLoadError = loadError.message;
    }
  }

  async function openItemEditor(item, trigger) {
    focusBeforeEditor = trigger;
    activeItemUid = item.uid;
    await tick();
    editorCloseButton?.focus();
  }

  function closeItemEditor() {
    activeItemUid = '';
    focusBeforeEditor?.focus?.();
  }

  function showItemDemo(item) {
    closeItemEditor();
    activeDemo = item;
  }

  function removeActiveItem() {
    const uid = activeItemUid;
    activeItemUid = '';
    removeItem(uid);
  }

  function handleEditorKeydown(event) {
    if (!activeItem) return;
    if (event.key === 'Escape') { event.preventDefault(); closeItemEditor(); return; }
    if (event.key !== 'Tab' || !editorDialog) return;
    const focusable = [...editorDialog.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }

  function patchItem(uid, patch) {
    draft = { ...draft, items: draft.items.map((item) => item.uid === uid ? { ...item, ...patch } : item) };
    onDraftChange(cloneData(draft));
  }

  function patchSet(uid, setIndex, patch) {
    draft = { ...draft, items: draft.items.map((item) => item.uid === uid
      ? { ...item, log: item.log.map((set, index) => index === setIndex ? { ...set, ...patch } : set) }
      : item) };
    onDraftChange(cloneData(draft));
  }

  function removeSet(uid, setIndex) {
    const item = draft.items.find((entry) => entry.uid === uid);
    if (!item || item.log.length <= 1) return;
    patchItem(uid, { log: item.log.filter((_, index) => index !== setIndex) });
  }

  function addSet(item) {
    if (item.log.length >= 20) { error = 'Un ejercicio admite hasta 20 series o intervalos.'; return; }
    const last = item.log.at(-1) ?? {};
    const next = item.cardio
      ? { minutes: '', distance: '', intensity: last.intensity || 3, segment: `Intervalo ${item.log.length + 1}` }
      : { w: last.w || '', r: last.r || item.reps || 10 };
    patchItem(item.uid, { log: [...item.log, next] });
  }

  function removeItem(uid) {
    draft = { ...draft, items: draft.items.filter((item) => item.uid !== uid) };
    onDraftChange(cloneData(draft));
  }

  function submit(event) {
    event.preventDefault();
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    if (!draft.date || draft.date > todayKey) { error = 'Elige hoy o una fecha pasada.'; return; }
    const invalid = draft.items.some((item) => (item.log ?? []).some((set) => item.cardio
      ? (set.minutes !== '' && (Number(set.minutes) <= 0 || Number(set.minutes) > 1440)) || (set.distance !== '' && (Number(set.distance) < 0 || Number(set.distance) > 500)) || (Number(set.intensity) < 1 || Number(set.intensity) > 10)
      : (set.w !== '' && (!Number.isFinite(Number(set.w)) || Number(set.w) < 0 || Number(set.w) > 1000)) || (set.r !== '' && (!Number.isFinite(Number(set.r)) || Number(set.r) < 1 || Number(set.r) > 100))));
    if (invalid) { error = 'Revisa los límites: fuerza hasta 1000 kg y 100 repeticiones; cardio hasta 1440 min, 500 km y esfuerzo 1–10.'; return; }
    const items = draft.items.map((item) => ({ ...item, log: item.cardio
      ? item.log.filter((set) => Number(set.minutes) > 0 && Number(set.intensity) >= 1 && Number(set.intensity) <= 10 && (set.distance === '' || Number(set.distance) >= 0)).map((set) => ({ ...set, minutes: Number(set.minutes), distance: set.distance === '' ? '' : Number(set.distance), intensity: Number(set.intensity) }))
      : item.log.filter((set) => !set.warm && (set.w === '' || (Number.isFinite(Number(set.w)) && Number(set.w) >= 0 && Number(set.w) <= 1000)) && Number(set.r) > 0 && Number(set.r) <= 100).map((set) => ({ ...set, w: set.w === '' ? '' : Number(set.w), r: Number(set.r) })) })).filter((item) => item.log.length > 0);
    if (!items.length) { error = 'Registra al menos una serie o un intervalo completo.'; return; }
    onSave({ ...draft, items });
  }
</script>

{#if draft}
  <form class="session-form" onsubmit={submit}>
    <div class="session-date-row"><label>Fecha<input type="date" bind:value={draft.date} oninput={() => onDraftChange(cloneData(draft))} /></label><label>Día<input maxlength="80" bind:value={draft.dayName} oninput={() => onDraftChange(cloneData(draft))} /></label></div>
    {#each draft.items as item (item.uid)}
      <article class="routine-exercise session-item">
        <div class="routine-exercise-title"><button type="button" class="exercise-thumb-button" aria-label={`Ver demostración de ${item.name}`} onclick={() => activeDemo = item}><MotionThumbnail exercise={item} /></button><button type="button" class="exercise-name" aria-label={`Editar registro de ${item.name}`} onclick={(event) => openItemEditor(item, event.currentTarget)}><span class="session-exercise-copy"><strong>{item.name}</strong><small>{item.cardio ? `${item.log.length} intervalos · ${item.log.reduce((sum, interval) => sum + (Number(interval.minutes) || 0), 0)} min` : `${item.log.length} series`}</small><small>{item.cardio ? 'Cardio' : `${MUSCLE_NAMES[item.prim?.[0]] ?? 'Fuerza'} · ${EQUIPMENT_NAMES[item.eq] ?? item.eq}${item.instructionLanguage === 'en' ? ' · inglés' : ''}`}</small></span><span class="session-exercise-chevron" aria-hidden="true">›</span></button><button type="button" class="remove-link session-remove-item" aria-label={`Quitar ${item.name}`} onclick={() => removeItem(item.uid)}>×</button></div>
      </article>
    {:else}<p class="muted">Sesión vacía. Añade un ejercicio que hayas hecho.</p>{/each}
    <div class="add-exercise-row"><SelectSheet label="Agregar ejercicio" bind:value={selectedExercise} onopen={loadFlowCatalog} options={[{ value: '', label: 'Elige un ejercicio' }, ...choices.map((choice) => ({ value: choice.id, label: choice.name, description: choice.kind === 'cardio' ? 'Cardio · intervalos' : `${MUSCLE_NAMES[choice.primary?.[0]] ?? 'Fuerza'} · ${EQUIPMENT_NAMES[choice.equipment] ?? choice.equipment}` }))]} /><button type="button" class="secondary" onclick={addExercise} disabled={!selectedExercise || draft.items.length >= 10}>Añadir</button></div>
    {#if flowLoadError}<p class="form-error" role="alert">{flowLoadError}</p>{/if}
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="routine-actions session-actions"><button type="submit">Guardar sesión</button><button type="button" class="secondary" onclick={() => onCancel(cloneData(draft))}>Guardar borrador y volver</button><button type="button" class="remove-link" onclick={() => confirmDiscard ? onDiscard() : confirmDiscard = true}>{confirmDiscard ? 'Confirmar descarte' : 'Descartar sesión'}</button></div>
  </form>
{/if}

{#if activeDemo}<ExerciseDetailSheet exercise={activeDemo} {sessions} onClose={() => activeDemo = null} />{/if}

{#if activeItem}
  <div class="sheet-backdrop" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) closeItemEditor(); }}>
    <dialog bind:this={editorDialog} open class="picker-sheet routine-edit-sheet" aria-modal="true" aria-labelledby="session-exercise-title">
      <div class="sheet-grabber" role="button" tabindex="0" aria-label="Desliza hacia abajo o pulsa para cerrar" onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); closeItemEditor(); } }} onpointerdown={editorGesture.start} onpointermove={editorGesture.move} onpointerup={editorGesture.end} onpointercancel={editorGesture.cancel}></div>
      <header class="sheet-title"><button type="button" class="exercise-thumb-button" aria-label={`Ver demostración de ${activeItem.name}`} onclick={() => showItemDemo(activeItem)}><MotionThumbnail exercise={activeItem} /></button><div><h2 id="session-exercise-title">{activeItem.name}</h2><p>{activeItem.cardio ? 'Cardio · intervalos' : `${MUSCLE_NAMES[activeItem.prim?.[0]] ?? 'Fuerza'} · ${EQUIPMENT_NAMES[activeItem.eq] ?? activeItem.eq}`}</p></div><button bind:this={editorCloseButton} type="button" class="close-button" aria-label="Cerrar" onclick={closeItemEditor}>×</button></header>
      <p class="muted">Registra lo que hiciste antes o después de entrenar. Edita cada serie o intervalo por separado.</p>
      {#each activeItem.log as set, index}
        {#if activeItem.cardio}
          <p class="interval-label">{set.segment || `Intervalo ${index + 1}`}</p><div class="interval-row"><label>Minutos<input type="number" min="0.1" max="1440" step="0.1" bind:value={set.minutes} /></label><label>Km · opcional<input type="number" min="0" max="500" step="0.1" placeholder="—" bind:value={set.distance} /></label><label>Esfuerzo 1–10<input type="number" min="1" max="10" step="0.5" bind:value={set.intensity} /></label></div>
          {#if activeItem.log.length > 1}<button type="button" class="remove-link session-set-remove" aria-label={`Quitar intervalo ${index + 1} de ${activeItem.name}`} onclick={() => removeSet(activeItem.uid, index)}>Quitar intervalo</button>{/if}
        {:else}
          <div class="session-edit-set"><button type="button" class="warmup-toggle" aria-pressed={Boolean(set.warm)} onclick={() => patchSet(activeItem.uid, index, { warm: !set.warm })}>{set.warm ? 'Calentamiento' : `Serie ${index + 1}`}</button><div class="routine-edit-fields"><label>Kg · opcional<input type="number" min="0" max="1000" step="0.5" placeholder="—" bind:value={set.w} /></label><label>Repeticiones<input type="number" min="1" max="100" bind:value={set.r} /></label></div></div>
          {#if activeItem.log.length > 1}<button type="button" class="remove-link session-set-remove" aria-label={`Quitar serie ${index + 1} de ${activeItem.name}`} onclick={() => removeSet(activeItem.uid, index)}>Quitar serie</button>{/if}
        {/if}
      {/each}
      {#if !activeItem.cardio}<p class="warmup-note">Las series marcadas como calentamiento no se guardan en el historial.</p>{/if}
      <button type="button" class="secondary editor-demo-link" disabled={activeItem.log.length >= 20} onclick={() => addSet(activeItem)}>+ {activeItem.cardio ? 'Añadir intervalo' : 'Añadir serie'}</button>
      <div class="routine-edit-actions"><button type="button" class="remove-link" onclick={removeActiveItem}>Quitar ejercicio de la sesión</button></div>
    </dialog>
  </div>
{/if}

<svelte:window onkeydown={handleEditorKeydown} />
