<script>
  import { tick } from 'svelte';

  let { label, value = $bindable(), options = [], hint = '', disabled = false, compact = false, onselect = () => {}, onopen = () => {} } = $props();
  let open = $state(false);
  let trigger = $state(null);
  let dialog = $state(null);
  let optionQuery = $state('');

  const selected = $derived(options.find((option) => String(option.value) === String(value)) ?? options[0]);
  const searchable = $derived(options.length > 40);
  const visibleOptions = $derived.by(() => {
    const search = optionQuery.trim().toLocaleLowerCase('es');
    const matches = search ? options.filter((option) => `${option.label} ${option.description ?? ''}`.toLocaleLowerCase('es').includes(search)) : options;
    const selectedOption = matches.find((option) => String(option.value) === String(value));
    const limited = matches.slice(0, 60);
    return selectedOption && !limited.includes(selectedOption) ? [selectedOption, ...limited.slice(0, 59)] : limited;
  });

  async function showOptions() {
    if (disabled) return;
    optionQuery = '';
    open = true;
    await tick();
    onopen();
    dialog?.querySelector('[aria-selected="true"]')?.focus();
  }

  function closeOptions(restoreFocus = true) {
    open = false;
    if (restoreFocus) tick().then(() => trigger?.focus());
  }

  function choose(option) {
    value = option.value;
    onselect(option.value);
    closeOptions();
  }

  function handleKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeOptions();
      return;
    }
    if (event.key !== 'Tab' || !dialog) return;
    const controls = [...dialog.querySelectorAll('button:not(:disabled)')];
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }

  function moveOption(event) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const options = [...dialog.querySelectorAll('.select-option')];
    const current = options.indexOf(event.currentTarget);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    event.preventDefault();
    options[next]?.focus();
  }
</script>

<div class="select-field" class:compact-select-field={compact}>
  <span class="select-field-label" class:visually-hidden={compact}>{label}</span>
  <button bind:this={trigger} type="button" class="select-trigger" aria-haspopup="dialog" aria-expanded={open} disabled={disabled} onclick={showOptions}>
    <span>{selected?.label ?? 'Elige una opción'}</span><svg aria-hidden="true" viewBox="0 0 20 20"><path d="m5 7 5 5 5-5" /></svg>
  </button>
  {#if hint}<small class="field-hint">{hint}</small>{/if}
</div>

{#if open}
  <div class="sheet-backdrop select-backdrop" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) closeOptions(); }}>
    <div bind:this={dialog} class="picker-sheet select-picker" role="dialog" aria-modal="true" aria-label={label} tabindex="-1" onkeydown={handleKeydown}>
      <div class="sheet-grabber" aria-hidden="true"></div>
      <header class="sheet-title"><h2>{label}</h2><button type="button" class="close-button" aria-label="Cerrar opciones" onclick={() => closeOptions()}>×</button></header>
      {#if searchable}<label class="select-search-label">Buscar<input type="search" bind:value={optionQuery} placeholder="Nombre o grupo muscular" /></label><p class="muted select-result-count">{visibleOptions.length} de {options.length} opciones</p>{/if}
      <div class="select-options" role="listbox" aria-label={label}>
        {#each visibleOptions as option (String(option.value))}
          <button type="button" role="option" aria-selected={String(option.value) === String(value)} class="select-option" class:selected-option={String(option.value) === String(value)} onkeydown={moveOption} onclick={() => choose(option)}>
            <span><strong>{option.label}</strong>{#if option.description}<small>{option.description}</small>{/if}</span>
            {#if String(option.value) === String(value)}<span class="select-check" aria-hidden="true">✓</span>{/if}
          </button>
        {:else}<p class="muted">No hay opciones que coincidan.</p>
        {/each}
      </div>
    </div>
  </div>
{/if}
