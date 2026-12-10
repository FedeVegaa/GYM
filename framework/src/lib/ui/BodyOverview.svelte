<script>
  import { MUSCLE_NAMES } from '../domain/exercises.js';
  import { renderMuscleMap } from '../domain/muscleMap.js';

  let { state } = $props();
  const primary = $derived([...new Set(state.routine.days.flatMap((day) => day.ex.filter((exercise) => !exercise.cardio).flatMap((exercise) => exercise.prim ?? [])))]);
  const secondary = $derived([...new Set(state.routine.days.flatMap((day) => day.ex.filter((exercise) => !exercise.cardio).flatMap((exercise) => exercise.sec ?? [])))].filter((muscle) => !primary.includes(muscle)));
  const recent = $derived(state.sessions.filter((session) => session.items.some((exercise) => !exercise.cardio && (exercise.prim ?? []).length)).length);
</script>

<section class="body-overview" aria-labelledby="body-overview-title">
  <h2 id="body-overview-title">Mapa muscular</h2>
  <p class="muted">Grupos principales y secundarios de los ejercicios incluidos en tu rutina.</p>
  {@html renderMuscleMap({ prim: primary, sec: secondary })}
  {#if primary.length}
    <p class="body-muscle-summary"><strong>Principales:</strong> {primary.map((key) => MUSCLE_NAMES[key] ?? key).join(', ')}</p>
    {#if secondary.length}<p class="body-muscle-summary"><strong>Secundarios:</strong> {secondary.map((key) => MUSCLE_NAMES[key] ?? key).join(', ')}</p>{/if}
  {:else}
    <p class="muted">Añade ejercicios a tu rutina para ver qué grupos musculares trabaja.</p>
  {/if}
  <p class="body-muscle-summary">Sesiones con ejercicios de fuerza registradas: {recent}</p>
</section>
