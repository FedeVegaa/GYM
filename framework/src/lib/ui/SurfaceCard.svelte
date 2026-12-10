<script>
  let { title = '', subtitle = '', children } = $props();
</script>

<section class="card">
  {#if title}<h2>{title}</h2>{/if}
  {#if subtitle}<p class="muted">{subtitle}</p>{/if}
  {@render children?.()}
</section>
