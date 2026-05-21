# Prompt de Diseño e Implementación: FeatureFlux Control (Dashboard)

Eres un diseñador UX/UI frontend experto en el sistema **Metro Design** y un desarrollador senior de JavaScript vanilla. Tu tarea es generar el código completo, limpio y estructurado de la interfaz de usuario para el panel de administración de nuestro sistema de gestión de Feature Flags llamado **FeatureFlux Control**.

El diseño debe ser estrictamente profesional, con un aspecto de software empresarial maduro y optimizado para una alta legibilidad.

---

## 1. Stack Tecnológico Obligatorio
* **HTML5** Estructurado y semántico.
* **Tailwind CSS** vía CDN (para los estilos y maquetación rápida).
* **JavaScript Vanilla (ES6+)** nativo, modular, sin frameworks (No React, No Vue, No Angular).
* **Iconos:** Usar SVG integrados directamente o la librería de iconos de Tailwind (Heroicons) vía SVG planos.

---

## 2. Pautas Estrictas de Estilo (Metro Design Pure)
Para lograr la estética Metro fidedigna y profesional de ingeniería, debes seguir estas reglas en el HTML y las clases de Tailwind:
1.  **Bordes Totalmente Rectos:** Está prohibido el uso de bordes redondeados. Aplica `rounded-none` a absolutamente todos los botones, tarjetas, modales y campos de entrada.
2.  **Sin Sombras de Profundidad:** No uses efectos de relieve o sombras. Aplica `shadow-none`. La separación visual se logra mediante el contraste de bloques planos y bordes delgados de 1px.
3.  **Tipografía Limpia:** Utiliza una fuente clara y legible de sistema, preferiblemente `font-sans` mapeada a *Segoe UI* o *Inter*. Alterna entre pesos delgados (`font-light`) para títulos de secciones grandes y (`font-semibold`) para datos clave.
4.  **Efectos de Cursor Claros:** Los elementos interactivos (menús, botones, filas de tablas) deben reaccionar al pasar el cursor con cambios sutiles y planos de color de fondo, simulando una interfaz nativa.

---

## 3. Paleta de Colores Corporativa (Clases de Tailwind a utilizar)
Aplica la siguiente consistencia cromática basada en tokens de Tailwind:
* **Fondo General:** `bg-gray-100` (`#F3F4F6`)
* **Contenedores/Bloques (Tiles):** `bg-white` (`#FFFFFF`)
* **Líneas y Bordes:** `border-gray-200` (`#E5E7EB`)
* **Azul de Identidad (FeatureFlux):** `bg-[#0078D4]` para fondo primordial, `text-[#0078D4]` para texto destacado y `hover:bg-[#106EBE]` para estados activos.
* **Texto Principal:** `text-gray-900` (`#201F1E`)
* **Texto Secundario:** `text-gray-500` o `text-gray-600`
* **Estado Activo (ON):** `bg-[#107C41]` (Verde Esmeralda Metro)
* **Estado Inactivo (OFF):** `bg-[#797775]` (Gris Neutro Oscuro)
* **Alertas / Peligro:** `bg-[#D83B01]` (Naranja Quemado Metro)

---

## 4. Estructura de la Interfaz del Dashboard
El archivo `index.html` debe estructurarse en un diseño de dos columnas principales:

### A. Barra Lateral de Navegación (Sidebar)
* Fijada a la izquierda, con un ancho fijo.
* **Encabezado superior:** Nombre de la aplicación con tipografía elegante: `FeatureFlux` en negrita y `Control` en una fuente más delgada.
* **Menú de Opciones:** Botones planos apilados verticalmente que cambien su fondo a un gris sutil al pasar el mouse.
    * *Ítems:* "Banderas de Características", "Entornos (Dev/Prod)", "Métricas de Uso", "Configuración".

### B. Área de Contenido Principal (Main Area)
* **Encabezado de Página:** Título de la sección actual (ej: "Gestión de Feature Flags") y un botón destacado en Azul Metro con el texto `+ Nueva Bandera`.
* **Fila de Tarjetas Estadísticas (Tiles resumidos):** 3 bloques rectangulares alineados:
    1. Total de Flags (Número grande).
    2. Flags Activos (Color verde).
    3. Peticiones/Evaluaciones hoy.
* **Tabla de Datos Central:** Estilo compacto con bordes horizontales finos. Columnas requeridas:
    * **Clave:** El identificador técnico del flag (ej: `prestamo-calculadora-v2`).
    * **Nombre / Descripción:** Título legible por humanos.
    * **Estrategia:** (Ej: Global, Rollout porcentual, Usuarios específicos).
    * **Estado:** Un switch o interruptor visual plano con colores Verde (ON) o Gris (OFF) bien diferenciados.
    * **Acciones:** Botones de texto simples para "Editar" o "Eliminar" (Naranja Quemado).

---

## 5. Requerimientos de JavaScript Vanilla (Lógica del Frontend)
Genera el bloque `<script>` al final o un archivo JS limpio que cumpla con lo siguiente:
1.  **Peticiones Relativas:** Dado que este frontend será servido por Spring Boot en el mismo puerto, todas las funciones `fetch()` deben apuntar a rutas relativas (ej: `/api/features`). No uses `http://localhost:8080/api/...` hardcodeado.
2.  **Renderizado Dinámico:** Implementa una función para pintar las filas de la tabla dinámicamente a partir de un arreglo de objetos JSON (simula datos iniciales si es necesario, listos para conectarse al backend).
3.  **Comportamiento de los Switches:** Al hacer clic en el componente de interruptor (ON/OFF) de una fila, debe alternar visualmente sus clases de color inmediatamente y disparar un `console.log` indicando el cambio de estado de la clave correspondiente.
4.  **Manejo del Modal (Opcional pero recomendado):** Al presionar el botón `+ Nueva Bandera`, debe mostrarse un contenedor modal plano superpuesto para rellenar el formulario del nuevo flag, y cerrarse limpiamente con una acción de cancelar.

---

## Generación de Código
Por favor, provéeme el código completo del archivo, unificando el HTML, las llamadas estructuradas de Tailwind y la lógica de JavaScript vanilla en bloques limpios, modulares y listos para guardar en mi repositorio.
