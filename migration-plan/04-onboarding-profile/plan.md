# Sección 4 — Onboarding y perfil

**Estado:** Implementada; refresh, validaciones, selección muscular y generación de rutina verificados en Edge. Safari/iPhone físico pendiente.
**Objetivo:** migrar el inicio y los datos personales sin cambiar sus flujos ni validaciones útiles.

## Alcance

- Pasos, reanudación tras refresh, límites y mensajes de validación.
- Selección de distribución, días, zonas del mapa corporal y equipo disponible.
- Recomendaciones de nivel editables, alternativa libre, vista previa y alternativas de ejercicios.
- Perfil, peso y preferencias visuales.

## Entregado hasta ahora

- Formulario de perfil con límites y mensajes específicos.
- El borrador se guarda localmente y vuelve al onboarding después de recargar.
- Al guardar, los datos quedan en el esquema compatible con la versión actual.
- La selección de tema se conserva entre sesiones.

## Criterios de aceptación

- Refresh en cualquier paso restaura el mismo paso y valores.
- Cambiar nivel, días o equipo recalcula la propuesta correctamente.
- Cardio puede repetirse; la selección no queda resaltada en naranja.
- Una rutina libre y una rutina precargada pueden guardarse y editarse después.

## Riesgos y reversión

- **Riesgo:** onboarding puede bloquear el acceso a una rutina ya guardada. **Mitigación:** no abrirlo si el perfil ya está completo y preservar la navegación existente.
- **Reversión:** el borrador actual se conserva hasta validar la migración en dispositivos reales.
