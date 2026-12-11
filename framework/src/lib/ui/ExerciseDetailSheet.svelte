<script>
  import { onMount, tick } from 'svelte';
  import { EQUIPMENT_NAMES, MUSCLE_NAMES, PATTERN_NAMES } from '../domain/exercises.js';
  import { getMotionInfo } from '../domain/exerciseMotion.js';
  import { renderMuscleMap } from '../domain/muscleMap.js';
  import { createSheetGesture } from './sheetGesture.js';
  import FlowExerciseAnimation from './FlowExerciseAnimation.svelte';

  let { exercise, sessions, onClose } = $props();
  let tab = $state('stats');
  let demoHost = $state(null);
  let motionPlayer = null;
  let motionPlaying = $state(false);
  let motionAvailable = $state(false);
  let motionLoaded = $state(false);
  let detailDialog = $state(null);
  let detailCloseButton = $state(null);
  let chartMetric = $state('volume');
  const detailGesture = createSheetGesture(() => onClose());
  const motion = $derived(getMotionInfo(exercise));
  const records = $derived.by(() => sessions.flatMap((session) => {
    const matches = (session.items ?? []).filter((item) => exercise.exId && item.exId ? item.exId === exercise.exId : item.name === exercise.name);
    return matches.length ? [{ id: session.id, date: session.date, dayName: session.dayName, log: matches.flatMap((item) => item.log ?? []), cardio: Boolean(matches[0].cardio) }] : [];
  }).sort((left, right) => left.date.localeCompare(right.date)));
  const historyDays = $derived.by(() => {
    const grouped = new Map();
    for (const record of records) {
      const day = grouped.get(record.date) ?? { date: record.date, dayNames: [], log: [], cardio: record.cardio };
      if (record.dayName && !day.dayNames.includes(record.dayName)) day.dayNames.push(record.dayName);
      day.log.push(...record.log);
      grouped.set(record.date, day);
    }
    return [...grouped.values()].sort((left, right) => right.date.localeCompare(left.date));
  });
  const stats = $derived(records.reduce((total, record) => record.cardio
    ? { ...total, minutes: total.minutes + record.log.reduce((sum, set) => sum + Number(set.minutes || 0), 0), distance: total.distance + record.log.reduce((sum, set) => sum + Number(set.distance || 0), 0) }
    : { ...total, volume: total.volume + record.log.filter((set) => !set.warm).reduce((sum, set) => sum + (Number(set.w) || 0) * (Number(set.r) || 0), 0), reps: total.reps + record.log.filter((set) => !set.warm).reduce((sum, set) => sum + (Number(set.r) || 0), 0), maxLoad: Math.max(total.maxLoad, ...record.log.filter((set) => !set.warm).map((set) => Number(set.w) || 0)) },
    { volume: 0, reps: 0, maxLoad: 0, minutes: 0, distance: 0 }));
  const chartMetricOptions = $derived(exercise.cardio
    ? [['minutes', 'Minutos'], ['distance', 'Distancia']]
    : [['volume', 'Volumen'], ['load', 'Carga'], ['reps', 'Repeticiones']]);
  const chartRecords = $derived(records.slice(-6));
  const chartValues = $derived(chartRecords.map((record) => {
    const sets = record.log.filter((set) => !set.warm);
    if (chartMetric === 'minutes') return record.log.reduce((total, set) => total + Number(set.minutes || 0), 0);
    if (chartMetric === 'distance') return record.log.reduce((total, set) => total + Number(set.distance || 0), 0);
    if (chartMetric === 'load') return Math.max(0, ...sets.map((set) => Number(set.w) || 0));
    if (chartMetric === 'reps') return sets.reduce((total, set) => total + (Number(set.r) || 0), 0);
    return sets.reduce((total, set) => total + (Number(set.w) || 0) * (Number(set.r) || 0), 0);
  }));
  const trend = $derived.by(() => {
    const recent = records.slice(-4).map((record) => {
      const sets = record.log.filter((set) => !set.warm);
      return record.cardio
        ? record.log.reduce((total, set) => total + Number(set.minutes || 0), 0)
        : sets.reduce((total, set) => total + (Number(set.w) || 0) * (Number(set.r) || 0), 0);
    }).filter((value) => value > 0);
    if (recent.length < 2) return null;
    const change = ((recent.at(-1) - recent[0]) / recent[0]) * 100;
    return { change, label: Math.abs(change) < 2 ? 'estable' : change > 0 ? 'por encima' : 'por debajo' };
  });
  const bestVolume = $derived(records.reduce((best, record) => {
    const value = record.log.filter((set) => !set.warm).reduce((sum, set) => sum + (Number(set.w) || 0) * (Number(set.r) || 0), 0);
    return value > (best?.value ?? 0) ? { value, date: record.date } : best;
  }, null));
  const bestLoad = $derived(records.reduce((best, record) => {
    const value = Math.max(0, ...record.log.filter((set) => !set.warm).map((set) => Number(set.w) || 0));
    return value > (best?.value ?? 0) ? { value, date: record.date } : best;
  }, null));
  const chartMax = $derived(Math.max(1, ...chartValues));
  const primary = $derived((exercise.prim ?? []).map((key) => MUSCLE_NAMES[key] ?? key).join(', ') || 'No indicado');
  const secondary = $derived((exercise.sec ?? []).map((key) => MUSCLE_NAMES[key] ?? key).join(', '));

  onMount(() => {
    let active = true;
    const previousFocus = document.activeElement;
    async function mountMotion() {
      if (!motion.id) { motionLoaded = true; return; }
      try {
        const module = await import('../domain/workoutMotion/h2.js');
        await tick();
        if (!active || !demoHost || !module.getExercise(motion.id)) { motionLoaded = true; return; }
        motionPlayer = module.createPlayer(demoHost, motion.id, {
          title: exercise.name,
          respectReducedMotion: true,
          onStateChange: (playing) => { motionPlaying = playing; },
        });
        motionAvailable = true;
        motionPlaying = motionPlayer.playing;
        motionLoaded = true;
      } catch (error) {
        if (active) { motionAvailable = false; motionLoaded = true; }
      }
    }
    mountMotion();
    const handleKey = (event) => {
      if (event.key === 'Escape') { onClose(); return; }
      if (event.key !== 'Tab' || !detailDialog) return;
      const focusable = [...detailDialog.querySelectorAll('button:not(:disabled), summary, a[href]')];
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', handleKey);
    requestAnimationFrame(() => detailCloseButton?.focus());
    return () => { active = false; motionPlayer?.destroy(); motionPlayer = null; window.removeEventListener('keydown', handleKey); previousFocus?.focus?.(); };
  });

  function toggleMotion() {
    if (motionPlaying) motionPlayer?.pause();
    else motionPlayer?.play();
    motionPlaying = Boolean(motionPlayer?.playing);
  }

  const instructions = $derived(exercise.instructions?.length ? exercise.instructions : getInstructions(exercise));

  function handleDetailTabKeydown(event) {
    const tabs = [...event.currentTarget.parentElement.querySelectorAll('[role="tab"]')];
    const index = tabs.indexOf(event.currentTarget);
    const targetIndex = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? tabs.length - 1
      : -1;
    if (targetIndex < 0) return;
    event.preventDefault();
    tab = tabs[targetIndex].dataset.tabId;
    tabs[targetIndex].focus();
  }

  function getInstructions(item) {
    if (item.cardio) return ['Ajusta la máquina y elige un ritmo que puedas sostener.', 'Registra cada cambio de ritmo como un intervalo separado.', 'Detente si sientes dolor, mareo o malestar inusual.'];
    const patterns = {
      eh: ['Ajusta banco o equipo, apoya los pies y estabiliza espalda y hombros.', 'Baja la carga hacia el pecho con los codos en un ángulo cómodo.', 'Empuja sin rebote y termina sin forzar el bloqueo de los codos.'],
      ev: ['Siéntate o colócate firme y ajusta el agarre a la altura de los hombros.', 'Lleva la carga hacia arriba manteniendo el tronco estable.', 'Baja lentamente hasta la posición inicial, sin arquear la espalda.'],
      th: ['Ajusta el equipo y fija el tronco; deja los brazos extendidos sin encorvarte.', 'Lleva los codos hacia atrás y acerca el agarre al torso.', 'Regresa la carga con control hasta extender los brazos.'],
      tv: ['Asegura el apoyo y toma la barra o el agarre por encima de la cabeza.', 'Lleva los codos hacia abajo, dirigiéndolos hacia los costados.', 'Extiende los brazos de nuevo sin balancear el cuerpo.'],
      rod: ['Coloca los pies firmes y alinea las rodillas con la dirección de los dedos.', 'Flexiona cadera y rodillas hasta un rango cómodo, manteniendo el control.', 'Empuja el suelo y vuelve arriba sin juntar las rodillas.'],
      bis: ['Asegura un agarre firme y conserva una ligera flexión de rodillas.', 'Lleva la cadera hacia atrás mientras mantienes la carga cerca del cuerpo.', 'Extiende la cadera para volver erguido sin hiperextender la espalda.'],
      ec: ['Estabiliza el tronco y coloca la resistencia alineada con la cadera.', 'Extiende la cadera contrayendo los glúteos, sin arquear la zona lumbar.', 'Vuelve lentamente a la posición inicial.'],
      er: ['Ajusta el asiento y alinea la articulación de la rodilla con el eje del equipo.', 'Extiende las rodillas de forma controlada, sin bloquearlas con fuerza.', 'Baja lentamente a la posición inicial.'],
      fr: ['Ajusta el equipo para que la rodilla quede alineada con su eje.', 'Flexiona las rodillas llevando los talones hacia el cuerpo.', 'Extiende de nuevo las piernas despacio, sin soltar la carga.'],
      abdu: ['Siéntate o colócate estable y apoya la resistencia en la parte externa de las piernas.', 'Separa las piernas sin girar la pelvis ni usar impulso.', 'Regresa lentamente a la posición inicial.'],
      addu: ['Siéntate estable y apoya la resistencia en la parte interna de las piernas.', 'Acerca las piernas con un movimiento controlado.', 'Ábrelas de nuevo lentamente, sin dejar caer la carga.'],
      fp: ['Apoya la parte delantera de los pies y deja los talones libres.', 'Eleva los talones todo lo posible sin rebotar.', 'Bájalos con control hasta sentir un estiramiento cómodo.'],
      core: ['Coloca el cuerpo y el equipo de modo que puedas mantener el tronco estable.', 'Activa el abdomen y realiza el movimiento sin tirar del cuello ni arquear la espalda.', 'Vuelve lentamente al inicio y detente si pierdes la postura.'],
      fc: ['Mantén los codos cerca del torso y los hombros relajados.', 'Flexiona los codos sin balancear el tronco.', 'Baja la carga lentamente hasta casi extender los brazos.'],
      xc: ['Mantén los codos estables y los hombros relajados.', 'Extiende los codos moviendo solo los antebrazos.', 'Regresa lentamente sin abrir los codos.'],
      hom: ['Mantén una postura estable y una ligera flexión de codos.', 'Eleva o abre los brazos sin encoger los hombros.', 'Bájalos despacio y detén el recorrido si aparece molestia.'],
      enc: ['Colócate erguido con los brazos extendidos y la carga a los lados.', 'Eleva los hombros hacia las orejas sin girarlos.', 'Desciende lentamente y relaja el cuello.'],
    };
    const setup = {
      squat: 'Coloca la barra estable sobre la espalda y apoya ambos pies firmes.', goblet: 'Sostén una mancuerna frente al pecho y apoya ambos pies firmes.',
      bulg: 'Apoya el empeine trasero en un banco y adelanta el pie de trabajo.', bench: 'Acuéstate con los pies apoyados y la espalda estable.',
      legext: 'Siéntate y ajusta el rodillo sobre la parte baja de las piernas.', legpress: 'Apoya la espalda en el respaldo y coloca los pies sobre la plataforma.',
      hipthrust: 'Apoya la espalda alta en un banco y coloca la carga sobre la cadera.', deadlift: 'Acerca la barra a las piernas y toma un agarre firme.',
      plank: 'Apoya antebrazos y pies, alineando cabeza, tronco y piernas.', coper: 'Apoya el antebrazo y la pierna superior en un banco, manteniendo el cuerpo alineado.',
      pullup: 'Toma la barra con un agarre firme y deja los brazos extendidos.', pulldown: 'Ajusta el apoyo para los muslos y toma la barra por encima de la cabeza.',
      row_cable: 'Siéntate con el torso erguido, pies apoyados y brazos extendidos hacia el agarre.',
    };
    const guide = patterns[item.pat ?? item.pattern] ?? patterns.core;
    return [setup[item.exId ?? item.id] ?? guide[0], guide[1], guide[2]];
  }

  function formatDate(value, compact = false) {
    return new Date(`${value}T12:00:00`).toLocaleDateString('es-UY', compact ? { day: '2-digit', month: 'short' } : { day: 'numeric', month: 'long', year: 'numeric' });
  }
</script>

<div class="sheet-backdrop detail-backdrop" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
  <dialog bind:this={detailDialog} open class="picker-sheet exercise-detail" aria-modal="true" aria-labelledby="exercise-detail-title">
    <div class="sheet-grabber" role="button" tabindex="0" aria-label="Desliza hacia abajo o pulsa para cerrar" onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClose(); } }} onpointerdown={detailGesture.start} onpointermove={detailGesture.move} onpointerup={detailGesture.end} onpointercancel={detailGesture.cancel}></div>
    <header class="sheet-title"><span></span><h2 id="exercise-detail-title">{exercise.name}</h2><button bind:this={detailCloseButton} type="button" class="close-button" aria-label="Cerrar" onclick={onClose}>×</button></header>
    <p class="detail-muscle">Músculo primario: {primary}</p>
    {#if exercise.source === 'flow'}<p class="flow-source-label flow-name-language">Nombre e instrucciones originales · inglés</p>{/if}
    {#if exercise.flowMotion}
      <FlowExerciseAnimation {exercise} />
    {:else if !exercise.cardio}<div bind:this={demoHost} class="exercise-demo" class:demo-unavailable={motionLoaded && !motionAvailable} role="group" aria-label={`Demostración animada: ${exercise.name}`}>
      {#if !motionAvailable}<span class="demo-state" role="status" aria-live="polite">{#if !motionLoaded}<span class="inline-spinner" aria-hidden="true"></span>{/if}{motionLoaded ? (motion.id ? 'No se pudo cargar la demostración' : 'Sin demostración específica para este ejercicio') : 'Cargando demostración…'}</span>{/if}
    </div>
    {#if motionAvailable}<div class="motion-controls"><button type="button" class="secondary" aria-pressed={motionPlaying} onclick={toggleMotion}>{motionPlaying ? 'Pausar' : 'Reproducir'}</button></div>{/if}
    {#if motionAvailable && motion.approximate}<p class="muted">La animación muestra una variante cercana; el equipo o la ejecución pueden diferir.</p>{/if}{/if}
    <div class="detail-tabs" role="tablist" aria-label="Información del ejercicio">
      {#each [['stats', 'Estadísticas'], ['instructions', 'Instrucciones'], ['history', 'Historial']] as [id, label]}
        <button type="button" role="tab" data-tab-id={id} id={`exercise-tab-${id}`} aria-controls="exercise-detail-panel" aria-selected={tab === id} tabindex={tab === id ? 0 : -1} class:active-tab={tab === id} onkeydown={handleDetailTabKeydown} onclick={() => tab = id}>{label}</button>
      {/each}
    </div>
    <div id="exercise-detail-panel" class="exercise-detail-content" role="tabpanel" aria-labelledby={`exercise-tab-${tab}`} tabindex="0">
      {#if tab === 'stats'}
        <h3>Progreso</h3>
        {#if records.length}
          {#if exercise.cardio}<p>{stats.minutes} min · {stats.distance.toFixed(1)} km registrados</p>{:else}<p>{stats.volume.toLocaleString('es')} kg de volumen · {stats.reps} repeticiones · carga máxima {stats.maxLoad} kg</p>{/if}
          <div class="metric-picker" role="group" aria-label="Métrica del gráfico">{#each chartMetricOptions as [id, label]}<button type="button" class:active-tab={chartMetric === id} aria-pressed={chartMetric === id} onclick={() => chartMetric = id}>{label}</button>{/each}</div>
          <div class="exercise-chart" role="img" aria-label={`${chartMetricOptions.find(([id]) => id === chartMetric)?.[1]} por sesión`}>{#each chartValues as value, index}<div class="chart-column"><span style={`height:${Math.max(4, value / chartMax * 100)}%`}></span><small>{formatDate(chartRecords[index].date, true)}</small><small>{Number(value.toFixed(1)).toLocaleString('es')}</small></div>{/each}</div>
          {#if trend}<p class="muted">En las últimas sesiones, el registro queda {trend.label} respecto a la primera sesión de ese período ({trend.change > 0 ? '+' : ''}{trend.change.toFixed(1)} %). Es una comparación descriptiva, no una predicción de rendimiento.</p>{/if}
          {#if exercise.cardio}<h3>Mejores registros</h3><div class="record-list"><div><strong>Más minutos</strong><span>{stats.minutes} min</span></div><div><strong>Distancia acumulada</strong><span>{stats.distance.toFixed(1)} km</span></div></div>
          {:else}<h3>Récords personales</h3><div class="record-list"><div><strong>Mejor volumen{bestVolume ? ` · ${formatDate(bestVolume.date)}` : ''}</strong><span>{(bestVolume?.value ?? 0).toLocaleString('es')} kg·reps</span></div><div><strong>Mayor carga{bestLoad ? ` · ${formatDate(bestLoad.date)}` : ''}</strong><span>{bestLoad?.value ?? 0} kg</span></div></div>{/if}
          <div class="record-list">{#each records.slice(-5).reverse() as record}<div><strong>{formatDate(record.date)}</strong><span>{record.cardio ? `${record.log.reduce((sum, set) => sum + Number(set.minutes || 0), 0)} min` : `${record.log.filter((set) => !set.warm).reduce((sum, set) => sum + (Number(set.w) || 0) * (Number(set.r) || 0), 0).toLocaleString('es')} kg·reps`}</span></div>{/each}</div>
        {:else}<p class="muted">Todavía no hay registros de este ejercicio.</p>{/if}
        <h3>Detalles</h3><p>{EQUIPMENT_NAMES[exercise.eq] ?? exercise.eq} · {exercise.cardio ? 'Cardio' : exercise.type === 'comp' ? 'Compuesto' : 'Aislamiento'}{exercise.cardio ? '' : ` · ${PATTERN_NAMES[exercise.pat ?? exercise.pattern] ?? ''}`}</p>
      {:else if tab === 'instructions'}
        {#if exercise.instructionLanguage === 'en'}
          <p class="flow-source-label">Instrucciones originales · inglés</p>
          <ol>{#each instructions as instruction}<li>{instruction}</li>{/each}</ol>
          <p class="muted">Guía importada de Flow; confirma que el equipo y la técnica correspondan al ejercicio.</p>
        {:else}
          <h3>Preparación</h3><p>{instructions[0]}</p><h3>Ejecución</h3><ol>{#each instructions.slice(1) as instruction}<li>{instruction}</li>{/each}</ol>
        {/if}
        <h3>Detalles</h3><div class="record-list"><div><strong>Músculo primario</strong><span>{primary}</span></div>{#if secondary}<div><strong>Músculos secundarios</strong><span>{secondary}</span></div>{/if}<div><strong>Equipamiento</strong><span>{EQUIPMENT_NAMES[exercise.eq] ?? exercise.eq}</span></div><div><strong>Tipo de ejercicio</strong><span>{exercise.cardio ? 'Acondicionamiento cardiovascular' : `${exercise.type === 'comp' ? 'Compuesto' : 'Aislamiento'} · ${PATTERN_NAMES[exercise.pat ?? exercise.pattern] ?? 'fuerza'}`}</span></div></div>
        {#if !exercise.cardio && motion.approximate}<p class="muted">La animación representa una variante cercana. Comprueba el equipo y el recorrido indicados.</p>{/if}
        {#if secondary}<p class="muted">Músculos secundarios: {secondary}</p>{/if}
        <details class="muscle-map"><summary>Musculatura · vista informativa</summary>{@html renderMuscleMap(exercise)}</details>
      {:else}
        <h3>Historial</h3>
        {#each historyDays as day}<details class="exercise-history-day"><summary>{formatDate(day.date)} · {day.dayNames.join(', ') || 'Sesión libre'}</summary>{#each day.log as set, index}<p>{day.cardio ? `Intervalo ${index + 1} · ${set.minutes} min · ${set.distance || '—'} km · esfuerzo ${set.intensity}/10` : set.warm ? `Calentamiento ${index + 1} · ${set.r} reps · ${set.w || '—'} kg` : `Serie ${index + 1} · ${set.r} reps · ${set.w || '—'} kg`}</p>{/each}</details>
        {:else}<p class="muted">Aún no has registrado este ejercicio.</p>{/each}
      {/if}
    </div>
    {#if exercise.source === 'flow'}<p class="license-note"><a href="./licenses/flow-NOTICE.md" target="_blank" rel="noreferrer">Créditos, licencia y procedencia</a> · <a href="./licenses/flow-ARTWORK-LICENSE" target="_blank" rel="noreferrer">CC0 · ilustraciones</a></p>
    {:else if !exercise.cardio}<p class="license-note"><a href="https://polyformproject.org/licenses/noncommercial/1.0.0" target="_blank" rel="noreferrer">Créditos y licencia de las animaciones</a></p>{/if}
  </dialog>
</div>
