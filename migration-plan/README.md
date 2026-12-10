# Migración de Forja Lab

La app vigente sigue sirviéndose desde la raíz del proyecto hasta que el cambio se integre y despliegue. La nueva versión completa vive en `framework/`, con configuración de Vercel en `vercel.json`; usa el mismo origen para conservar `localStorage` al hacer el corte.

| # | Sección | Estado |
|---|---|---|
| 1 | Base Svelte, Vite y PWA | Completada; build de producción válido |
| 2 | Dominio, almacenamiento local y compatibilidad | Implementada; Edge validó fixture legado. Falta probar un respaldo real |
| 3 | Sistema visual y navegación | Implementada; Edge responsive. Falta Safari/iPhone físico |
| 4 | Onboarding y perfil | Implementada y validada en Edge |
| 5 | Rutinas y catálogo de ejercicios | Implementada y validada en Edge |
| 6 | Entrenar y sesión guiada | Implementada y validada en Edge |
| 7 | Registro manual, edición e historial | Implementada y validada en Edge |
| 8 | Demostraciones, instrucciones y mapa muscular | Implementada y validada en Edge |
| 9 | Progreso y decisiones | Implementada; tonelaje/cardio comprobados en Edge |
| 10 | Accesibilidad, offline, actualización y cambio de producción | Build Vercel listo; deploy/corte, Safari y respaldo real pendientes |

Cada sección tiene su propio `plan.md` con alcance, decisiones, criterios de aceptación, riesgos y estado de verificación. La validación automatizada disponible se ejecutó en Microsoft Edge con viewport móvil de 393 × 852; no equivale a una comprobación en Safari ni en un iPhone físico.
