# Auditoría de paridad: HTML original y migración Svelte

**Fecha:** 8 de diciembre de 2026
**Alcance:** comparación estática de `index.html` con `framework/src/`, más recorrido visual en Edge de la instalación inicial y el paso de elección de rutina. No se modificaron archivos originales ni se inspeccionó ni borró el almacenamiento usado por la app anterior.

## Resultado ejecutivo

La migración conserva el flujo principal de registrar entrenamientos y varias decisiones posteriores (sin cuenta ni backend, datos locales, acceso libre, cardio como ejercicio, fichas con demostración y registro). No existe paridad funcional total: se redujeron o desaparecieron módulos analíticos del HTML original. Algunas diferencias son retiradas solicitadas por el usuario; otras son simplificaciones no solicitadas expresamente y deben considerarse regresiones antes de declarar la migración completa.

Se repararon durante esta revisión dos fallos de acceso: la instalación limpia ahora presenta el onboarding de dos pasos en primer plano y el ejercicio de la propuesta abre la ficha con demostración/instrucciones/historial. Se verificaron visualmente ambos pasos en Edge con un origen de prueba aislado; no se guardó rutina ni se tocaron los datos existentes.

## Matriz de secciones y funciones

| HTML original | Migración actual | Resultado |
|---|---|---|
| Inicio: próximo día, sesiones recientes, progreso semanal, puntuación/observaciones de rutina y acceso a peso | Inicio: siguiente sesión, conteo semanal, última sesión | **Parcial.** Mantiene accesos y contexto de entrenamiento; pierde la síntesis de puntuación y las observaciones analíticas. La parte de peso se omite conforme a la limpieza de mediciones solicitada. |
| Perfil y onboarding de dos pasos, datos principales, campos opcionales, progreso del asistente y borrador recuperable tras refrescar | Datos bajo Cuerpo; borrador local; los dos pasos existían dentro de esa pantalla | **Regresión reparada.** En instalación sin perfil ahora se entra al asistente; el paso se restaura del borrador. La edición posterior sigue en Cuerpo → Datos. Se redujo el énfasis visual de “personalizar más”; los campos de actividad y descanso siguen disponibles en el perfil. |
| Rutinas: nombre, días, duplicar/reordenar, ejercicios, catálogo/búsqueda/filtros, equipo, músculos, patrón, prescripción, descanso, personalizados y versiones | Editor con días reordenables por pulsación sostenida, selector de ejercicios, editor de atributos y ejercicios personalizados | **Parcial.** La edición y organización principal permanece. No se encontró acción para guardar/consultar versiones de rutina aunque `versions` siga en el esquema. Tampoco se muestra el puntaje de calidad ni las series efectivas semanales. |
| Asistente de rutina: 7 repartos, mapa muscular seleccionable, equipo, nivel, cardio, enfoque individual por día, barajar, reemplazos, ordenar ejercicios y aviso de duplicados | Preferencias con 5 repartos (incluye libre), mapa, equipo, nivel, cardio, propuesta y botón de variación | **Parcial.** Se conserva la personalización base y se añaden demos desde la propuesta. Faltan en el onboarding el foco independiente de cada día, alternativas/reemplazo directo, reordenación y aviso de duplicados; parte se resuelve más tarde en el editor. No se debe contar la variedad como sustituto completo de esas acciones. |
| Catálogo: 56 ejercicios de fuerza y selección de cardio con opciones compatibles | Catálogo: 56 ejercicios de fuerza; 7 actividades de cardio | **Conservado en cantidad** para fuerza; cardio sigue en la rutina y en el registro. Las demostraciones se cargan en forma diferida para las fichas. |
| Guiada: selección de día, lista de ejercicios, demostración, ficha, series/cargas, ayuda para iniciar y duración estimada | Guiada con días, miniaturas, ficha y estimación de duración | **Conservado en el recorrido principal.** Sin cronómetro/bloqueo de pantalla por decisión explícita del usuario. |
| Registro: día de rutina o libre, fuerza y cardio por intervalos, ejercicio ad hoc, fecha, borrador y guardado | Registro por día o libre, intervalos cardio, ejercicio ad hoc, fecha, borrador y guardado | **Conservado.** La revisión previa confirmó edición/eliminación de sesiones desde Progreso. No reaparecen temporizador, RIR/RPE ni superseries. |
| Ficha de ejercicio: Estadísticas, Instrucciones, Historial; preparación, ejecución, musculatura, cardio, récords y días desplegables | La misma ficha de tres pestañas, mapa de solo lectura y agrupación por día | **Conservado con diferencias.** La ficha de la rutina inicial no era accesible; se corrigió. Las instrucciones migradas son mayormente plantillas por patrón, menos específicas que las guías individuales del HTML. No se confirmó equivalencia textual ejercicio por ejercicio. |
| Músculos: desglose semanal de series efectivas/directas/indirectas, frecuencia, nivel, volumen por ejercicio, rangos y criterios del cálculo | Cuerpo: mapa agregado de músculos principales/secundarios de la rutina y número de sesiones con fuerza | **Pérdida funcional importante.** No es una retirada solicitada; desapareció el análisis cuantitativo por músculo y su explicación. |
| Simulador: escenario, horizonte y adherencia; proyecciones de peso, masa magra y fuerza | Progreso → Resumen: cálculo transparente de sesiones, series y minutos que acumularía el plan | **Simplificación importante.** La migración evita proyecciones físicas dudosas, pero quitó el simulador solicitado en el producto original; confirmar como omisión o decisión de producto. No deben restaurarse mediciones ni predicciones corporales contra las preferencias expresadas. |
| Progreso: Resumen, Actividad, Registros, Ejercicios; gráficos/comparaciones, historial por fecha, agregados y edición | Cuatro secciones: resumen, actividad, registros y ejercicios; tonelaje, cardio, días de semana y editar/eliminar | **Parcial a conservado.** La navegación y los datos centrales están; se simplificaron gráficos, tendencias y métricas. Semanas lunes–domingo, cálculo de tonelaje fuerza y cardio separado se conservan. |
| Consejos: puntuación de calidad, criterios desplegables y recomendaciones específicas ligadas a la rutina/objetivo/sesiones | Consejos: recordatorios basados en días y sesiones, objetivo y navegación contextual | **Parcial, calidad menor.** No hay análisis de calidad ni propuestas específicas basadas en déficit muscular o volumen. Hay mensajes generales; quedan oportunidades claras de mejora, sin inventar recomendaciones médicas. |
| Método: fórmulas y limitaciones de proyecciones/análisis | Método: límites de tonelaje, cardio y planificación acumulada | **Parcial.** Conserva la explicación básica; ya no documenta las reglas del antiguo modelo muscular ni las bases/limitaciones del simulador eliminado. |
| Historial de versiones de rutina y registros de peso/medidas | Sin UI de versiones; no hay seguimiento corporal | **Parcial.** Versiones parecen una pérdida accidental. Seguimiento de medidas/% grasa, peso evolutivo e IMC se consideran retirados por solicitud expresa; el peso solo queda como campo inicial de perfil. |
| Navegación antigua de 7 pestañas | Barra de 4 áreas: Inicio, Entrenar, Progreso, Cuerpo, con subpestañas | **Reorganizada.** No se perdieron todas las pantallas por no tener pestaña propia; simulador y músculos sí sufrieron reducción real. |

## Retiradas deliberadas (no regresiones)

- Nutrición.
- Medidas corporales y porcentaje de grasa; sin panel de IMC ni seguimiento de peso.
- 1RM, RIR y RPE. El campo “esfuerzo” de cardio (escala registrada por intervalo) es un dato de cardio y no reintroduce RIR/RPE de fuerza.
- Temporizador, bloqueo de pantalla y guía obligatoria por cuenta regresiva; el código legado conserva ese bloque comentado según se pidió.
- Superseries.
- Datos de muestra y resultados hipotéticos presentados como si fueran datos propios.
- Cuentas, autenticación, backend o sincronización remota.

## Hallazgos prioritarios

### P1 — Faltan pantallas analíticas del producto

`index.html` contiene `V.musculos`, `analyze`, `score`, `recommend` y `V.simulador`. La migración no contiene equivalentes del análisis muscular detallado ni de la puntuación de rutina. La vista Cuerpo no permite responder “¿cuántas series semanales recibe cada músculo y de qué ejercicios salen?”. Este es el hueco más grande para el uso de recomendaciones y la petición previa de diferenciar ejercicios por músculo.

### P1 — Se perdieron acciones de versiones de rutina

El HTML ofrece “Guardar versión en el historial” y el esquema nuevo todavía incluye `versions`, pero no aparece una acción visible equivalente en App ni RoutineEditor. Esto afecta reversibilidad al cambiar una rutina. No se borró el campo de los datos, pero tampoco hay evidencia de que se copie o restaure.

### P1 — Menos control al personalizar la rutina inicial

El HTML permite enfoque por día, sustituir un ejercicio por alternativa muscular compatible, reordenarlo y advertir si se duplica. La migración presenta opciones globales y azar controlado, y empuja algunos ajustes al editor. Funcionalmente se puede construir una rutina, pero son más pasos y se pierde el contexto “por qué me propone este cambio” en el onboarding.

### P2 — Guías menos específicas

El HTML usa `exerciseInstructions` por ejercicio. La ficha Svelte cae en guías agrupadas por patrón, con unas excepciones por ID; eso puede producir instrucciones genéricas o inapropiadas para variaciones cercanas. El catálogo y las animaciones tienen cobertura, pero cobertura visual no demuestra que cada instrucción esté adaptada al ejercicio exacto.

### P2 — Recomendaciones simplificadas

`AdviceOverview.svelte` se apoya en recuentos simples de la semana y días sin fuerza; no sustituye el motor anterior de observaciones, análisis y selección de recomendaciones. Hay que evitar mensajes que suenen a diagnóstico cuando solo describen una rutina guardada.

### P2 — Datos de inicio requeridos

El primer paso exige edad, altura y peso, como el HTML. Aunque ya no se usa un seguimiento corporal, obligar a ingresar peso puede sentirse como recopilar una medida que el usuario dijo que no desea llevar. No se cambió aquí para preservar el paso original; revisar si el peso debe seguir siendo obligatorio en el onboarding o pasar a opcional.

## Validación realizada en esta ronda

- `npm run build` en `framework/`: completó correctamente; 195 módulos transformados, salida PWA generada.
- Conteo comprobado: 56 IDs de ejercicio en el HTML y 56 ejercicios de fuerza en el catálogo Svelte.
- Edge, origen de prueba limpio: onboarding visible al abrir; CTA lleva al paso 2; primer día expandido; incluye calentamiento y cierre de cardio; ejercicios de fuerza presentan controles accesibles “Ver demostración e instrucciones…”.
- Edge mostró tarjeta de onboarding a 720 px máximo sin desbordamiento horizontal visible. El scroll del formulario fue necesario para llegar al CTA, comportamiento esperado con el viewport disponible.
- No se guardó el perfil sintético ni se completó la rutina; la app anterior conserva su sesión/almacenamiento sin tocar.
- No se verificó esta ronda en Safari/iPhone físico, con VoiceOver ni con un respaldo real. La ficha abierta desde las filas de onboarding requiere el chequeo final de animación y cierre; la misma ficha ya está conectada en Rutina y Guiada.

## Alcance de cierre

Los fixes de onboarding y acceso a demostración están implementados y compilados. La app **todavía no tiene paridad total** con el HTML: análisis muscular detallado, versiones de rutina, simulador completo y profundidad de recomendaciones/instrucciones no están equivalentes. Este reporte deja esas pérdidas separadas de las retiradas solicitadas. No se hizo commit ni deploy.

## Revisión tab por tab contra el HTML del último commit

Referencia congelada de esta comparación: `HEAD` (`b027f97`, `index.html`), el mismo contenido de `origin/main` al iniciar la revisión. Se contrastaron las vistas efectivas `V.*` y sus rutas de navegación con las pantallas de `framework/src/`. `Forja_Lab.html` no se usó como baseline: es el archivo alternativo de Claude, no el HTML del último commit de producción.

### Barra principal

| Área | HTML de producción | Migración | Evaluación |
|---|---|---|---|
| Inicio | Dashboard y resumen de rutina, progreso y última actividad | Inicio con próximo entrenamiento, conteo de semana y última sesión | **Parcial.** Ruta y acciones principales presentes. Faltan el puntaje/observaciones de la rutina y la recomendación analítica del dashboard. Peso y mediciones se omiten deliberadamente. |
| Entrenar | Rutinas, Guiada y Registrar | Rutina, Guiada y Registrar como secciones internas | **Conservado en navegación y flujo base.** Registro libre y por día, cardio como ejercicio y persistencia local siguen disponibles. |
| Progreso | Resumen, Actividad, Estadísticas/Registros y Progresión por ejercicio | Resumen, Actividad, Registros y Ejercicios | **Parcial.** Las cuatro entradas existen y los entrenamientos guardados alimentan sus vistas. Los gráficos temporales y algunas comparativas del HTML se simplificaron; ver detalle abajo. |
| Cuerpo | Cuerpo, Perfil, Consejos y Método; el submenú histórico agrupaba Músculos y Simulador bajo Progreso | Cuerpo, Datos, Consejos y Método; Cuerpo incluye preferencias y copias/respaldo en Datos | **Reorganizado.** El perfil y los respaldos no se perdieron. El contenido analítico de músculos y simulador sí se redujo significativamente; no confundir que haya una sección “Cuerpo” con paridad de `V.musculos`. |

### Secciones de Entrenar

| Sección | Comprobación de funciones | Resultado |
|---|---|---|
| Rutina | Nombre; días; selección y orden de días; catálogo, búsqueda y filtro por músculo; fuerza y cardio; descanso; ejercicio propio; reemplazo; orden de ejercicios; aviso de duplicados; inicio de registro | **Parcial.** La edición cotidiana está cubierta. El HTML permite guardar una versión de rutina; la migración no expone guardar/restaurar versiones aunque el esquema conserva el campo. La puntuación y series semanales efectivas tampoco están expuestas en el editor. |
| Guiada | Cambiar día, estimar duración, miniaturas/animación y ficha de ejercicio, inicio del día | **Conservado en lo esencial.** No inicia cronómetro ni mantiene pantalla encendida, retirado por petición explícita. La animación es una ilustración local de movimiento, no un video externo. |
| Registrar | Iniciar desde día guardado o libre; capturar fecha; series de fuerza; intervalos de cardio con minutos/distancia/esfuerzo; añadir ejercicio; guardar borrador, reanudar y descartar; editar sesión existente | **Conservado en lo esencial.** Un ejercicio cardiovascular usa intervalos múltiples, no una sección separada. Se quitó el timer, como se pidió. |
| Selector de ficha | Estadísticas, Instrucciones e Historial; demo, guía, musculatura, tendencias y registros agrupables por día | **Parcial conservado.** Las tres pestañas y el historial por fecha siguen presentes. Las guías son plantillas por patrón con algunas excepciones, no todas las instrucciones precisas que `exerciseInstructions(e)` construía por ejercicio. |

### Secciones de Progreso

| Sección | Contenido original comprobado | Estado de la migración |
|---|---|---|
| Resumen | Resumen semanal y global, sesiones, tonelaje y tarjetas de estado/análisis | Conserva conteos y cálculos útiles de sesiones/fuerza/cardio. Se retiraron diagnósticos corporales y se simplificó el dashboard. No presenta resultados hipotéticos como registros reales. **Parcial.** |
| Actividad | Periodos seleccionables, serie de actividad/volumen y comparativas por periodo | Conserva recuentos por semana y separación de cardio; visualizaciones y filtros son más sencillos. **Parcial.** |
| Registros | Historial de sesiones y acceso a editar/eliminar | Conserva las sesiones guardadas, edición y borrado con confirmación. Datos de cada sesión siguen en el repositorio local. **Conservado en función central.** |
| Ejercicios | Evolución por ejercicio, selección y métricas de cargas/repeticiones/volumen | Conserva catálogo derivado de sesiones, sesiones, series, repeticiones, tonelaje y distancia/minutos de cardio. Gráficas y algunos cortes de periodo se redujeron. 1RM fue retirado expresamente. **Parcial.** |
| Músculos (ruta anterior) | `V.musculos`, `analyze`, `score`: series efectivas semanales, contribución directa/indirecta, frecuencia, volumen por músculo y rangos | No hay equivalente cuantitativo en la migración actual. El mapa nuevo describe músculos de la rutina; no responde al trabajo efectivo registrado y no tiene el mismo modelo. **Pérdida funcional no solicitada; prioridad alta.** |
| Simulador (ruta anterior) | `V.simulador`, escenarios, horizonte/adherencia y proyecciones | Se reemplazó por una proyección de sesiones/series/minutos planificados. Se evita fingir predicciones fisiológicas, pero también se perdió la exploración original. **Cambio grande; el cálculo nuevo no es paridad.** Debe mantenerse fuera cualquier proyección de peso/masa corporal que contradiga la retirada de medidas. |

### Secciones de Cuerpo

| Sección | Comparación |
|---|---|
| Cuerpo | El HTML mostraba tendencias e indicadores dependientes de peso. Migración usa un mapa de grupos musculares de la rutina y sesiones de fuerza. Las mediciones, IMC y porcentaje de grasa desaparecen por petición explícita; el mapa descriptivo permanece, no el análisis `V.musculos`. **Parcial e intencionalmente simplificado.** |
| Datos / Perfil | Datos de perfil y configuración; el HTML también permite copias locales. Migración conserva perfil editable, preferencias, almacenamiento local, exportación, restauración y copias automáticas. **Conservado, con cambio de ubicación.** El onboarding todavía pide peso inicial pese a que se eliminó el seguimiento; no es una regresión de paridad, pero sí una incoherencia pendiente de producto/UX. |
| Consejos | El HTML prioriza recomendaciones calculadas a partir del análisis de la rutina, puntuación, objetivo y señales registradas. Migración ofrece mensajes más generales y accesos contextuales. **Pérdida de especificidad y motor de decisión; no equivalente.** |
| Método | HTML explica criterios de puntuación, análisis, simulador y límites; migración explica tonelaje, cardio y planificación. **Parcial.** Debe ampliarse cuando se repongan métricas, no documentar como disponible un cálculo ausente. |

### Flujos globales y funciones transversales

- **Persistencia/privacidad:** el HTML y la migración trabajan sin cuenta, servidor ni sincronización remota. La nueva versión usa repositorio local con migración/respaldo; el recorrido anterior confirmó que refrescar el onboarding restaura el paso y un borrador de sesión puede reanudarse. No se probó restauración con un archivo real del usuario durante esta comparación.
- **Onboarding:** datos → preferencia de reparto, zonas, equipo y cardio → propuesta con días y ejercicios que se pueden abrir. Se puede regenerar la propuesta. Aún no equivale a configurar foco, reemplazo y orden por día dentro del asistente; algunos controles existen luego en el editor.
- **Biblioteca de fuerza y cardio:** conteo estático previo encontró 56 ejercicios de fuerza en ambas versiones; cardio existe como ejercicio rutinario y acepta intervalos. El conteo no acredita equivalencia de nombre, instrucciones o calidad de demo ejercicio por ejercicio.
- **Funciones retiradas a propósito:** Nutrición; medidas y seguimiento corporal; IMC, porcentaje de grasa y evolución del peso; 1RM; RIR/RPE; temporizador y bloqueo de pantalla; superseries; datos de demostración presentados como reales; autenticación, multiusuario y backend.
- **Diferencias no resueltas:** análisis muscular efectivo, puntuación de rutina, versiones de rutina, personalización/reemplazo por día en onboarding, profundidad de los consejos y especificidad de instrucciones. La simplificación del simulador conserva planificación pero no los escenarios funcionales originales.

## Alineación de botones reportada

La causa confirmada era `.routine-actions { justify-content: flex-start }`, que anulaba la distribución de espacio y pegaba a la izquierda acciones de onboarding, editor, alertas de duplicados e historial. Se cambió a distribución entre extremos, se quitó el margen superior heredado de botones secundarios dentro de acciones, y el registro de sesión conserva sus tres acciones ordenadas con una composición propia en móvil. El onboarding apila los CTAs bajo 380 px y los mantiene separados al ancho normal. La corrección se compiló; la captura de referencia de 767 px no demuestra por sí misma el render en un iPhone físico.

## Cierre de paridad

La revisión confirma que la migración **no perdió el flujo de entrenamiento y registro**, pero **no es una equivalencia completa** del HTML. El usuario debe conocer cuatro pérdidas explícitas aún vigentes: vista muscular cuantitativa, puntuación/calidad de rutina, historial de versiones y parte de la analítica del simulador. Las instrucciones por ejercicio y los consejos también perdieron detalle. Las demás simplificaciones se detallan por pantalla arriba. No se afirma que todas las funciones estén recuperadas; el reporte permite separar las retiradas solicitadas de las regresiones potenciales.

## Segunda verificación E2E de paridad — 8 de diciembre de 2026

Se volvió a inspeccionar `HEAD:index.html` (`b027f97`) y cada componente Svelte conectado a Inicio, Entrenar, Progreso y Cuerpo, siguiendo las rutas de apertura, captura, lectura y edición de datos. Esta es una revisión de código y rutas; **no equivale a una sesión interactiva real en Edge/iPhone**. En esta sesión el navegador local no estuvo disponible. `npm run build` sí se ejecutó tras los cambios de alineación y terminó correctamente (195 módulos transformados).

### Diferencias funcionales adicionales confirmadas

| Función en el HTML de producción | Comportamiento actual de framework | Severidad |
|---|---|---|
| Guiada iniciaba una sesión guiada activa: avanzar/retroceder ejercicio, lista navegable, registrar series/intervalos individualmente, marcar lo completado, agregar series, marcar calentamientos, salir conservando sesión y confirmar guardado solo de lo realizado. | La pantalla Guiada permite elegir día, abrir la ficha de ejercicios y ver tiempo estimado; su CTA abre el formulario de registro manual. No hay modo de sesión guiada activa, serie completada/calientamiento ni navegación por ejercicio. El formulario acepta campos de series e intervalos y guarda datos completos. | **Pérdida funcional alta**, parcialmente mitigada por registro manual. Quitar el temporizador no implica necesariamente quitar el flujo activo; se debe decidir/recuperar sin reintroducir el reloj. |
| Rutina distinguía “Comenzar entrenamiento” de “Registrar resultados”, y su vista mostraba volumen efectivo/puntuación y estimación del día. | La rutina muestra editor y CTA “Registrar este día”; Guiada tiene CTA propio. No existe la sesión guiada ni la puntuación/volumen efectivo en la rutina. | **Parcial**, enlazada a las pérdidas de Guiada y análisis. |
| Ficha Estadísticas: gráfico por fecha, mejores récords personales de volumen y carga, 1RM, fechas de récord y promedios; historial de series por día desplegable. | Mantiene tres pestañas y un gráfico de últimos registros, agregado de volumen/carga/repeticiones y grupos desplegables por fecha. Las etiquetas del gráfico son índices en vez de fechas; récords/promedios y algunas fechas de contexto no se muestran igual. 1RM fue retirado expresamente. | **Parcial**, con 1RM como retirada intencional y resto como simplificación. |
| Marcar calentamientos en sesión guiada y excluirlos del tonelaje. | El cálculo excluye `set.warm`, pero el formulario migrado no ofrece un control para marcar un calentamiento. Si los datos heredados tienen `warm`, parte de las vistas cuentan distinto: `exerciseStats.reps` suma calentamientos y el resumen de ficha suma sus cargas/repeticiones aunque el tonelaje global las excluya. | **Pérdida y discrepancia de métrica** a corregir si se conservan calentamientos en el modelo. |
| Datos de perfil y wizard: distribución/foco individual por día, combinación de equipo compatible, preferencias y propuesta regenerable. | Conserva datos, mapa de zonas, equipo, nivel, rutina libre y regeneración; el foco de reparto se aplica automáticamente por posición para upper/lower o push/pull/legs. No se editan enfoques por día antes de crear la rutina. | **Parcial**; el editor permite ajustar días después. |
| Acción “Aplicar a mi rutina” en Consejos: propuesta de cambio basada en motor y equipo, con edición de la rutina resultante. | Los consejos actuales son observaciones; no generan ni aplican sustituciones contextuales de ejercicio. | **Pérdida funcional** además de menor especificidad. |

### Verificación de escritura, persistencia y rutas

- Rutina y ejercicios personalizados escriben el estado mediante `saveRoutine`/`saveCustomExercise`; registros nuevos, ediciones y borrados pasan por `saveSession`/`deleteSession`; el repositorio crea copia diaria y ofrece exportar/importar/restaurar. El borrador de sesión se guarda por separado. El onboarding guarda perfil parcial y paso para restaurarlo tras refresh.
- El inicio desde un día genera una captura de series sugeridas; el inicio libre comienza vacío y permite añadir ejercicio de fuerza o cardio. El guardado manual filtra ejercicios sin series/intervalos válidos, normaliza números y rechaza fechas futuras. La edición de sesión se reutiliza en el mismo formulario.
- Ficha Estadísticas/Instrucciones/Historial y navegación de subtabs se implementan como estado Svelte local, sin recarga de página. Persisten solo las sesiones, no el tab actualmente seleccionado, lo cual es normal para navegación transitoria.
- La semana del cálculo de Progreso empieza lunes y termina domingo. Tonelaje excluye los sets `warm` cuando esa bandera existe. Cardio se agrega aparte y no se mezcla con kg.
- El parser acepta `versions`, `weights` y `measures` heredados, pero la UI actual no tiene flujo para versiones ni consume seguimiento de medidas. Las mediciones eliminadas quedan de legado en almacenamiento hasta sobrescribir/exportar; no aparecen en UI ni se borran silenciosamente durante lectura.

### Dictamen actualizado

No se puede certificar “no perdimos nada”: el código confirma pérdidas frente al HTML. Las más relevantes, además de músculos/score/versiones ya descritos, son el **modo guiado activo** y la **acción de aplicar reemplazos desde Consejos**. El modo guiado del HTML también tenía temporizador; la petición fue retirar el timer y centrar la app en registro. No hay evidencia suficiente para afirmar que se autorizó quitar el recorrido activo completo, por lo que se registra como diferencia pendiente, sin reintroducir el reloj. La conservación del CTA “Guiada” como pestaña no equivale a conservar todas sus interacciones.

No se cambió la lógica funcional en esta segunda revisión: el objetivo fue detectar y documentar las diferencias para no ocultarlas bajo una afirmación de paridad. La única validación automatizada repetida aquí fue el build; no se pudo hacer un recorrido visual/interactivo del navegador en esta sesión.

## Cierre de diferencias identificadas

Esta adenda reemplaza el estado de “pendiente” de las secciones anteriores. Tras el cotejo se incorporaron los huecos funcionales que no habían sido retirados por el usuario:

- **Análisis muscular y puntuación:** `routineAnalysis.js` calcula series directas, indirectas y efectivas, frecuencia, máximos diarios, patrones, niveles orientativos, siete componentes de puntuación y observaciones; Progreso/Cuerpo muestran detalle y explican el método.
- **Versiones de rutina:** se guardan desde el editor; Progreso muestra fecha, cantidad de días/ejercicios, series efectivas y comparación de puntuación; se pueden restaurar o eliminar con confirmación.
- **Personalización al crear rutina:** foco por día, mapa seleccionable, equipo/nivel/cardio, alternativas compatibles, orden y variación de ejercicios; cardio se incluye como ejercicio en la rutina. La opción libre permanece disponible.
- **Consejos aplicables:** las recomendaciones salen del plan, objetivo, equipo y cobertura; agregar, reducir o ajustar repeticiones actualiza la rutina solo tras pulsar el CTA. Los avisos distinguen planificación de sesiones realmente registradas.
- **Sesión guiada activa:** conserva navegación, registro individual de series/intervalos, calentamientos, borrador reanudable y guardado de lo completado. No incluye temporizador porque el usuario pidió retirar esa función.
- **Ficha/analítica de ejercicio:** conserva Estadísticas, Instrucciones e Historial; las estadísticas filtran calentamientos, ordenan por fecha, incluyen marcas personales compatibles con el alcance vigente, permiten elegir carga/repeticiones/volumen o minutos/distancia y agrupan el historial por día. Las guías utilizan los patrones y excepciones del HTML original. La tendencia es descriptiva.
- **Actividad:** período configurable y comparación, gráficos de doce semanas calendario de lunes a domingo, resumen muscular semanal, toneladas de fuerza separadas del cardio y redacción explícita de que “hoy o ayer” no estima recuperación.
- **Privacidad del onboarding:** se quitaron edad, sexo, altura y peso, pues la versión migrada no los usaba y el usuario pidió eliminar el seguimiento/mediciones corporales. Los valores heredados pueden leerse sin borrarlos de forma silenciosa; ya no se solicitan para crear una rutina.
- **Simulador:** se conserva como planificación transparente de sesiones, series y cardio según horizonte y adherencia. Se excluyen las hipótesis de peso, masa magra y fuerza del HTML porque carecían de fuente identificada y colisionaban con la decisión del usuario de retirar mediciones corporales; no se presenta como pronóstico fisiológico.

Se preservan las retiradas explícitas enumeradas arriba. No se restauran temporizador, medidas, 1RM, RIR/RPE, nutrición ni sistemas de cuenta. La paridad se interpreta como conservar la función compatible con las decisiones de producto vigentes, no reproducir predicciones descartadas o controles eliminados.

### Validación del cierre

- `npm run build`: correcto, 199 módulos transformados y bundle PWA generado.
- Comprobación de flujo con Vite SSR: rutina upper/lower de dos días, nivel principiante, sin duplicados por día, cardio al inicio/final, puntuación en rango 0–100 y aplicación de una recomendación; resultado correcto.
- No se pudo realizar en este chat una nueva interacción visual en Edge o Safari/iPhone, por lo que no se afirma esa validación física.

## QA complementario exhaustivo — 8 de diciembre de 2026

### Hallazgos corregidos

- Las sesiones creadas en el recorrido Guiado se abrían de nuevo en el modo de marcas de completado al editarlas desde el historial. La edición ahora abre el formulario completo con fecha, ejercicios, series e intervalos ya guardados, evitando tener que volver a marcar todos los sets.
- El análisis semanal escalaba el volumen por `días de perfil / días con fuerza`, de modo que un día libre sin precarga inflaba la contribución de los días restantes. El análisis ahora toma cada día de rutina como una sesión planificada; las observaciones comparan el número de días planificados, incluidos los libres, con el perfil.
- Había un callback de actualización de service worker sin CTA visible. Se agregó un aviso “Actualizar”; se deshabilita durante una sesión activa y explica que primero se debe guardar o descartar.
- El editor de rutina ofrecía descanso solo en segundos, pese al requisito de elegir unidades. Ahora permite segundos o minutos, convierte el valor a segundos para los cálculos y conserva la unidad elegida. Las rutinas anteriores siguen leyéndose como segundos; la validación del esquema acepta solo `s` o `min`.
- La lista de progreso por ejercicio usaba el nombre como clave aunque el agregado se hace por ID. Se cambió la clave al ID para evitar colisiones entre ejercicios con el mismo nombre.
- Si la misma sesión ya estaba abierta para edición y se volvía a pulsar “Editar” desde el historial, el borrador actual podía sustituirse por la copia persistida y perder cambios no guardados. Ahora vuelve al formulario activo; abrir otra sesión distinta sigue bloqueado hasta terminar o descartar la actual.
- Si el navegador rechazaba guardar el borrador del onboarding por falta de almacenamiento, la interfaz no informaba que las preferencias podían perderse al recargar. Ahora muestra un error y permite reintentar el guardado al cambiar un campo.

### Comprobaciones realizadas

- Build de producción final: correcto, 199 módulos; JS principal 213.01 kB (72.94 kB gzip); chunk de animaciones 193.76 kB (71.77 kB gzip); precache PWA 10 entradas, 433.20 KiB.
- Matriz SSR con Vite: 1.008 combinaciones entre 1–7 días, ocho enfoques, tres niveles y seis perfiles de equipo; sin duplicados de fuerza por día, series incorrectas por nivel, cardio insertado en días libres ni puntuaciones fuera de 0–100.
- Persistencia local SSR: carga vacía, guardar/cargar estado, exportar/importar, fechas inválidas, borrador guiado del formato legado, descanso semanal de lunes a domingo, tonelaje con calentamiento excluido, totales de cardio y duración estimada. Todos los asserts corregidos pasaron.
- Respaldo local con almacenamiento simulado: crear y listar copia, restaurar versión previa y simular cuota agotada; la escritura fallida deja el estado anterior intacto.
- Conteo de nombres del catálogo de fuerza: sin colisiones entre los 56 ejercicios incorporados. Las 63 opciones de fuerza y cardio tienen animación; “Otro cardio” reutiliza la de carrera exterior y se identifica como variante aproximada.
- Preview local: HTML, manifiesto, service worker, bundle principal, bundle de movimientos e icono devuelven HTTP 200.
- `npm audit --audit-level=moderate` (dependencias completas): cero vulnerabilidades; escaneo de espacios al final de línea en los archivos modificados: limpio.

### Límites de esta ronda

La inicialización de `mcp__node_repl` para control de Edge falló dos veces con error del entorno y el lanzamiento aislado de Edge fue bloqueado por la herramienta. Por tanto, no se pudo obtener captura ni certificar interacción visual real en Edge/Safari, con VoiceOver o en un iPhone. El preview sí se verificó por HTTP, pero eso no reemplaza el recorrido visual.
