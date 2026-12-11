<script>
  import { getMotionInfo, renderExerciseMotion } from '../domain/exerciseMotion.js';

  let { exercise } = $props();
  let host = $state(null);
  let svg = $state('');
  const motion = $derived(getMotionInfo(exercise));
  const flowFrame = $derived(exercise.flowMotion?.frames?.[0] ?? '');

  $effect(() => {
    const id = motion.id;
    const title = exercise.name;
    svg = '';
    let active = true;
    let observer;
    const load = async () => {
      if (!active) return;
      try {
        const result = await renderExerciseMotion(id, title);
        if (active) svg = result.svg;
      } catch (error) {
        if (active) svg = '';
      }
    };
    if (!id || flowFrame) return () => { active = false; };
    if ('IntersectionObserver' in window && host) {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); load(); }
      }, { rootMargin: '80px' });
      observer.observe(host);
    } else load();
    return () => { active = false; observer?.disconnect(); };
  });
</script>

<span class="motion-thumbnail" class:has-motion={!!motion.id || !!flowFrame} bind:this={host} aria-hidden="true">
  {#if flowFrame}<img src={flowFrame} alt="" loading="lazy" decoding="async" />{:else if svg}{@html svg}{:else}<span class="motion-placeholder">{exercise.cardio ? '↗' : '＋'}</span>{/if}
</span>
