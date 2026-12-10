# Sección 2 — Dominio y almacenamiento local

**Estado:** Implementada; QA Edge completado con fixture legado sintético. Importación de un respaldo real aún pendiente.
**Objetivo:** separar reglas y persistencia de la interfaz sin perder ni reiniciar datos del dispositivo.

## Alcance

- Documentar el esquema real de `forjalab.v1`, onboarding, borrador de sesión y copias automáticas.
- Crear módulos puros para perfil, rutinas, ejercicios, cardio, sesiones y cálculos compartidos.
- Crear un adaptador de persistencia local que mantenga las claves y el formato existentes o migre de forma explícita y reversible.
- Conservar importación, exportación, respaldos y manejo de almacenamiento lleno.
- Mantener el funcionamiento sin cuentas, backend ni sincronización remota.

## Criterios de aceptación

- Un respaldo real de la app actual puede importarse sin pérdida de sesiones, intervalos, rutina o tema.
- Abrir la versión nueva conserva la base existente y puede volver a guardarla.
- Fechas, semanas de lunes a domingo, tonelaje y cálculos de cardio tienen casos de comprobación documentados.
- Ningún componente escribe directamente en `localStorage` fuera del adaptador.

## Riesgos y reversión

- **Riesgo:** una migración del esquema puede borrar datos personales. **Mitigación:** copia previa, migración idempotente y verificación antes de sustituir la clave original.
- **Reversión:** mantener el respaldo anterior y el lector del esquema previo hasta superar las pruebas de la sección 10.

## Entregado hasta ahora

- Lector y validador compatibles con el esquema `v: 1` de `forjalab.v1`, sin reescritura durante la lectura.
- Guardado local con copia diaria limitada a tres respaldos, exportación JSON y restauración validada.
- Funciones compartidas iniciales para tonelaje, totales de cardio y comienzo de semana lunes.
- La interfaz informa si existen datos y cuántos registros contiene sin exponer datos personales concretos.
