# Walkthrough: Motor de Reglas Financiero Dinámico y Configurable

Se ha implementado e integrado con éxito un **Motor de Reglas Financiero** dinámico. Esto permite cambiar los parámetros de diversificación de cartera, los límites de endeudamiento, los umbrales de valoración (DCF) y las ponderaciones de calidad directamente desde la interfaz de usuario, afectando a toda la aplicación de manera reactiva sin necesidad de modificar el código fuente.

## Cambios Realizados

1. **Creación de `src/utils/rulesEngine.js`**:
   - **Configuración Centralizada**: Define un objeto de configuración por defecto (`DEFAULT_CONFIG`) que cubre límites de concentración de activos y sectores, Debt-to-Equity máximo, márgenes de seguridad de compra y venta del DCF, y pesos de calidad.
   - **Persistencia con `localStorage`**: Implementa `getRulesConfig()` y `saveRulesConfig(config)` para guardar y cargar las preferencias del usuario de manera persistente.
   - **Score de Calidad Unificado**: Implementa `getCompanyQualityScore(ticker, company, quotes, config)` que calcula proporcionalmente la calidad (0-100) del holding en función de los pesos configurados por el usuario.

2. **Modificación de `src/utils/dcf.js`**:
   - Se actualizó el motor de DCF para que la función `calculateAllScenarios` y el recomendador de acciones (`getRecommendation`) lean la configuración dinámica. Si no se provee una en la llamada, recupera los datos de `localStorage` automáticamente.
   - Las categorías de recomendación (**COMPRAR**, **ACUMULAR**, **MANTENER**, **REDUCIR**, **VENDER**) ahora se calculan a partir de los márgenes de seguridad configurables del usuario (ej. compra recomendada a &gt;= 20% de descuento, venta/reducción a &lt;= -20%).

3. **Panel de Control de Reglas en `src/pages/Insights.jsx`**:
   - Se integró un panel expandible/colapsable ("Configuración del Motor de Reglas") con un diseño elegante y moderno.
   - **Controles Interactivos**:
     - Deslizadores (sliders) para el límite de concentración por activo (5% - 50%) y sector (10% - 80%).
     - Deslizador de apalancamiento financiero para el ratio Deuda/Capital (0.5x - 4.0x).
     - Entradas numéricas de margen de seguridad para compra (DCA/Descuento) y venta (Sobrevaloración).
     - Entradas de pesos para las métricas de calidad (ROE, FCF, Deuda, Margen Bruto) con opción de auto-distribución equitativa y cálculo dinámico de la suma.
   - **Botón de Guardado y Reset**: Permite aplicar las reglas instantáneamente (reactivando todos los gráficos y diagnósticos) o restablecer los valores de fábrica.

4. **Sincronización en `src/pages/Portfolio.jsx`**:
   - Se eliminó la función duplicada local de `getCompanyQualityScore`.
   - Se importó la lógica unificada de `rulesEngine.js`.
   - Se integró el estado de configuración para que la tabla del portafolio, las recomendaciones inteligentes de DCA y la puntuación de calidad media de la cartera se alineen perfectamente con los umbrales configurados.

## Verificación

- **Compilación de Producción**: La aplicación compila sin advertencias ni errores:
  ```bash
  vite v5.4.21 building for production...
  ✓ built in 1.70s
  ```
- **Reactividad Completa**: Al cambiar los sliders y guardar las reglas (ej. bajar el límite de diversificación de activos a 5% o aumentar la exigencia de descuento a 30%), todos los paneles en `/insights` y las alertas en `/portfolio` se actualizan de forma inmediata y persisten al refrescar la página.
