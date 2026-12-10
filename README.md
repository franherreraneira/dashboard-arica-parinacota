# Diagnóstico sociocultural y productivo de Arica y Parinacota

Dashboard interactivo de las 42 respuestas con consentimiento registradas en el Excel del 9 de diciembre de 2026. Abre `index.html` en un navegador para consultar los resultados. También se puede alojar como sitio estático desde la raíz del repositorio.

Los controles permiten elegir comuna, tema y unidad que se muestra primero. Por defecto, cada gráfico destaca el porcentaje y conserva el recuento. El archivo `data.js` contiene tabulaciones agregadas por comuna y para la región. Las bases, la interpretación de preguntas de selección múltiple y las transformaciones se describen en «Fuente y metodología».

Cada gráfico permite cambiar entre barras horizontales y columnas. Las preguntas de selección única también ofrecen gráficos circulares y de anillo. El botón «Descargar PNG» exporta la visualización activa con su título, comuna, ambos valores y base.

La identidad visual toma como referencia a [CE Ayllu Solar](https://ce-ayllusolar.cl/). La imagen de cabecera es una ilustración generada de un valle del norte de Chile. La fuente Hanken Grotesk se incluye con su [licencia SIL Open Font License](assets/hanken-grotesk-OFL.txt).

«Cruces de variables» compara indicadores por grupos a escala regional e incluye una interpretación de cada cruce disponible. La publicación contiene tabulaciones agregadas de combinaciones seleccionadas con bases suficientes. «Respuestas abiertas» muestra los enunciados del cuestionario junto a la síntesis de experiencias y motivaciones de quienes respondieron. El avance territorial de octubre aporta contexto y se referencia en «Fuente y metodología».

La portada presenta un resumen general junto a gráficos y cifras clave. Cada tema cuantitativo empareja sus dos interpretaciones con gráficos y presenta una idea destacada según el filtro. Los gráficos separan el recuento y el porcentaje en dos líneas, con el orden indicado en «Mostrar primero».

Con **Editar página** se pueden cambiar los títulos y análisis, agregar comentarios y ordenar las figuras arrastrándolas desde sus puntos o usando **Subir** o **Bajar**. En los temas, soltar una figura sobre su texto intercambia sus lados. Los bloques del resumen y los hallazgos de respuestas abiertas también se pueden arrastrar. El selector de cada gráfico guarda su tipo en modo edición. Los controles de ubicación permiten cambiar el lado de la figura. Los textos de los temas y la portada se guardan por territorio. El orden y la disposición se aplican a la sección completa.

**Guardar cambios** conserva la edición en el navegador. Para compartirla, usa **Preparar publicación**, copia la edición y reemplaza el contenido de `edition.json` en GitHub. Un commit en `main` actualiza la edición pública cuando termina el despliegue de GitHub Pages.
