<script>
  import { AVAILABLE_EQUIPMENT, generateRoutine } from '../domain/routineGenerator.js';
  import { EQUIPMENT_NAMES, MUSCLE_NAMES } from '../domain/exercises.js';
  import { renderMuscleSelector } from '../domain/muscleMap.js';
  import SelectSheet from './SelectSheet.svelte';
  import RoutineEditor from './RoutineEditor.svelte';

  let { value, onChange, onSaveCustom, custom = [] } = $props();
  const focuses = [
    { id: 'balanced', name: 'Cuerpo completo', note: 'Un poco de cada zona en cada día.' },
    { id: 'upperLower', name: 'Superior / inferior', note: 'Alterna torso y piernas.' },
    { id: 'pushPull', name: 'Empuje / tracción', note: 'Agrupa movimientos similares.' },
    { id: 'selected', name: 'Elegir zonas', note: 'Prioriza músculos del mapa.' },
    { id: 'free', name: 'Empezar en blanco', note: 'Tú decides cada ejercicio.' },
  ];
  const preview = $derived(value.routineDraft ?? generateRoutine({ days: value.days, focus: value.focus, muscles: value.muscles, equipment: value.equipment, level: value.exp, goal: value.goal, sessionMinutes: value.sessionMinutes, cardio: value.cardio, variety: value.variety, focusByDay: value.focusByDay, replacementByDay: value.replacementByDay, orderByDay: value.orderByDay }));
  const cardioOptions = [
    { value: 'cinta', label: 'Cinta de correr' }, { value: 'escaladora', label: 'Escaladora' },
    { value: 'bicicleta', label: 'Bicicleta estática' }, { value: 'eliptica', label: 'Elíptica' },
    { value: 'remo', label: 'Remo' }, { value: 'exterior', label: 'Caminata o carrera exterior' },
  ];

  function update(patch) {
    const next = { ...value, ...patch, ...(!Object.hasOwn(patch, 'routineDraft') ? { routineDraft: null } : {}) };
    if (Object.hasOwn(patch, 'focus')) Object.assign(next, { focusAuto: false, focusByDay: {}, replacementByDay: {}, orderByDay: {} });
    onChange(next);
  }

  function saveRoutine(routine) {
    onChange({ ...value, routineDraft: routine });
  }

  function toggleEquipment(id) {
    const current = value.equipment ?? AVAILABLE_EQUIPMENT;
    if (current.includes(id) && current.length === 1) return;
    update({ equipment: current.includes(id) ? current.filter((item) => item !== id) : [...current, id] });
  }

  function toggleZone(id) {
    const current = value.muscles ?? [];
    update({ muscles: current.includes(id) ? current.filter((muscle) => muscle !== id) : [...current, id] });
  }

  function toggleMuscle(event) {
    const target = event.target.closest('[data-act="setupMuscle"]');
    if (target) toggleZone(target.dataset.k);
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
</script>

<section class="routine-preferences" aria-labelledby="routine-preferences-title">
  <div class="routine-setup-heading"><h2 id="routine-preferences-title">Arma tu semana</h2><p>Elige una base y ajusta los ejercicios, las series y el orden a tu gusto.</p></div>
  <fieldset class="focus-options"><legend>Cómo repartir los días</legend>
    {#each focuses as focus}
      <button type="button" class="focus-option" aria-pressed={value.focus === focus.id} onclick={() => update({ focus: focus.id })}><span class="radio-mark" aria-hidden="true"></span><span><strong>{focus.name}</strong><small>{focus.note}</small></span></button>
    {/each}
  </fieldset>
  {#if value.focus === 'selected'}
    <div class="muscle-picker"><h3>Zonas a priorizar</h3><p class="muted">Toca el mapa o marca los grupos que quieres trabajar.</p><div class="selectable-map" use:interactiveMap role="group" aria-label="Seleccionar músculos por mapa corporal">{@html renderMuscleSelector(value.muscles ?? [])}</div><div class="zone-list" aria-label="Zonas musculares">{#each Object.entries(MUSCLE_NAMES) as [id, name]}<button type="button" class="zone-chip" aria-pressed={(value.muscles ?? []).includes(id)} onclick={() => toggleZone(id)}>{name}</button>{/each}</div></div>
  {/if}
  <fieldset class="equipment-options"><legend>Equipo que tienes disponible</legend><div class="equipment-grid">{#each AVAILABLE_EQUIPMENT as equipment}<button type="button" class="equipment-choice" aria-pressed={(value.equipment ?? AVAILABLE_EQUIPMENT).includes(equipment)} onclick={() => toggleEquipment(equipment)}><span aria-hidden="true">{(value.equipment ?? AVAILABLE_EQUIPMENT).includes(equipment) ? '✓' : ''}</span>{EQUIPMENT_NAMES[equipment]}</button>{/each}</div></fieldset>
  <SelectSheet label="Cardio para calentar y cerrar" value={value.cardio ?? 'cinta'} options={cardioOptions} onselect={(cardio) => update({ cardio })} />
  {#if Number(value.sessionMinutes) >= 15}<p class="setup-time-note">Ajustamos la propuesta para acercarla a {value.sessionMinutes > 60 ? `${Math.floor(value.sessionMinutes / 60)} h${value.sessionMinutes % 60 ? ` y ${value.sessionMinutes % 60} min` : ''}` : `${value.sessionMinutes} min`}. Puedes editarla debajo.</p>{/if}
  <div class="routine-preview"><div class="routine-preview-heading"><div><h3>Tu propuesta</h3><p>Los cambios se guardan mientras terminas la configuración.</p></div><button type="button" class="text-button" onclick={() => update({ variety: (value.variety || 0) + 1 })}>Otra propuesta</button></div>
    <RoutineEditor routine={preview} profile={value} sessions={[]} {custom} onSaveCustom={onSaveCustom} onSave={saveRoutine} onSaveVersion={() => {}} onStart={() => {}} mode="setup" />
  </div>
</section>
