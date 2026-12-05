# Forja Lab

PWA personal para registrar entrenamientos y consultar el progreso. No hay cuentas, backend ni sincronización remota. Rutinas, sesiones, medidas y registros se guardan localmente en el navegador; los respaldos automáticos también permanecen en el dispositivo.

## Ejecutar en el equipo

Con Node.js instalado, desde esta carpeta ejecuta:

```sh
node serve.mjs
```

Abre `http://127.0.0.1:4173`. El servidor incluido usa solo módulos integrados de Node.js. Abrir `index.html` mediante `file://` no activa el Service Worker ni el modo instalable.

## Instalar en iPhone

1. Publica los archivos en cualquier alojamiento estático con HTTPS. El alojamiento solo entrega la app; no guarda los datos personales.
2. Abre su URL en Safari.
3. Toca Compartir y luego **Añadir a pantalla de inicio**.

Tras la primera carga, el HTML, estilos, código e iconos se guardan en caché y la app puede abrirse sin conexión. Los datos quedan en el almacenamiento de Safari de ese dispositivo y no se sincronizan. Usa **Cuerpo → Datos → Generar respaldo** para guardar una copia fuera del navegador.

## Funciones conservadas

Rutinas y ejercicios personalizables; entrenamiento guiado con series, descansos y superseries; registro manual y edición de sesiones; peso y medidas; estadísticas, mapa muscular, recomendaciones, simuladores; temas claro y oscuro; importación/exportación y copias locales.

## Límites de iOS

La instalación se realiza desde Safari con **Añadir a pantalla de inicio** y requiere una URL HTTPS. iOS puede suspender temporizadores en segundo plano y eliminar datos del sitio por gestión de almacenamiento. Los respaldos no se sincronizan automáticamente con iCloud.

# Animaciones de ejercicios

Forja Lab incorpora `workout-motion` para las demostraciones SVG locales. Sus archivos y avisos de licencia están en `vendor/workout-motion/`. La licencia PolyForm Noncommercial 1.0.0 permite el uso personal no comercial descrito para esta instalación y exige conservar `LICENSE` y `NOTICE` al distribuir copias. No se autoriza automáticamente el uso comercial.

Las fichas muestran una animación específica cuando existe una correspondencia fiel. Para variantes sin una demostración exacta se usa una referencia del patrón muscular, identificada en pantalla; no debe interpretarse como una instrucción técnica exacta.
