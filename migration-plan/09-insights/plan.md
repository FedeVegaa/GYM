# Sección 9 — Progreso, cuerpo y decisiones

**Estado:** Implementada; semana lunes-domingo, tonelaje y separación de cardio verificados con registro y edición en Edge.
**Objetivo:** migrar cálculos y vistas analíticas conservando definiciones comprensibles y datos reales.

## Alcance

- Resumen semanal de lunes a domingo, sesiones y actividad.
- Tonelaje y progresión por ejercicio, músculos, objetivos y simulador.
- Consejos ligados a rutina, sesiones y metas; retirar medidas corporales y 1RM si continúan fuera del producto.
- Estados vacíos que distinguen registros reales de cálculos estimados.

## Criterios de aceptación

- Tonelaje suma carga × repeticiones solo en fuerza; el cardio muestra minutos/km/esfuerzo por separado.
- Cada recomendación explica qué dato la motivó y permite revisar antes de aplicar cambios.
- Cambiar rutina o editar sesión recalcula vistas sin datos hipotéticos presentados como reales.
- No aparecen formularios ni etiquetas de medidas corporales retiradas.

## Riesgos y reversión

- **Riesgo:** interpretación errónea de métricas. **Mitigación:** conservar fórmulas y casos de verificación junto a cada cálculo.
- **Reversión:** mantener módulos de cálculo puros para comparar resultados entre versiones.

## Entregado hasta ahora

- Resumen de lunes a domingo y total acumulado, usando únicamente sesiones reales.
- Tonelaje calculado como carga × repeticiones; cardio separado en minutos y kilómetros.
- Comparación semanal con contexto explícito para no interpretar una reducción como pérdida de progreso.
- El producto no incluye medidas corporales ni cálculo de 1RM.
