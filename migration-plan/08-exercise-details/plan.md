# Sección 8 — Fichas, animaciones y anatomía

**Estado:** Implementada; pestañas, gesto de cierre, animación, tema oscuro y ausencia de navegación innecesaria verificados en Edge. Safari/iPhone físico pendiente.
**Objetivo:** migrar demostraciones y detalle educativo sin perder atribuciones ni presentar movimientos aproximados como exactos.

## Alcance

- Ficha con Estadísticas, Instrucciones e Historial, sin navegación ni reconstrucción innecesaria.
- Carga diferida, detención al salir del viewport y respeto por movimiento reducido.
- Catálogo de animaciones de fuerza y cardio, incluyendo cinta, escaladora, elíptica, bicicleta, remo y carrera exterior.
- Mapa corporal desplegable y de solo lectura en la ficha.
- Créditos, licencia y fallback cuando no existe una demostración exacta.

## Criterios de aceptación

- Todas las animaciones mapeadas renderizan en modo claro y oscuro sin bordes blancos ni errores.
- Cerrar la ficha destruye reproductores y libera listeners.
- Cambiar de pestaña actualiza el contenido sin perder la posición ni recargar la app.
- Los músculos mostrados corresponden al ejercicio almacenado y el mapa no permite editarlo.

## Riesgos y reversión

- **Riesgo:** licencia no comercial o importación pesada de estudios SVG. **Mitigación:** conservar avisos y cargar solo módulos necesarios.
- **Reversión:** los assets de movimiento actuales permanecen en `vendor/` durante toda la migración.

## Entregado hasta ahora

- Ficha en hoja inferior con pestañas de estadísticas, instrucciones e historial.
- Carga diferida de la librería de animación y fallback cuando no hay recurso exacto.
- Mapa muscular informativo y de solo lectura, con grupos primarios y secundarios.
- Se conserva el aviso de variante aproximada y el crédito de licencia.
