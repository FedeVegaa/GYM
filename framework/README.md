# Base Svelte de Forja Lab

Este prototipo vive separado del sitio publicado. La raíz del repositorio sigue siendo la app actual; no mover `index.html` ni activar este build en Vercel hasta completar el plan de migración.

## Desarrollo

```sh
npm install
npm run dev
```

## Build estático

```sh
npm run build
npm run preview
```

La generación PWA está configurada, pero el registro del service worker queda apagado para no competir con el de producción durante la convivencia.
