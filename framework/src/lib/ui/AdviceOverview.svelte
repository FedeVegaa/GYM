<script>
  import { estimateWorkoutDuration, formatAvailableMinutes } from '../domain/calculations.js';
  import { EQUIPMENT_NAMES, MUSCLE_NAMES } from '../domain/exercises.js';
  import { analyzeRoutine, buildRecommendations, routineObservations } from '../domain/routineAnalysis.js';

  let { state: appState, onNavigate, onApplyRecommendation } = $props();
  let feedback = $state('');
  const analysis = $derived(analyzeRoutine(appState.routine, appState.profile));
  const observations = $derived(routineObservations(appState.routine, appState.profile));
  const recommendations = $derived(buildRecommendations(appState.routine, appState.profile, appState.sessions ?? []));
  const days = $derived(appState.routine.days.map((day) => ({
    ...day,
    duration: estimateWorkoutDuration(day.ex, appState.profile),
    strengthSets: day.ex.filter((exercise) => !exercise.cardio).reduce((total, exercise) => total + (Number(exercise.sets) || 0), 0),
    cardioMinutes: day.ex.filter((exercise) => exercise.cardio).reduce((total, exercise) => total + (exercise.log ?? []).reduce((sum, interval) => sum + (Number(interval.minutes) || 0), 0), 0),
  })));
  const weeklySets = $derived(days.reduce((total, day) => total + day.strengthSets, 0));
  const weeklyCardio = $derived(days.reduce((total, day) => total + day.cardioMinutes, 0));
  const longestDay = $derived(days.reduce((longest, day) => day.duration.max > longest.duration.max ? day : longest, { name: '', duration: { min: 0, max: 0 } }));
  const recentSessions = $derived((appState.sessions ?? []).filter((session) => {
    const date = new Date(`${session.date}T12:00:00`), cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 28);
    return Number.isFinite(date.getTime()) && date >= cutoff;
  }));
  const timePreference = $derived(Number(appState.profile.sessionMinutes) || null);
  const activityLabel = $derived(({ sedentario: 'sedentaria', ligero: 'ligera', moderado: 'moderada', alto: 'alta' })[appState.profile.activity] ?? 'sin indicar');
  const sleepLabel = $derived(({ mala: 'baja', regular: 'regular', buena: 'buena' })[appState.profile.sleep] ?? 'sin indicar');
  const goalCopy = $derived(({
    hipertrofia: 'Revisamos cobertura muscular y distribución de series de fuerza según tu rutina.',
    fuerza: 'Priorizamos ejercicios compuestos y un reparto de cargas que puedas registrar sesión a sesión.',
    perdida: 'La rutina se centra en fuerza y cardio registrado; no estima cambios de peso ni reemplaza decisiones de alimentación.',
    recomposicion: 'La app no puede confirmar cambios de composición corporal. Aquí priorizamos una rutina sostenible, equilibrada y basada en lo que realmente registras.',
  })[appState.profile.goal] ?? 'Revisamos la distribución semanal y el tiempo estimado de tu rutina.');

  function recommendationTitle(recommendation) {
    if (recommendation.kind === 'add') return `Añadir ${recommendation.exercise.name}`;
    if (recommendation.kind === 'reduce') return `Revisar volumen de ${MUSCLE_NAMES[recommendation.muscle]?.toLowerCase() ?? 'este grupo'}`;
    return `Ajustar ${recommendation.exercise.name} para fuerza`;
  }

  function recommendationAction(recommendation) {
    return recommendation.kind === 'add' ? `Añadir a ${recommendation.dayName}` : 'Aplicar ajuste';
  }

  function apply(recommendation) {
    feedback = '';
    const result = onApplyRecommendation(recommendation);
    feedback = result?.ok ? `Actualizado: ${recommendation.dayName} · ${recommendation.impact}` : result?.message ?? 'No se pudo aplicar la sugerencia. Revisa la rutina actual e inténtalo de nuevo.';
  }
</script>

<section class="advice-overview" aria-label="Recomendaciones personalizadas">
  <article class="insight-card advice-context">
    <p class="eyebrow">TU OBJETIVO · {appState.profile.goal === 'recomposicion' ? 'RECOMPOSICIÓN CORPORAL' : appState.profile.goal?.toLocaleUpperCase('es') ?? 'GENERAL'}</p>
    <h2>{appState.routine.name || 'Tu rutina'}</h2>
    <p>{goalCopy}</p>
    <div class="advice-metrics">
      <div><strong>{days.length}<small>/{Number(appState.profile.days) || '—'}</small></strong><span>días creados / objetivo</span></div>
      <div><strong>{weeklySets}</strong><span>series de fuerza/sem.</span></div>
      <div><strong>{Math.round(weeklyCardio)}</strong><span>min cardio/sem.</span></div>
    </div>
    <p class="advice-context-note">Nivel: <strong>{appState.profile.exp || 'sin indicar'}</strong> · Actividad fuera del gym: <strong>{activityLabel}</strong> · Descanso: <strong>{sleepLabel}</strong> · Sesiones registradas en los últimos 28 días: <strong>{recentSessions.length}</strong> · Día más largo: <strong>{longestDay.duration.max ? `${longestDay.duration.min}–${longestDay.duration.max} min aprox.` : 'sin duración estimada'}</strong>{timePreference ? ` · tu límite: ${formatAvailableMinutes(timePreference)}` : ' · sin límite elegido; las propuestas agregan como máximo unos 12 min al día actual'}.</p>
    {#if !timePreference}<button type="button" class="secondary" onclick={() => onNavigate('body', 'datos')}>Definir tiempo por sesión</button>{/if}
  </article>

  {#if days.length}
    <article class="insight-card">
      <div class="advice-section-heading"><div><p class="eyebrow">DISTRIBUCIÓN REAL DEL PLAN</p><h2>Así queda tu semana</h2></div><button type="button" class="text-button" onclick={() => onNavigate('train', 'rutina')}>Editar rutina</button></div>
      <div class="advice-day-list">
        {#each days as day (day.id)}
          <div class="advice-day-row"><div><strong>{day.name}</strong><small>{day.ex.length} {day.ex.length === 1 ? 'ejercicio' : 'ejercicios'} · {day.strengthSets} series{day.cardioMinutes ? ` · ${Math.round(day.cardioMinutes)} min cardio` : ''}</small></div><span>{day.duration.max ? `${day.duration.min}–${day.duration.max} min` : '—'}</span></div>
        {/each}
      </div>
      <small>Es una horquilla orientativa según tu nivel, repeticiones, descansos, preparación, cambios de ejercicio y cardio. El tiempo real depende del ritmo y del gimnasio.</small>
    </article>
  {/if}

  {#if analysis.exercises.length}
    <article class="insight-card">
      <p class="eyebrow">PROPUESTAS QUE CABEN EN TU PLAN</p><h2>Qué podrías ajustar</h2>
      <p class="muted">Cada sugerencia considera el día, el equipo disponible, los ejercicios y series actuales, y el margen de tiempo. Revisa el cambio antes de incorporarlo.</p>
      {#each recommendations as recommendation (recommendation.id)}
        <div class="advice-recommendation">
          <div><span class="advice-tag">{recommendation.dayName} · {recommendation.kind === 'add' ? 'Añadir ejercicio' : recommendation.kind === 'reduce' ? 'Reducir una serie' : 'Ajuste de repeticiones'}</span><strong>{recommendationTitle(recommendation)}</strong><p>{recommendation.reason}</p><p class="advice-impact">{recommendation.impact}</p></div>
          <button type="button" class="secondary" aria-label={`${recommendationAction(recommendation)}: ${recommendation.exercise.name}`} onclick={() => apply(recommendation)}>{recommendationAction(recommendation)}</button>
        </div>
      {:else}
        <p class="advice-empty">No encontramos un cambio que mejore la cobertura y que además respete los límites actuales de tus días. Puedes editar la rutina manualmente si quieres probar otra distribución.</p>
        <button type="button" class="secondary" onclick={() => onNavigate('train', 'rutina')}>Revisar rutina</button>
      {/each}
      {#if feedback}<p class="feedback" role="status" aria-live="polite">{feedback}</p>{/if}
      <small>Las señales describen el plan y los registros que guardaste. No consideran lesiones ni sustituyen una indicación profesional.</small>
    </article>
    <article class="insight-card">
      <h2>Señales de tu rutina</h2>
      {#each observations.slice(0, 4) as observation}<p class="advice-observation">{observation}</p>{/each}
      {#if !appState.sessions?.length}<p class="muted">Todavía no hay sesiones registradas: estas señales se refieren a lo planificado, no a lo que ya hiciste.</p>{/if}
      <button type="button" class="secondary" onclick={() => onNavigate('progress', 'musculos')}>Ver series por músculo</button>
    </article>
  {:else}
    <article class="insight-card"><h2>Completa tu rutina</h2><p>Añade ejercicios para revisar cómo se distribuye el trabajo entre grupos musculares y cuánto tiempo requiere cada día.</p><button type="button" class="secondary" onclick={() => onNavigate('train', 'rutina')}>Crear o editar rutina</button></article>
  {/if}
</section>
