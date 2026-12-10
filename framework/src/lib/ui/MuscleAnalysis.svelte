<script>
  import { MUSCLE_NAMES } from '../domain/exercises.js';
  import { analyzeRoutine, routineObservations } from '../domain/routineAnalysis.js';
  import { renderMuscleMap } from '../domain/muscleMap.js';

  let { routine, profile } = $props();
  let selected = $state('pec');
  const analysis = $derived(analyzeRoutine(routine, profile));
  const stats = $derived(analysis.muscleStats[selected]);
  const sorted = $derived(Object.entries(analysis.muscleStats).sort((left, right) => right[1].effective - left[1].effective));
  const observations = $derived(routineObservations(routine, profile));
  const levels = $derived({ prim: Object.keys(analysis.muscleStats).filter((muscle) => analysis.muscleStats[muscle].level >= 2), sec: Object.keys(analysis.muscleStats).filter((muscle) => analysis.muscleStats[muscle].level === 1) });
</script>

<section class="progress-grid" aria-label="Análisis de trabajo muscular">
  <article class="progress-card"><p class="eyebrow">VOLUMEN PROGRAMADO</p><h2>Trabajo por grupo muscular</h2><p class="muted">Estimación semanal según tus días de rutina, series y repeticiones. El trabajo secundario cuenta como media serie efectiva.</p>
    <div class="muscle-analysis-map">{@html renderMuscleMap(levels)}</div>
    {#each sorted as [muscle, value]}
      <button type="button" class="muscle-analysis-row" class:selected={selected === muscle} aria-pressed={selected === muscle} onclick={() => selected = muscle}>
        <span>{MUSCLE_NAMES[muscle]}</span><strong>{value.effective.toFixed(1)}</strong><small>{value.level === 0 ? 'Sin trabajo' : value.level === 1 ? 'Bajo' : value.level === 2 ? 'Moderado' : value.level === 3 ? 'Alto' : 'Muy alto'}</small>
        <span class="muscle-analysis-bar"><i style={`width:${Math.min(100, value.effective / 20 * 100)}%`}></i></span>
      </button>
    {/each}
  </article>
  <article class="progress-card"><p class="eyebrow">DETALLE</p><h2>{MUSCLE_NAMES[selected]}</h2>
    <div class="progress-metrics"><div><strong>{stats.effective.toFixed(1)}</strong><span>series efectivas/sem.</span></div><div><strong>{stats.frequency.toFixed(1)}</strong><span>exposiciones/sem.</span></div></div>
    <p class="muted">{stats.direct.toFixed(1)} series directas · {stats.indirect.toFixed(1)} secundarias · máximo {stats.maxPerDay.toFixed(1)} series efectivas en un día.</p>
    <h3>Ejercicios que contribuyen</h3>
    {#each stats.byExercise as item}<div class="muscle-contribution"><span><strong>{item.name}</strong><small>{item.day} · {item.role}</small></span><span>{item.sets} series · {item.effective.toFixed(1)} efectivas</span></div>
    {:else}<p class="muted">Ningún ejercicio de fuerza de la rutina trabaja este grupo.</p>{/each}
    <h3>Observaciones de la rutina</h3>{#each observations.slice(0, 7) as observation}<p class="muscle-observation">{observation}</p>{/each}
    <small>Los umbrales son orientativos y no constituyen una evaluación médica. La rutina estima lo planificado; no sustituye las sesiones que registras.</small>
  </article>
</section>
