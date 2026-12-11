<script>
  import { mondayWeekEnd, mondayWeekStart, workoutTonnage } from '../domain/calculations.js';
  import { analyzeRoutine, buildRecommendations, scoreRoutine } from '../domain/routineAnalysis.js';
  import MuscleAnalysis from './MuscleAnalysis.svelte';
  import ActivityOverview from './ActivityOverview.svelte';
  import ExerciseDetailSheet from './ExerciseDetailSheet.svelte';
  import MotionThumbnail from './MotionThumbnail.svelte';
  import SelectSheet from './SelectSheet.svelte';

  let { state: appState, section = 'resumen', onEditSession, onDeleteSession, onRestoreRoutine, onDeleteRoutineVersion, onNavigate } = $props();
  let adherence = $state(80);
  let horizon = $state(8);
  let activeExercise = $state(null);

  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  const weekStart = $derived(mondayWeekStart());
  const weekKey = $derived(dateKey(weekStart));
  const weekEnd = $derived(mondayWeekEnd());
  const weekEndKey = $derived(dateKey(new Date(weekEnd.getFullYear(), weekEnd.getMonth(), weekEnd.getDate() + 1)));
  const sessions = $derived(appState.sessions ?? []);
  const thisWeek = $derived(sessions.filter((session) => session.date >= weekKey && session.date < weekEndKey));
  const previousWeekStart = $derived(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 7));
  const previousWeekKey = $derived(dateKey(previousWeekStart));
  const previousWeek = $derived(sessions.filter((session) => session.date >= previousWeekKey && session.date < weekKey));
  const weekStats = $derived(summarize(thisWeek));
  const analysis = $derived(analyzeRoutine(appState.routine, appState.profile));
  const routineScore = $derived(scoreRoutine(analysis, appState.profile, appState.sessions ?? []));
  const recommendations = $derived(buildRecommendations(appState.routine, appState.profile, appState.sessions ?? []));
  const volumeAdditions = $derived(recommendations.filter((item) => item.kind === 'add'));
  const previousStats = $derived(summarize(previousWeek));
  const allStats = $derived(summarize(sessions));
  const exerciseStats = $derived.by(() => {
    const records = new Map();
    for (const session of sessions) for (const item of session.items ?? []) {
      const key = item.exId || item.name;
      const current = records.get(key) ?? { name: item.name, cardio: Boolean(item.cardio), sessions: 0, sessionIds: [], sets: 0, reps: 0, tonnage: 0, minutes: 0, distance: 0, exercise: item };
      if (!current.sessionIds.includes(session.id)) current.sessionIds.push(session.id);
      current.sessions = current.sessionIds.length;
      if (item.cardio) {
        current.minutes += (item.log ?? []).reduce((sum, interval) => sum + (Number(interval.minutes) || 0), 0);
        current.distance += (item.log ?? []).reduce((sum, interval) => sum + (Number(interval.distance) || 0), 0);
      } else {
        current.sets += (item.log ?? []).filter((set) => !set.warm).length;
        current.reps += (item.log ?? []).filter((set) => !set.warm).reduce((sum, set) => sum + (Number(set.r) || 0), 0);
        current.tonnage += workoutTonnage(item.log ?? []);
      }
      records.set(key, current);
    }
    return [...records.values()].map(({ sessionIds, ...item }) => item).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  });
  const recentFirst = $derived([...sessions].sort((a, b) => b.date.localeCompare(a.date)));
  const plannedSessions = $derived(Math.min(Number(appState.profile.days) || appState.routine.days.length, appState.routine.days.length));
  const expectedSessions = $derived(Math.round(plannedSessions * horizon * adherence / 100));
  const plannedSetsPerWeek = $derived(appState.routine.days.reduce((total, day) => total + day.ex.reduce((sum, exercise) => sum + (exercise.cardio ? 0 : Number(exercise.sets) || 0), 0), 0));
  const plannedCardioPerWeek = $derived(appState.routine.days.reduce((total, day) => total + day.ex.reduce((sum, exercise) => sum + (exercise.cardio ? (exercise.log ?? []).reduce((minutes, interval) => minutes + (Number(interval.minutes) || 0), 0) : 0), 0), 0));
  const plannedSetProjection = $derived(Math.round(plannedSetsPerWeek * horizon * adherence / 100));
  const plannedCardioProjection = $derived(Math.round(plannedCardioPerWeek * horizon * adherence / 100));
  const goalLabels = { hipertrofia: 'ganar músculo', fuerza: 'mejorar fuerza', perdida: 'reducir peso', recomposicion: 'mejorar composición corporal' };
  const goalGuidance = {
    hipertrofia: 'Puedes comparar carga, repeticiones y volumen por ejercicio; el tonelaje no mide técnica ni esfuerzo.',
    fuerza: 'Compara la carga y las repeticiones del mismo ejercicio entre sesiones para revisar cómo cambia tu registro.',
    perdida: 'El resumen separa fuerza y cardio. No estima cambios físicos ni necesita mediciones corporales.',
    recomposicion: 'El resumen separa fuerza y cardio, y se basa en lo que registras; no estima cambios físicos.',
  };
  const sessionOrder = $derived(appState.routine.days.map((day) => day.name));
  const lastRoutineSession = $derived([...thisWeek].sort((a, b) => b.date.localeCompare(a.date)).find((session) => session.dayName && sessionOrder.includes(session.dayName)) ?? null);
  const nextDay = $derived(sessionOrder.length ? sessionOrder[(Math.max(0, sessionOrder.indexOf(lastRoutineSession?.dayName ?? '')) + 1) % sessionOrder.length] : '');
  const untrainedGroups = $derived(Object.entries({ pec: 'pecho', lats: 'espalda', quads: 'cuádriceps', hams: 'isquiotibiales', glutes: 'glúteos', delt: 'hombros' })
    .filter(([key]) => appState.routine.days.some((day) => day.ex.some((exercise) => !exercise.cardio && (exercise.prim ?? []).includes(key))) && !thisWeek.some((session) => (session.items ?? []).some((exercise) => !exercise.cardio && (exercise.prim ?? []).includes(key))))
    .map(([, label]) => label));
  const decision = $derived(sessions.length === 0
    ? { title: 'Registra una sesión real', body: `Tu rutina está preparada para ${goalLabels[appState.profile.goal] ?? 'tu objetivo'}. Al anotar la primera sesión, el progreso empezará a usar tus propios datos.`, action: 'Registrar sesión' }
    : thisWeek.length === 0
      ? { title: 'Aún no hay sesiones esta semana', body: `Tu próximo día guardado es ${nextDay}. Puedes registrar cualquier día, también una sesión libre.`, action: 'Registrar sesión' }
      : thisWeek.length < plannedSessions
      ? { title: `${thisWeek.length} de ${plannedSessions} sesiones esta semana`, body: `Tu siguiente día guardado es ${nextDay}. Si te viene bien, puedes seguir el orden; no hace falta compensar los días que no entrenaste.`, action: 'Ver rutina' }
      : { title: 'Ya registraste tu plan semanal', body: `Anotaste ${thisWeek.length} sesiones de las ${plannedSessions} previstas. Mantén el registro que te resulte sostenible.`, action: 'Ver historial' });

  function runDecisionAction() {
    if (decision.action === 'Ver historial') {
      onNavigate('progress', 'registros');
      return;
    }
    onNavigate(decision.action === 'Ver rutina' ? 'train' : 'train', decision.action === 'Ver rutina' ? 'rutina' : 'registrar');
  }

  function removeSession(session) {
    if (!window.confirm(`¿Eliminar la sesión del ${session.date}? Esta acción no se puede deshacer.`)) return;
    onDeleteSession(session.id);
  }

  function removeRoutineVersion(id) {
    if (!window.confirm('¿Eliminar esta versión guardada de la rutina?')) return;
    onDeleteRoutineVersion(id);
  }

  function summarizeRoutineVersion(version) {
    const previous = analyzeRoutine(version.routine, appState.profile);
    const previousScore = scoreRoutine(previous, appState.profile, appState.sessions ?? []);
    return { effectiveSets: previous.effectiveSets, score: previousScore.total, scoreDelta: previousScore.total - routineScore.total };
  }

  function summarize(records) {
    return records.reduce((totals, session) => {
      const sessionStats = (session.items ?? []).reduce((stats, item) => {
        if (item.cardio) {
          return { ...stats, cardioMinutes: stats.cardioMinutes + (item.log ?? []).reduce((sum, set) => sum + (Number(set.minutes) || 0), 0), distance: stats.distance + (item.log ?? []).reduce((sum, set) => sum + (Number(set.distance) || 0), 0) };
        }
        return { ...stats, tonnage: stats.tonnage + workoutTonnage(item.log ?? []), sets: stats.sets + (item.log ?? []).filter((set) => !set.warm).length };
      }, { tonnage: 0, sets: 0, cardioMinutes: 0, distance: 0 });
      return { tonnage: totals.tonnage + sessionStats.tonnage, sets: totals.sets + sessionStats.sets, cardioMinutes: totals.cardioMinutes + sessionStats.cardioMinutes, distance: totals.distance + sessionStats.distance };
    }, { tonnage: 0, sets: 0, cardioMinutes: 0, distance: 0 });
  }
</script>

{#if section === 'resumen'}
<section class="progress-grid" aria-label="Resumen de progreso">
  <article class="progress-card decision-card">
    <p class="eyebrow">A PARTIR DE TU RUTINA Y TUS SESIONES</p>
    <h2>{decision.title}</h2>
    <p>{decision.body}</p>
    {#if goalGuidance[appState.profile.goal]}<p class="goal-context">{goalGuidance[appState.profile.goal]}</p>{/if}
    {#if thisWeek.length && untrainedGroups.length}<p class="muted">No veo sesiones de esta semana con trabajo principal registrado para {untrainedGroups.slice(0, 3).join(', ')}{untrainedGroups.length > 3 ? ' y otros grupos de tu rutina' : ''}.</p>{/if}
    <button type="button" class="secondary" onclick={runDecisionAction}>{decision.action}</button>
  </article>
  <article class="progress-card routine-quality-card"><p class="eyebrow">ANÁLISIS DE TU RUTINA</p><h2>Equilibrio del plan · {routineScore.total}/100</h2>
    <p class="muted">Puntuación orientativa calculada a partir de cobertura muscular, equilibrio, frecuencia, volumen, objetivo y viabilidad. No es una evaluación médica.</p>
    <div class="routine-score-grid">{#each routineScore.categories as category}<details><summary><span>{category.name}</span><strong>{category.score}/{category.max}</strong></summary><p>{category.detail}</p></details>{/each}</div>
    <button type="button" class="secondary" onclick={() => onNavigate('progress', 'musculos')}>Ver análisis muscular</button>
  </article>
  <article class="progress-card weekly-card">
    <p class="eyebrow">LUNES A DOMINGO</p>
    <h2>Esta semana</h2>
    <div class="progress-metrics"><div><strong>{thisWeek.length}</strong><span>sesiones</span></div><div><strong>{Math.round(weekStats.tonnage).toLocaleString('es')}</strong><span>kg de tonelaje</span></div></div>
    <p class="muted">{weekStats.sets} series de fuerza · {Math.round(weekStats.cardioMinutes)} min de cardio · {weekStats.distance.toFixed(1)} km</p>
  </article>
  <article class="progress-card planning-card">
    <p class="eyebrow">PLANIFICACIÓN ORIENTATIVA</p><h2>Una referencia para tu rutina</h2>
    <p class="muted">Calcula cuántas sesiones, series y minutos de cardio acumularías si mantienes tu plan.</p>
    <details><summary>Ajustar período y constancia</summary>
      <SelectSheet label="Período" bind:value={horizon} options={[4, 8, 12, 24, 52].map((weeks) => ({ value: weeks, label: `${weeks} semanas` }))} />
      <label>Sesiones que esperas cumplir · {adherence}%<input type="range" min="30" max="100" step="5" bind:value={adherence} /></label>
      <div class="progress-metrics"><div><strong>{expectedSessions}</strong><span>sesiones posibles</span></div><div><strong>{plannedSetProjection}</strong><span>series de fuerza</span></div></div>
      <p class="muted">Además: {plannedCardioProjection} min de cardio según los intervalos que configuraste.</p>
      <small>Base: {plannedSessions} días por semana · {plannedSetsPerWeek} series y {plannedCardioPerWeek} min de cardio en la rutina semanal. No estima cambios físicos.</small>
    </details>
  </article>
  {#if thisWeek.length && previousWeek.length}
    <article class="progress-card"><h2>Comparación</h2><p class="muted">Tonelaje esta semana: {Math.round(weekStats.tonnage).toLocaleString('es')} kg</p><p class="muted">Semana anterior: {Math.round(previousStats.tonnage).toLocaleString('es')} kg</p><small>Es solo una comparación de registros. Un valor menor no implica por sí mismo una pérdida de progreso.</small></article>
  {/if}
  <article class="progress-card"><h2>Desde el inicio</h2><div class="progress-metrics"><div><strong>{sessions.length}</strong><span>sesiones</span></div><div><strong>{Math.round(allStats.tonnage).toLocaleString('es')}</strong><span>kg de tonelaje</span></div></div><p class="muted">{allStats.sets} series de fuerza · {Math.round(allStats.cardioMinutes)} min de cardio · {allStats.distance.toFixed(1)} km</p></article>
 </section>
{:else if section === 'actividad'}
  <ActivityOverview sessions={appState.sessions ?? []} />
{:else if section === 'musculos'}
  <MuscleAnalysis routine={appState.routine} profile={appState.profile} />
{:else if section === 'planificacion'}
  <section class="progress-grid" aria-label="Planificación de entrenamiento"><article class="progress-card"><p class="eyebrow">ESCENARIO DE ENTRENAMIENTO</p><h2>Qué acumula tu plan</h2><p class="muted">Proyecta sesiones, series y cardio a partir de la rutina actual y de la constancia que elijas. No estima cambios corporales.</p>
    <SelectSheet label="Período" bind:value={horizon} options={[4, 8, 12, 24, 52].map((weeks) => ({ value: weeks, label: `${weeks} semanas` }))} />
    <label>Sesiones previstas que cumplirías · {adherence}%<input type="range" min="30" max="100" step="5" bind:value={adherence} /></label>
    <div class="progress-metrics"><div><strong>{expectedSessions}</strong><span>sesiones</span></div><div><strong>{plannedSetProjection}</strong><span>series de fuerza</span></div><div><strong>{plannedCardioProjection}</strong><span>min de cardio</span></div></div>
    <small>Base semanal: {plannedSessions} días · {plannedSetsPerWeek} series de fuerza · {plannedCardioPerWeek} min de cardio. Es una proyección de planificación, no una predicción de resultados.</small>
  </article><article class="progress-card"><p class="eyebrow">CAMBIOS RECOMENDADOS</p><h2>Si aplicas los ajustes sugeridos</h2>{#if recommendations.length}{#if volumeAdditions.length}<p>Las propuestas de cobertura añadirían hasta {Math.round(volumeAdditions.reduce((sum, item) => sum + item.sets, 0) * horizon * adherence / 100)} series de fuerza durante el período, distribuidas en los días que aparecen en Consejos.</p>{:else}<p>Las propuestas actuales ajustan la rutina sin sumar ejercicios ni series.</p>{/if}<button type="button" class="secondary" onclick={() => onNavigate('body', 'consejos')}>Revisar recomendaciones</button>{:else}<p class="muted">No hay una propuesta compatible con el equipo, el historial reciente y el tiempo de tus días.</p>{/if}</article></section>
{:else if section === 'versiones'}
  <section class="progress-grid" aria-label="Versiones guardadas de la rutina"><article class="progress-card"><h2>Historial de rutinas</h2><p class="muted">Cada versión guarda una copia independiente de los días y ejercicios de la rutina.</p>
    {#each [...(appState.versions ?? [])].reverse() as version (version.id)}{@const summary = summarizeRoutineVersion(version)}<article class="routine-version"><div><strong>{version.name}</strong><small>{version.date} · {version.routine?.days?.length ?? 0} días · {(version.routine?.days ?? []).reduce((sum, day) => sum + day.ex.length, 0)} ejercicios · {summary.effectiveSets.toFixed(1)} series efectivas/semana · puntuación {summary.score}/100 ({summary.scoreDelta > 0 ? '+' : ''}{summary.scoreDelta} frente a la actual)</small></div><button type="button" class="secondary" onclick={() => onRestoreRoutine(version)}>Restaurar</button><button type="button" class="remove-link" aria-label={`Eliminar versión ${version.name}`} onclick={() => removeRoutineVersion(version.id)}>Eliminar</button></article>
    {:else}<p class="muted">Aún no guardaste versiones. Puedes crear una desde Entrenar → Rutina.</p>{/each}
  </article></section>
{:else if section === 'ejercicios'}
  <section class="progress-grid" aria-label="Progreso por ejercicio"><article class="progress-card"><h2>Ejercicios registrados</h2><p class="muted">Totales calculados únicamente a partir de tus sesiones guardadas.</p>
    {#each exerciseStats as item (item.exercise.exId || item.name)}<button type="button" class="exercise-progress-row" onclick={() => activeExercise = item.exercise}><div><strong>{item.name}</strong><small>{item.sessions} {item.sessions === 1 ? 'sesión' : 'sesiones'} · Ver historial y estadísticas</small></div><span>{item.cardio ? `${Math.round(item.minutes)} min · ${item.distance.toFixed(1)} km` : `${item.sets} series · ${item.reps} reps · ${Math.round(item.tonnage).toLocaleString('es')} kg·reps`}</span><span aria-hidden="true">›</span></button>
    {:else}<p class="muted">Cuando guardes una sesión, verás aquí el progreso de cada ejercicio.</p>{/each}
  </article></section>
{:else}
  <section class="progress-grid" aria-label="Historial de sesiones"><article class="progress-card"><h2>Sesiones registradas</h2>
    {#each recentFirst as session (session.id)}
      <details class="history-entry">
        <summary><span><strong>{session.dayName || 'Sesión libre'}</strong><small>{session.date} · {(session.items ?? []).length} ejercicios</small></span></summary>
        <div class="history-detail">
          {#each session.items ?? [] as item}<div class="history-exercise"><button type="button" class="exercise-thumb-button" aria-label={`Ver demostración de ${item.name}`} onclick={() => activeExercise = item}><MotionThumbnail exercise={item} /></button><div class="history-exercise-copy"><strong>{item.name}</strong><span>{item.cardio ? `${(item.log ?? []).reduce((sum, set) => sum + Number(set.minutes || 0), 0)} min` : `${(item.log ?? []).length} series · ${(item.log ?? []).reduce((sum, set) => sum + Number(set.r || 0), 0)} repeticiones`}</span></div><button type="button" class="history-exercise-open" aria-label={`Abrir detalles de ${item.name}`} onclick={() => activeExercise = item}>›</button></div>{/each}
          <div class="routine-actions"><button type="button" class="text-button" onclick={() => onEditSession(session)}>Editar sesión</button><button type="button" class="remove-link" onclick={() => removeSession(session)}>Eliminar</button></div>
        </div>
      </details>
    {:else}<p class="muted">Todavía no tienes sesiones registradas.</p>{/each}
  </article></section>
{/if}
{#if activeExercise}<ExerciseDetailSheet exercise={activeExercise} sessions={appState.sessions ?? []} onClose={() => activeExercise = null} />{/if}
