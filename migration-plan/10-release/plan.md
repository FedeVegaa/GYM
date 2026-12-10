# Sección 10 — QA, PWA y cambio de producción

**Estado:** Build Vercel configurado; QA Edge/offline aprobado. Corte de producción pendiente de commit y deploy. Safari/iPhone físico y restauración de respaldo real pendientes.
**Objetivo:** hacer el cambio de la raíz a Svelte solo cuando los flujos, datos, accesibilidad y offline estén verificados.

## Alcance

- Pruebas E2E en Edge y Safari iOS/tamaño equivalente; temas, formularios, sheets, gestos, teclado y lector de pantalla.
- Verificación de rendimiento, listeners y reproductores, carga diferida y uso sin conexión.
- Estrategia de actualización del service worker que no interrumpa una sesión ni elimine datos.
- Revisión de headers y output estático de Vercel; cortar dominio de producción al build completo.
- Eliminar código antiguo solo después de comparar persistencia, importación/exportación y recuperación.

## Criterios de aceptación

- No hay errores de consola, rutas rotas ni overflow horizontal en los tamaños probados.
- Offline abre la app y permite registrar; al volver la red, la actualización no borra datos ni sobrescribe una sesión.
- El almacenamiento previo se conserva y puede restaurarse con una copia exportada.
- Vercel sirve la app nueva en el mismo origen y no crea una base local distinta por ruta o dominio.
- Capturas y resultados de QA se revisan antes de sustituir la app raíz.

## Riesgos y reversión

- **Riesgo:** una release puede cambiar el origen o precachear un shell incompleto. **Mitigación:** build de preview, copia descargable de datos y despliegue reversible.
- **Reversión:** conservar un deploy estable anterior y un procedimiento para volver a él sin borrar `localStorage`.
