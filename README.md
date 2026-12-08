# Forja Lab

PWA personal para registrar entrenamientos y consultar el progreso. No hay cuentas, backend ni sincronización remota. El perfil, las rutinas, las sesiones y los registros de peso se guardan localmente en el navegador; los respaldos automáticos también permanecen en el dispositivo.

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

Tras la primera carga, la app prepara en caché la interfaz y las animaciones para abrirse sin conexión. Cuando hay conexión, comprueba si hay una versión nueva al abrirse o volver al primer plano; si la encuentra, se actualiza sola. No hace falta borrar los datos del navegador.

El perfil, las rutinas, las sesiones y los registros de peso quedan en el almacenamiento local de ese dispositivo y no se sincronizan. La app solicita al navegador protección de almacenamiento cuando está instalada en la pantalla de inicio y el navegador ofrece esa función. iOS aún puede borrar datos por acción del usuario o en situaciones excepcionales; usa **Perfil → Tus datos → Generar respaldo** para conservar una copia externa.

Abre siempre el mismo dominio de producción para ver tus datos. Una URL de preview de Vercel es otro origen y tendrá un almacenamiento local separado.

## Funciones conservadas

Rutinas y ejercicios personalizables; entrenamiento guiado y registro manual de series e intervalos de cardio; edición de sesiones; registro de peso; estadísticas, mapa muscular, recomendaciones y simuladores; temas claro y oscuro; importación, exportación y copias locales. La sesión guiada registra el entrenamiento sin temporizador ni descansos obligatorios.

## Límites de iOS

La instalación se realiza desde Safari con **Añadir a pantalla de inicio** y requiere una URL HTTPS. iOS puede eliminar datos del sitio por acción del usuario o gestión de almacenamiento. Los respaldos no se sincronizan automáticamente con iCloud.

# Animaciones de ejercicios

Forja Lab incorpora `workout-motion` para las demostraciones SVG locales. Sus archivos y avisos de licencia están en `vendor/workout-motion/`. La licencia PolyForm Noncommercial 1.0.0 permite el uso personal no comercial descrito para esta instalación y exige conservar `LICENSE` y `NOTICE` al distribuir copias. No se autoriza automáticamente el uso comercial.

Las fichas muestran una animación específica cuando existe una correspondencia fiel. Para variantes sin una demostración exacta se usa una referencia del patrón muscular, identificada en pantalla; no debe interpretarse como una instrucción técnica exacta.
