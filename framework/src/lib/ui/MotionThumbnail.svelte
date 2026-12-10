<script>
  import { getMotionInfo, renderExerciseMotion } from '../domain/exerciseMotion.js';

  let { exercise } = $props();
  let host = $state(null);
  let svg = $state('');
  const motion = $derived(getMotionInfo(exercise));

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
    if (!id) return () => { active = false; };
    if ('IntersectionObserver' in window && host) {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); load(); }
      }, { rootMargin: '80px' });
      observer.observe(host);
    } else load();
    return () => { active = false; observer?.disconnect(); };
  });
</script>

<span class="motion-thumbnail" class:has-motion={!!motion.id} bind:this={host} aria-hidden="true">
  {#if svg}{@html svg}{:else}<span class="motion-placeholder">{exercise.cardio ? '↗' : '＋'}</span>{/if}
</span>
