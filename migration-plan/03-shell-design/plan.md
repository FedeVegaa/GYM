# Sección 3 — Sistema visual y navegación

**Estado:** Implementada; QA responsive completado en Edge a 393 × 852. Verificación en Safari/iPhone físico pendiente.
**Objetivo:** establecer componentes reutilizables que preserven la apariencia iOS actual y permitan navegación consistente.

## Alcance

- Crear tokens de color, tipografía, espaciado, radios, elevación y safe areas a partir de la app vigente.
- Crear cabecera, navegación inferior, encabezados de sección, tarjetas, botones, campos, segmentos, avisos y bottom sheets.
- Mantener modo claro/oscuro y estados de selección neutros; naranja reservado para acciones y énfasis.
- Definir patrones de foco, áreas táctiles, estados vacíos, errores y movimiento reducido.

## Entregado hasta ahora

- Navegación fija inferior con cuatro destinos y áreas táctiles cómodas.
- Modo claro/oscuro persistente, safe areas, estados de foco visibles y soporte de movimiento reducido.
- Cabecera, tarjetas y botones reutilizables; los destinos mantienen el estado al cambiar de pestaña.

## Criterios de aceptación

- Capturas comparables en anchos de iPhone muestran continuidad visual con la versión vigente.
- Navegación por teclado, foco visible, VoiceOver labels y safe areas funcionan.
- Cambiar entre pestañas no reinicia formularios ni altera el estado de otras vistas.

## Riesgos y reversión

- **Riesgo:** una actualización de diseño amplia puede degradar la UX actual. **Mitigación:** migrar componentes sin rediseñar y comparar capturas por vista.
- **Reversión:** mantener vistas anteriores hasta que la sección 10 acepte la nueva shell.
