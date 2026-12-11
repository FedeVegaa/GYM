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

## Biblioteca ampliada de ejercicios

Los ejercicios añadidos desde Flow se cargan al abrir el selector. Sus SVG se descargan al ver cada ficha y quedan disponibles sin conexión después de la primera carga. No se precargan todas las animaciones durante la instalación.

Para regenerar el catálogo se necesita una copia local de `flow-exercise-dataset`:

```sh
npm run import-flow-exercises -- "<ruta-al-repositorio-flow>"
```

El importador conserva solo movimientos animados que no estén ya cubiertos por el catálogo y excluye cardio. Las instrucciones de Flow se mantienen en inglés, su idioma original. Los créditos, licencias y límites de procedencia están en `public/licenses/flow-NOTICE.md`.
