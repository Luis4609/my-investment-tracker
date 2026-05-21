# Plan de Implementación: Motor de Reglas Dinámico y Configurable

Este plan detalla el diseño y la implementación de un **Motor de Reglas Financiero** cuyos umbrales, criterios y ponderaciones analíticas se almacenan en `localStorage` y se editan de forma interactiva en la interfaz de usuario. Esto permite cambiar los parámetros de diversificación, riesgo de deuda, ponderación de calidad y criterios de valoración (DCF) en tiempo real sin tocar el código.

## User Review Required

> [!IMPORTANT]
> **Persistencia y Reactividad Global**:
> - La configuración se almacenará bajo la clave `investment_rules_config` en `localStorage`.
> - Las funciones de cálculo (puntuación de calidad, recomendaciones de compra/venta de DCF, límites de apalancamiento) se consolidarán en `src/utils/rulesEngine.js` y `src/utils/dcf.js`.
> - Al unificar las funciones y usar el `localStorage` como fuente de verdad por defecto, los cambios realizados en el panel de **Insights** se aplicarán automáticamente a todo el proyecto (Stock Cards del Dashboard, Portfolio, Análisis Individual, Reporte Semanal, etc.).

## Proposed Changes

### Motor de Reglas y Utilidades

#### [NEW] [rulesEngine.js](file:///Users/luismonzon/Documents/GitHub/my-investment-tracker/src/utils/rulesEngine.js)
- Definir la configuración predeterminada:
  ```javascript
  const DEFAULT_CONFIG = {
    assetConcentrationLimit: 20,       // % máximo recomendado por activo
    sectorConcentrationLimit: 40,      // % máximo recomendado por sector
    debtToEquityLimit: 1.5,            // Ratio deuda/capital máximo
    minMarginOfSafetyForBuy: 20,       // % de descuento necesario para comprar
    maxMarginOfSafetyForSell: -20,     // % de sobrevaloración para vender/reducir
    qualityScoreWeights: {
      roe: 25,
      fcfMargin: 25,
      debtToEquity: 25,
      grossMargin: 25
    }
  }
  ```
- Implementar y exportar `getRulesConfig()` que cargue los datos de `localStorage` o use los predeterminados.
- Implementar y exportar `saveRulesConfig(config)`.
- Centralizar y exportar `getCompanyQualityScore(ticker, company, quotes, config)` que calcule dinámicamente el puntaje de 0 a 100 de forma proporcional usando las ponderaciones del usuario.

#### [MODIFY] [dcf.js](file:///Users/luismonzon/Documents/GitHub/my-investment-tracker/src/utils/dcf.js)
- Modificar `getRecommendation` para aceptar un tercer parámetro `config`. Si no se pasa, cargará la configuración dinámicamente mediante `getRulesConfig()`.
- Adaptar las recomendaciones de **COMPRAR**, **ACUMULAR**, **MANTENER**, **REDUCIR** y **VENDER** para que utilicen los umbrales configurables en lugar del `25%` y `-20%` estáticos actuales.

### Componentes y Vistas

#### [MODIFY] [Insights.jsx](file:///Users/luismonzon/Documents/GitHub/my-investment-tracker/src/pages/Insights.jsx)
- Importar `getRulesConfig`, `saveRulesConfig` y `getCompanyQualityScore` desde `rulesEngine.js`.
- Añadir un estado de configuración `config` y un panel superior colapsable ("Ajustar Reglas de Cartera") con:
  - Sliders para concentración de activos (5% - 50%) y sectores (10% - 80%).
  - Sliders para el límite de Deuda/Capital (0.2x - 5.0x).
  - Sliders para el Margen de Seguridad de Compra (0% - 50%) y Venta (-50% - 0%).
  - Campos numéricos para las ponderaciones del Score de Calidad (ROE, FCF, Deuda, Gross Margin) con normalización/validación de la suma.
  - Botones de "Guardar Reglas" y "Restablecer Valores".
- Refactorizar las secciones de riesgos y radar de oportunidades para consumir la configuración dinámica.

#### [MODIFY] [Portfolio.jsx](file:///Users/luismonzon/Documents/GitHub/my-investment-tracker/src/pages/Portfolio.jsx)
- Eliminar la función duplicada local `getCompanyQualityScore`.
- Importar y usar `getCompanyQualityScore` desde `src/utils/rulesEngine.js`.
- Importar y pasar la configuración de reglas actual a la función de calidad para que los porcentajes y pesos de la tabla del portafolio se actualicen inmediatamente.

---

## Verification Plan

### Manual Verification
1. **Verificar Configuración por Defecto**:
   - Abrir la página `/insights` y corroborar que los sliders muestran los valores iniciales.
2. **Modificación de Umbrales**:
   - Cambiar el umbral de concentración de activo de 20% a 5%. Guardar.
   - Constatar que la alerta del holding más concentrado cambia a "Riesgo Alto".
   - Cambiar el margen de seguridad de DCF compra de +20% a +5%. Verificar que aparezcan más empresas en el "Radar de Descuentos".
3. **Ponderaciones de Calidad**:
   - Ajustar el peso del ROE al 100% y los demás a 0% en la configuración de calidad. Guardar.
   - Comprobar que los scores de calidad de las empresas en el Radar y en el Portfolio se recalculen basándose exclusivamente en el ROE.
4. **Verificación de Otras Páginas**:
   - Navegar al Portfolio y al Dashboard, constatando que los colores de recomendación y scores de calidad se alinean con las nuevas reglas guardadas en `localStorage`.
