<script>
  import { MUSCLE_NAMES } from '../domain/exercises.js';
  import { workoutTonnage } from '../domain/calculations.js';
  import { renderMuscleMap } from '../domain/muscleMap.js';

  let { sessions } = $props();
  let period = $state(7);
  const today = $derived(new Date());
  const start = $derived(shiftDate(today, -(period - 1)));
  const previousStart = $derived(shiftDate(today, -period * 2 + 1));
  const previousEnd = $derived(shiftDate(today, -period));
  const todayKey = $derived(dateKey(today));
  const startKey = $derived(dateKey(start));
  const previousStartKey = $derived(dateKey(previousStart));
  const previousEndKey = $derived(dateKey(previousEnd));
  const current = $derived(sessions.filter((session) => session.date >= startKey && session.date <= todayKey));
  const previous = $derived(sessions.filter((session) => session.date >= previousStartKey && session.date <= previousEndKey));
  const currentTotals = $derived(summarize(current));
  const previousTotals = $derived(summarize(previous));
  const muscleStats = $derived(analyze(current, period));
  const sortedMuscles = $derived(Object.entries(muscleStats).sort((left, right) => right[1].effective - left[1].effective));
  const touchedRecent = $derived.by(() => {
    const cutoff = dateKey(shiftDate(today, -1));
    return [...new Set(sessions.filter((session) => session.date >= cutoff && session.date <= todayKey).flatMap((session) => session.items.filter((item) => !item.cardio).flatMap((item) => item.prim ?? [])))];
  });
  const weeklyBars = $derived.by(() => Array.from({ length: 12 }, (_, index) => {
    const currentMonday = shiftDate(today, -((today.getDay() + 6) % 7));
    const weekStart = shiftDate(currentMonday, -((11 - index) * 7));
    const weekEnd = shiftDate(weekStart, 6);
    const weekSessions = sessions.filter((session) => session.date >= dateKey(weekStart) && session.date <= dateKey(weekEnd) && session.date <= todayKey);
    return { label: weekStart.toLocaleDateString('es-UY', { day: '2-digit', month: 'short' }), count: weekSessions.length };
  }));
  const maxWeeklySessions = $derived(Math.max(1, ...weeklyBars.map((week) => week.count)));

  function shiftDate(value, offset) {
    const next = new Date(value.getFullYear(), value.getMonth(), value.getDate());
    next.setDate(next.getDate() + offset);
    return next;
  }

  function dateKey(value) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }

  function summarize(records) {
    return records.reduce((total, session) => {
      for (const item of session.items ?? []) {
        if (item.cardio) {
          total.cardioMinutes += (item.log ?? []).reduce((sum, interval) => sum + (Number(interval.minutes) || 0), 0);
          total.distance += (item.log ?? []).reduce((sum, interval) => sum + (Number(interval.distance) || 0), 0);
        } else {
          const sets = (item.log ?? []).filter((set) => !set.warm);
          total.sets += sets.length;
          total.reps += sets.reduce((sum, set) => sum + (Number(set.r) || 0), 0);
          total.tonnage += workoutTonnage(sets);
        }
      }
      return total;
    }, { sets: 0, reps: 0, tonnage: 0, cardioMinutes: 0, distance: 0 });
  }

  function analyze(records, days) {
    const weeklyScale = 7 / days;
    const result = Object.fromEntries(Object.keys(MUSCLE_NAMES).map((key) => [key, { direct: 0, indirect: 0, effective: 0 }]));
    for (const session of records) {
      const perSession = new Set();
      for (const item of session.items ?? []) {
        if (item.cardio) continue;
        for (const set of (item.log ?? []).filter((entry) => !entry.warm)) {
          const reps = Number(set.r) || 0;
          const factor = reps < 1 ? 0 : reps < 5 ? 0.6 : reps <= 30 ? 1 : 0.5;
          for (const muscle of Object.keys(result)) {
            const primary = (item.prim ?? []).includes(muscle);
            const secondary = !primary && (item.sec ?? []).includes(muscle);
            if (!primary && !secondary) continue;
            const credit = factor * (primary ? 1 : 0.5);
            result[muscle][primary ? 'direct' : 'indirect'] += 1;
            result[muscle].effective += credit;
            if (credit >= 1) perSession.add(muscle);
          }
        }
      }
      for (const muscle of perSession) result[muscle].frequency = (result[muscle].frequency || 0) + 1;
    }
    for (const muscle of Object.values(result)) {
      muscle.direct = Math.round(muscle.direct * weeklyScale * 10) / 10;
      muscle.indirect = Math.round(muscle.indirect * weeklyScale * 10) / 10;
      muscle.effective = Math.round(muscle.effective * weeklyScale * 10) / 10;
      muscle.frequency = Math.round((muscle.frequency || 0) * weeklyScale * 10) / 10;
    }
    return result;
  }

  function difference(value, prior) {
    if (!prior) return value > 0 ? `+${Math.round(value)} vs. 0 anterior` : '0 en ambos períodos';
    const delta = Math.round(value - prior);
    return `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${delta} vs. período anterior`;
  }
</script>

<section class="progress-grid" aria-label="Actividad registrada">
  <article class="progress-card"><p class="eyebrow">ACTIVIDAD REGISTRADA</p><h2>Lo que hiciste</h2><p class="muted">Elige un período. Las semanas de actividad se cuentan de lunes a domingo.</p>
    <div class="activity-period" role="group" aria-label="Período de actividad">{#each [7, 14, 28, 90] as days}<button type="button" class:active={period === days} aria-pressed={period === days} onclick={() => period = days}>{days} días</button>{/each}</div>
    <div class="activity-metrics"><div><strong>{current.length}</strong><span>sesiones</span><small>{difference(current.length, previous.length)}</small></div><div><strong>{currentTotals.sets}</strong><span>series</span><small>{difference(currentTotals.sets, previousTotals.sets)}</small></div><div><strong>{currentTotals.reps}</strong><span>repeticiones</span><small>{difference(currentTotals.reps, previousTotals.reps)}</small></div><div><strong>{Math.round(currentTotals.tonnage).toLocaleString('es')}</strong><span>kg·reps</span><small>{difference(currentTotals.tonnage, previousTotals.tonnage)}</small></div></div>
    <p class="muted">Tonelaje externo = kg × repeticiones de las series guardadas. No mide técnica ni compara cargas de máquinas diferentes. Cardio: {Math.round(currentTotals.cardioMinutes)} min · {currentTotals.distance.toFixed(1)} km.</p>
  </article>
  <article class="progress-card"><p class="eyebrow">FRECUENCIA</p><h2>Sesiones por semana</h2><div class="weekly-activity-chart" role="img" aria-label="Sesiones registradas por semana en las últimas doce semanas">{#each weeklyBars as week}<div><span style={`height:${Math.max(5, week.count / maxWeeklySessions * 100)}%`}></span><small>{week.label}</small></div>{/each}</div></article>
  <article class="progress-card"><p class="eyebrow">VOLUMEN DEL PERÍODO</p><h2>Mapa de trabajo muscular</h2><p class="muted">Series registradas en el período seleccionado, convertidas a una media semanal orientativa. El color indica grupos trabajados, no recuperación.</p>{@html renderMuscleMap({ prim: sortedMuscles.filter(([, value]) => value.effective >= 5).map(([key]) => key), sec: sortedMuscles.filter(([, value]) => value.effective > 0 && value.effective < 5).map(([key]) => key) })}
    {#each sortedMuscles.slice(0, 8) as [muscle, value]}<div class="activity-muscle-row"><span>{MUSCLE_NAMES[muscle]}</span><span>{value.effective.toFixed(1)} series efectivas/sem.</span></div>{/each}
  </article>
  <article class="progress-card"><p class="eyebrow">REGISTRO RECIENTE</p><h2>Entrenado hoy o ayer</h2>{#if touchedRecent.length}<p>{touchedRecent.map((muscle) => MUSCLE_NAMES[muscle] ?? muscle).join(', ')}</p>{:else}<p class="muted">No hay sesiones con ejercicios de fuerza en esos días.</p>{/if}<small>Solo indica los grupos principales que aparecen en lo que registraste. No mide fatiga ni recuperación.</small></article>
</section>
