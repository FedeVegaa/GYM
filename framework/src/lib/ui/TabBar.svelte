<script>
  let { selected, onselect } = $props();
  const tabs = [
    { id: 'home', label: 'Inicio', path: 'M3 10.8 12 3l9 7.8V21h-6v-6h-6v6H3z' },
    { id: 'train', label: 'Entrenar', path: 'M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z M12 4v16 M4 8.5l8 4.5 8-4.5' },
    { id: 'progress', label: 'Progreso', path: 'M5 20V10 M12 20V4 M19 20v-7' },
    { id: 'body', label: 'Cuerpo', path: 'M12 3.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM7 12h10l1.5 4.5-3 1-1-2.5h-5l-1 2.5-3-1zM9 17.5 8 22m7-4.5 1 4.5' },
  ];
</script>

<nav class="tabbar" aria-label="Navegación principal">
  {#each tabs as tab}
    <button class:active={selected === tab.id} type="button" aria-current={selected === tab.id ? 'page' : undefined} onclick={() => onselect(tab.id)}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d={tab.path} /></svg>
      <small>{tab.label}</small>
    </button>
  {/each}
</nav>
