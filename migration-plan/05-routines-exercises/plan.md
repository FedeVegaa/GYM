# Sección 5 — Rutinas y ejercicios

**Estado:** Implementada; alta, filtro, reemplazo, ejercicios personalizados, cardio, persistencia y reordenamiento verificados en Edge. Safari/iPhone físico pendiente.
**Objetivo:** migrar la edición de días y ejercicios, su búsqueda y orden, manteniendo operaciones directas y táctiles.

## Alcance

- Pestañas deslizables de días y reordenamiento por pulsación prolongada y deslizamiento.
- Agregar, editar, sustituir, duplicar, eliminar y ordenar ejercicios.
- Búsqueda y filtros por músculo, equipo y patrón; ejercicios personalizados.
- Minutos estimados, advertencias de duplicados de fuerza y cardio repetible.
- Campos de cardio por intervalo: minutos, km opcionales y esfuerzo.

## Criterios de aceptación

- El orden de días y ejercicios persiste al recargar y mantiene la selección actual.
- El gesto funciona en Safari iOS y tiene una alternativa accesible por teclado.
- Cada ejercicio ofrece una miniatura y una ruta clara para abrir su ficha.
- Agregar una alternativa no crea duplicados ni borra accidentalmente intervalos.

## Riesgos y reversión

- **Riesgo:** el reordenamiento puede competir con el scroll horizontal. **Mitigación:** probar gesto de desplazamiento y pulsación larga por separado.
- **Reversión:** conservar rutina original en almacenamiento hasta validar guardado y restauración.

## Entregado hasta ahora

- Catálogo local extraído de la app actual, con sus 56 ejercicios de fuerza y opciones cardio actuales.
- Creación y edición de días y ejercicios; series, repeticiones, descanso e intervalos de cardio.
- Orden de ejercicios por controles accesibles, aviso ante duplicados de fuerza y cardio repetible.
- Estimación orientativa de duración del día; todos los cambios se guardan en el esquema actual.
