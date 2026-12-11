<script>
  import { onMount } from 'svelte';

  let { exercise } = $props();
  let sequencePosition = $state(0);
  let playing = $state(false);
  let loaded = $state(false);
  let failed = $state(false);
  let desiredPlayback = false;
  const frames = $derived(exercise.flowMotion?.frames ?? []);
  const sequence = $derived(exercise.flowMotion?.sequence ?? [0, 1, 2, 1]);
  const currentFrame = $derived(frames[sequence[sequencePosition]] ?? frames[0] ?? '');

  onMount(() => {
    let active = true;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    desiredPlayback = !prefersReducedMotion;
    const imageLoads = frames.map((src) => new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = src;
      if (image.complete) resolve(image.naturalWidth > 0);
    }));
    Promise.all(imageLoads).then((results) => {
      if (!active) return;
      loaded = results.every(Boolean);
      failed = !loaded;
      if (loaded) playing = desiredPlayback && !document.hidden;
    });
    const updateVisibility = () => { playing = desiredPlayback && !document.hidden && loaded; };
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  });

  $effect(() => {
    clearInterval(animationTimer);
    if (!playing) return;
    animationTimer = window.setInterval(() => {
      sequencePosition = (sequencePosition + 1) % sequence.length;
    }, Math.max(250, Number(exercise.flowMotion?.frameDurationMs) || 360));
    return () => clearInterval(animationTimer);
  });

  let animationTimer;

  function togglePlayback() {
    desiredPlayback = !playing;
    playing = desiredPlayback && loaded && !document.hidden;
  }
</script>

<div class="flow-motion-card" role="group" aria-label={`Demostración ilustrativa de ${exercise.name}`}>
  <div class="flow-motion-stage">
    {#if currentFrame && !failed}
      <img src={currentFrame} alt={`Secuencia ilustrativa del movimiento: ${exercise.name}`} decoding="async" />
    {:else if failed}
      <p role="status">No se pudo cargar esta demostración.</p>
    {:else}
      <span class="inline-spinner" role="status" aria-label="Cargando demostración"></span>
    {/if}
  </div>
  <div class="flow-motion-footer">
    <span>Demostración ilustrativa</span>
    <button type="button" class="secondary" disabled={!loaded} aria-pressed={playing} onclick={togglePlayback}>
      {playing ? 'Pausar' : 'Reproducir'}
    </button>
  </div>
</div>
