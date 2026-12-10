<script>
  let { selected, options, label, onselect } = $props();
</script>

<div class="segment-tabs" role="group" aria-label={label}>
  {#each options as option}
    <button type="button" aria-pressed={selected === option.id} class:segment-active={selected === option.id} onclick={() => onselect(option.id)}>{option.label}</button>
  {/each}
</div>
