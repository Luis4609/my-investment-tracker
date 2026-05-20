# 📈 Investment Tracker & Decision Board

Una aplicación web moderna y premium desarrollada en **React + Vite** y estilizada con **Tailwind CSS** para inversores individuales. Está diseñada para hacer un seguimiento interactivo de tus carteras, estimar el valor intrínseco de tus activos mediante Flujo de Caja Descontado (DCF), rebalancear pesos en tiempo real y simular compras (DCA Sandbox) sin salir de un panel consolidado de control.

---

## 🚀 Funcionalidades Principales

### 1. 📊 Validador de Valor Intrínseco (DCF Model)
- **Modelado en Escenarios**: Compara el precio de mercado actual con estimaciones de valor razonable calculadas mediante flujos de caja descontados bajo tres hipótesis (Optimista, Base y Pesimista).
- **Indicadores de Descuento**: Muestra de forma inmediata el margen de seguridad de cada activo.
- **Sugerencias de DCA Inteligente**: Genera alertas dinámicas como `"Promediar Abajo (DCA)"`, `"Infravalorada"`, `"Sobrevalorada"` o `"Mantener"`.

### ⚖️ 2. Reequilibrio de Asignación por Objetivos (Target Allocation)
- **Definición de Pesos**: Asigna de forma interactiva qué porcentaje de tu capital total deseas tener en cada acción (asegurando que sume el 100%).
- **Cálculo de Órdenes**: Identifica al instante las desviaciones porcentuales y te proporciona la cantidad monetaria exacta a **Comprar** o **Reducir** para cada activo para alcanzar tus objetivos.

### 🧮 3. Simulador de Compras Proyectadas (DCA Sandbox)
- **Proyecciones en Tiempo Real**: Simula la compra de acciones y visualiza al instante cómo cambiarían el precio medio de compra, el peso del activo en tu cartera y tus ganancias/pérdidas proyectadas.
- **Registro Directo**: Permite integrar y aplicar compras directamente a tus posiciones locales con un solo clic.

### 🛡️ 4. Puntuación de Calidad de Cartera (Portfolio Quality Score)
- **Salud Fundamental**: Califica la solidez financiera media de tu cartera en una escala del 0 al 100.
- **Métricas Clave Ponderadas**: Analiza la rentabilidad (ROE), la eficiencia de generación de caja (Margen FCF), los márgenes industriales (Margen Bruto) y el apalancamiento (Deuda/Equity) de cada compañía, ponderándolos por el tamaño de tu posición.

### 🔄 5. Reactividad de Divisas e Interfaz Premium
- **Multidivisa USD/EUR**: Alterna de forma instantánea todos los cálculos monetarios de la aplicación entre dólares y euros sin recargar la página.
- **Diseño Scroll-Free**: Layout tipo dashboard de pantalla completa optimizado para laptops y escritorios, con transiciones suaves y modales glassmórficos. Cuenta con adaptación vertical fluida para dispositivos móviles.

---

## 🛠️ Instalación y Configuración

Sigue estos pasos para poner en marcha el proyecto localmente:

### 1. Requisitos Previos
Asegúrate de tener instalado [Node.js](https://nodejs.org/) (versión 16 o superior) y npm en tu máquina.

### 2. Clonación e Instalación de Dependencias
```bash
# Clona el repositorio
git clone https://github.com/tu-usuario/investment-tracker.git
cd investment-tracker

# Instala las dependencias del proyecto
npm install
```

### 3. Configuración de Variables de Entorno (API Key)
La aplicación utiliza la API de **Financial Modeling Prep (FMP)** para consultar cotizaciones en tiempo real. 
1. Obtén una clave de API gratuita en [Financial Modeling Prep](https://financialmodelingprep.com/developer/docs).
2. Copia el archivo de plantilla `.env.example` renombrándolo a `.env`:
   ```bash
   cp .env.example .env
   ```
3. Edita `.env` e ingresa tu clave:
   ```env
   VITE_FMP_API_KEY=tu_clave_api_fmp_aqui
   ```

### 4. Configuración de Tickers y Modelos DCF
Tus tesis de inversión, flujos de caja y WACC estimados se definen en un archivo de datos local.
1. Copia la plantilla de configuración pública:
   ```bash
   cp src/data/companies.example.js src/data/companies.js
   ```
2. Edita `src/data/companies.js` agregando los activos que deseas analizar o tener en cartera, configurando:
   - Tus hipótesis de crecimiento de FCF para los escenarios base, optimista y bajista.
   - El coste de capital (WACC) y la tasa de crecimiento terminal.
   - El broker/cuenta donde operas el activo (opcional).

> [!NOTE]
> Tanto `.env` como `src/data/companies.js` están agregados al archivo `.gitignore`. Tus claves de API y tesis de inversión personales **nunca se subirán a GitHub** cuando realices commits públicos.

---

## 💻 Comandos Útiles

### Ejecutar Servidor de Desarrollo
Para iniciar la aplicación localmente en modo desarrollo con recarga rápida (HMR):
```bash
npm run dev
```
La aplicación estará disponible en `http://localhost:5173`.

### Compilación para Producción
Para generar los archivos estáticos listos para su distribución y hosting:
```bash
npm run build
```
Los archivos de distribución optimizados se crearán en la carpeta `/dist`.

---

## 🧪 Tecnologías Empleadas
- **Framework**: React 18 & Vite
- **Estilos**: Tailwind CSS & Vanilla CSS
- **Iconografía**: Lucide Icons
- **Enrutamiento**: React Router DOM (v6)
- **API Financiera**: Financial Modeling Prep API (Quote, Key Metrics, Ratios)
- **Almacenamiento**: LocalStorage (persistencia local en el navegador del usuario para metas y posiciones)
