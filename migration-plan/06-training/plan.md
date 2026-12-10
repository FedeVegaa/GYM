# Sección 6 — Entrenar y sesión guiada

**Estado:** Implementada; registro desde rutina, borrador legado y persistencia offline verificados en Edge. Safari/iPhone físico pendiente.
**Objetivo:** portar la preparación y el registro de una sesión sin reintroducir un timer obligatorio.

## Alcance

- Selector de días y sesiones, lista con miniaturas, estimación de duración y CTA principal.
- Series, calentamientos, intervalos de cardio, borrador persistente y progreso de sesión.
- Apertura de demostraciones antes y durante el entrenamiento.
- Pausar o salir sin descartar el borrador; confirmar descarte explícito.

## Criterios de aceptación

- Cargas vacías y propuestas se interpretan claramente y no inventan registros.
- Refresh restaura una sesión en curso y terminarla guarda solo los elementos registrados.
- Cardio admite intervalos con valores distintos.
- No aparece timer ni descanso obligatorio.

## Riesgos y reversión

- **Riesgo:** cierre de la PWA o interrupción del navegador. **Mitigación:** guardado incremental y restauración probada.
- **Reversión:** mantener intacto el borrador previo hasta completar la migración de historial.

## Entregado hasta ahora

- Inicio de un registro desde un día guardado, sin temporizador ni bloqueo de pantalla.
- Las series e intervalos se completan dentro del formulario de registro.
