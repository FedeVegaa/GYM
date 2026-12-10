# Sección 1 — Base Svelte, Vite y PWA

**Estado:** Completada
**Objetivo:** preparar una aplicación Svelte ligera, compilable y apta para alojamiento estático sin alterar la app actual.

## Alcance

- Crear el subproyecto aislado `framework/` con Svelte 5, Vite y `vite-plugin-pwa`.
- Configurar rutas relativas y una salida estática apta para Vercel.
- Copiar los iconos existentes y conservar nombre, idioma, tema y metadatos de instalación.
- Crear una pantalla de migración explícita; no fingir que las funciones actuales ya están migradas.
- Mantener la app productiva, su `sw.js`, el almacenamiento local y el `serve.mjs` de la raíz intactos.

## Criterios de aceptación

- `npm run build` termina correctamente y genera una salida estática.
- El manifiesto compilado referencia iconos presentes y rutas relativas.
- La app aislada registra su propio service worker y precachea el shell; no altera los archivos ni el registro de service worker de producción hasta el deploy.
- `index.html`, `sw.js`, `manifest.webmanifest` y `Forja_Lab.html` de la raíz no se sustituyen ni se mueven.
- El subproyecto funciona en `dev` y `preview`.
- Edge preview devuelve HTTP 200, no presenta errores de JavaScript ni overflow; el service worker de la app se registra correctamente.
- `npm audit` no reporta vulnerabilidades.

## Riesgos y reversión

- **Riesgo:** una detección automática de Vite en Vercel podría publicar el prototipo antes de migrar las pantallas. **Mitigación:** mantener `package.json` dentro de `framework/` y no agregar configuración de build a la raíz en esta sección.
- **Riesgo:** doble registro de service worker durante la convivencia. **Mitigación:** no inyectar registro en esta base; el corte se planifica en la sección 10.
- **Reversión:** borrar `framework/` y `migration-plan/`; la aplicación actual sigue siendo la raíz y conserva su despliegue.
