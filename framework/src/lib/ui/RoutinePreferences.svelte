<script>
  import { AVAILABLE_EQUIPMENT, generateRoutine } from '../domain/routineGenerator.js';
  import { EQUIPMENT_NAMES, EXERCISES, MUSCLE_NAMES } from '../domain/exercises.js';
  import { renderMuscleSelector } from '../domain/muscleMap.js';
  import { estimateWorkoutDuration, formatAvailableMinutes } from '../domain/calculations.js';
  import MotionThumbnail from './MotionThumbnail.svelte';
  import ExerciseDetailSheet from './ExerciseDetailSheet.svelte';

  let { value, onChange } = $props();
  let activeExercise = $state(null);
  const focuses = [
    { id: 'balanced', name: 'Cuerpo completo', note: 'Trabaja todo el cuerpo en cada día.' },
    { id: 'upperLower', name: 'Superior / inferior', note: 'Alterna torso y piernas; práctico para dos o cuatro días.' },
    { id: 'pushPull', name: 'Empuje / tracción / piernas', note: 'Agrupa movimientos parecidos en días distintos.' },
    { id: 'selected', name: 'Elegir zonas', note: 'Toca en el mapa los músculos que quieres priorizar.' },
    { id: 'free', name: 'Empezar en blanco', note: 'Crea los días sin ejercicios precargados.' },
  ];
  const preview = $derived(generateRoutine({ days: value.days, focus: value.focus, muscles: value.muscles, equipment: value.equipment, level: value.exp, goal: value.goal, sessionMinutes: value.sessionMinutes, cardio: value.cardio, variety: value.variety, focusByDay: value.focusByDay, replacementByDay: value.replacementByDay, orderByDay: value.orderByDay }));

  function update(patch) { onChange({ ...value, ...patch, ...(Object.hasOwn(patch, 'focus') ? { focusAuto: false, focusByDay: {}, replacementByDay: {}, orderByDay: {} } : {}) }); }

  function toggleEquipment(id) {
    const current = value.equipment ?? AVAILABLE_EQUIPMENT;
    if (current.includes(id) && current.length === 1) return;
    update({ equipment: current.includes(id) ? current.filter((item) => item !== id) : [...current, id] });
  }

  function toggleMuscle(event) {
    const target = event.target.closest('[data-act="setupMuscle"]');
    if (!target) return;
    toggleZone(target.dataset.k);
  }

  function handleMuscleKeydown(event) {
    if (!['Enter', ' '].includes(event.key) || !event.target.closest('[data-act="setupMuscle"]')) return;
    event.preventDefault();
    toggleMuscle(event);
  }

  function interactiveMap(node) {
    node.addEventListener('click', toggleMuscle);
    node.addEventListener('keydown', handleMuscleKeydown);
    return () => { node.removeEventListener('click', toggleMuscle); node.removeEventListener('keydown', handleMuscleKeydown); };
  }

  function toggleZone(id) {
    const current = value.muscles ?? [];
    update({ muscles: current.includes(id) ? current.filter((muscle) => muscle !== id) : [...current, id] });
  }

  function setDayFocus(index, focus) {
    update({ focusByDay: { ...(value.focusByDay ?? {}), [index]: focus }, replacementByDay: { ...(value.replacementByDay ?? {}), [index]: {} }, orderByDay: { ...(value.orderByDay ?? {}), [index]: [] } });
  }

  function replaceExercise(dayIndex, exerciseId, replacementId) {
    const dayReplacements = { ...(value.replacementByDay?.[dayIndex] ?? {}) };
    if (replacementId) dayReplacements[exerciseId] = replacementId;
    else delete dayReplacements[exerciseId];
    update({ replacementByDay: { ...(value.replacementByDay ?? {}), [dayIndex]: dayReplacements } });
  }

  function movePreviewExercise(dayIndex, day, exerciseId, direction) {
    const order = value.orderByDay?.[dayIndex]?.length ? [...value.orderByDay[dayIndex]] : day.ex.filter((exercise) => !exercise.cardio).map((exercise) => exercise.exId);
    const index = order.indexOf(exerciseId);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= order.length) return;
    [order[index], order[next]] = [order[next], order[index]];
    update({ orderByDay: { ...(value.orderByDay ?? {}), [dayIndex]: order } });
  }

  function alternativesFor(day, exercise) {
    const muscle = exercise.prim?.[0];
    const selected = value.equipment ?? AVAILABLE_EQUIPMENT;
    return EXERCISES.filter((candidate) => candidate.id !== exercise.exId && !day.ex.some((entry) => entry.exId === candidate.id && entry.exId !== exercise.exId) && candidate.equipment === exercise.eq && selected.includes(candidate.equipment) && candidate.primary.includes(muscle));
  }

  function dayFocusValue(dayIndex, day) {
    if (value.focusByDay?.[dayIndex]) return value.focusByDay[dayIndex];
    if (value.focus === 'upperLower') return dayIndex % 2 === 0 ? 'upper' : 'lower';
    if (value.focus === 'pushPull') return ['push', 'pull', 'legs'][dayIndex % 3];
    return value.focus === 'free' ? 'free' : value.focus === 'selected' ? 'selected' : day.focus ?? 'balanced';
  }

</script>

<section class="routine-preferences" aria-labelledby="routine-preferences-title">
  <h2 id="routine-preferences-title">Tu propuesta inicial</h2>
  <p class="muted">Elige una base sencilla. Luego puedes cambiar ejercicios, orden y días. Toca un ejercicio para consultar sus detalles e indicaciones.</p>
  {#if Number(value.sessionMinutes) >= 15}<p class="muted">Ajustamos la cantidad de ejercicios por día para acercarnos a {formatAvailableMinutes(value.sessionMinutes)}. Después puedes añadir o quitar lo que quieras.</p>
    {#if preview.days.some((day) => estimateWorkoutDuration(day.ex, value).max > Number(value.sessionMinutes))}<p class="muted" role="status">Algún día todavía supera ese tiempo, incluso con la propuesta ajustada. Si tu límite es estricto, puedes reducir ejercicios o series al terminar el onboarding.</p>{/if}
  {/if}
  <fieldset class="focus-options"><legend>¿Cómo prefieres repartir la semana?</legend>
    {#each focuses as focus}
      <button type="button" class="focus-option" aria-pressed={value.focus === focus.id} onclick={() => update({ focus: focus.id })}><span class="radio-mark" aria-hidden="true"></span><span><strong>{focus.name}</strong><small>{focus.note}</small></span></button>
    {/each}
  </fieldset>
  {#if value.focus === 'selected' || Object.values(value.focusByDay ?? {}).includes('selected')}
    <div class="muscle-picker"><h3>Elige las zonas a priorizar</h3><p class="muted">Puedes tocar más de un músculo. Es una preferencia para la propuesta, no una evaluación médica.</p><div class="selectable-map" use:interactiveMap role="group" aria-label="Seleccionar músculos por mapa corporal">{@html renderMuscleSelector(value.muscles ?? [])}</div><div class="zone-list" aria-label="Zonas musculares">{#each Object.entries(MUSCLE_NAMES) as [id, name]}<button type="button" class="zone-chip" aria-pressed={(value.muscles ?? []).includes(id)} onclick={() => toggleZone(id)}>{name}</button>{/each}</div></div>
  {/if}
  <fieldset class="equipment-options"><legend>Equipamiento disponible</legend><div class="equipment-grid">{#each AVAILABLE_EQUIPMENT as equipment}<button type="button" class="equipment-choice" aria-pressed={(value.equipment ?? AVAILABLE_EQUIPMENT).includes(equipment)} onclick={() => toggleEquipment(equipment)}><span aria-hidden="true">{(value.equipment ?? AVAILABLE_EQUIPMENT).includes(equipment) ? '✓' : ''}</span>{EQUIPMENT_NAMES[equipment]}</button>{/each}</div></fieldset>
  <label>Cardio de calentamiento y cierre<select value={value.cardio ?? 'cinta'} onchange={(event) => update({ cardio: event.currentTarget.value })}><option value="cinta">Cinta de correr</option><option value="escaladora">Escaladora</option><option value="bicicleta">Bicicleta estática</option><option value="eliptica">Elíptica</option><option value="remo">Remo</option><option value="exterior">Caminata o carrera exterior</option></select></label>
  <div class="routine-preview"><div class="routine-preview-heading"><h3>Así quedaría</h3><button type="button" class="text-button" onclick={() => update({ variety: (value.variety || 0) + 1 })}>Cambiar propuesta</button></div>
    {#each preview.days as day, dayIndex}{@const duration = estimateWorkoutDuration(day.ex, value)}<details class="preview-day" open={dayIndex === 0}><summary>{day.name}<small>{day.ex.length} ejercicios · {duration.max ? `${duration.min}–${duration.max} min aprox.` : 'sin duración estimada'}</small></summary>
      <label class="day-focus-select">Enfoque de este día<select value={dayFocusValue(dayIndex, day)} onchange={(event) => setDayFocus(dayIndex, event.currentTarget.value)}><option value="balanced">Cuerpo completo</option><option value="upper">Tren superior</option><option value="lower">Tren inferior</option><option value="push">Empuje</option><option value="pull">Tracción</option><option value="legs">Piernas</option><option value="selected">Zonas que elegí</option><option value="free">Día libre</option></select></label>
      {#each day.ex as exercise, exerciseIndex}<div class="preview-exercise-row"><button type="button" class="preview-exercise" aria-label={`Ver detalles e indicaciones de ${exercise.name}${exercise.cardio && exercise.log[0]?.segment ? ` · ${exercise.log[0].segment}` : ''}`} onclick={() => activeExercise = exercise}><MotionThumbnail {exercise} /><span>{exercise.name}</span><small>{exercise.cardio ? `${exercise.log[0]?.segment ? `${exercise.log[0].segment} · ` : ''}${exercise.log[0]?.minutes ?? 5} min` : `${exercise.sets} × ${exercise.reps}`}</small><span class="preview-exercise-chevron" aria-hidden="true">›</span></button>
        {#if !exercise.cardio}<div class="preview-exercise-tools"><label>Cambiar por<select value={value.replacementByDay?.[dayIndex]?.[exercise.exId] ?? exercise.exId} onchange={(event) => replaceExercise(dayIndex, exercise.exId, event.currentTarget.value)}><option value={exercise.exId}>{exercise.name}</option>{#each alternativesFor(day, exercise) as alternative}<option value={alternative.id}>{alternative.name}</option>{/each}</select></label><div><button type="button" class="quiet-button" aria-label={`Mover ${exercise.name} arriba`} disabled={exerciseIndex === 1} onclick={() => movePreviewExercise(dayIndex, day, exercise.exId, -1)}>↑</button><button type="button" class="quiet-button" aria-label={`Mover ${exercise.name} abajo`} disabled={exerciseIndex >= day.ex.filter((item) => !item.cardio).length} onclick={() => movePreviewExercise(dayIndex, day, exercise.exId, 1)}>↓</button></div></div>{/if}
      </div>{/each}</details>{/each}
  </div>
</section>
{#if activeExercise}<ExerciseDetailSheet exercise={activeExercise} sessions={[]} onClose={() => activeExercise = null} />{/if}
