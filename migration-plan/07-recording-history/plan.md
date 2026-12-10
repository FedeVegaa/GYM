# Sección 7 — Registro manual, edición e historial

**Estado:** Implementada; sesión libre/planificada, edición y recálculo verificados en Edge.
**Objetivo:** migrar el registro desde rutinas o sesión libre y permitir corregir una sesión guardada.

## Alcance

- Selector conjunto de días de rutina y sesión libre.
- Registro de fuerza y cardio con los mismos campos que el editor de ejercicios.
- Añadir, quitar o corregir ejercicios, fecha, series e intervalos de sesiones guardadas.
- Historial agrupado por fecha, ejercicios y series/intervalos.

## Criterios de aceptación

- La sesión libre está junto a los días y su modo seleccionado permanece visible.
- Una sesión vacía o inválida no se guarda; los errores señalan cómo corregirla.
- Editar o borrar una sesión actualiza los agregados y estadísticas sin duplicar datos.
- Fechas futuras y valores fuera de rango se rechazan con mensaje legible.

## Riesgos y reversión

- **Riesgo:** al editar, una serie omitida puede borrarse. **Mitigación:** confirmación cuando se quitan ejercicios y actualización atómica.
- **Reversión:** versiones de respaldo diario disponibles antes de sustituir los datos.

## Entregado hasta ahora

- Inicio de sesión libre o desde una rutina, con fecha editable.
- Alta y baja de ejercicios en una sesión, con series e intervalos editables.
- Validación antes de guardar; las sesiones quedan en el esquema local existente.
- Historial desplegable por sesión, con opción de edición.
