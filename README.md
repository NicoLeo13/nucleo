# Núcleo · Componentes de PC y notebooks

Tienda de hardware armada con **HTML, CSS y JavaScript puro**, sin librerías ni
frameworks. Los componentes se muestran como tarjetas responsivas, las notebooks
se piden a una **API REST** y el sitio tiene un **carrito de compras** que se
guarda en el navegador.

Publicada con GitHub Pages: **https://nicoleo13.github.io/nucleo/**

## Tecnologías

| Tecnología | Para qué se usa |
| --- | --- |
| **HTML5** | Estructura semántica: `header`, `nav`, `main`, `section`, `article`, `footer`, `form`. |
| **CSS3** | Todo en un archivo: variables, Flexbox, Grid, Media Queries, transiciones, degradados. |
| **JavaScript** | Todo en `script.js`: renderizado del DOM, `fetch`, `async / await`, carrito, validación, foco. |
| **Fetch API** | `productos.json` y una API pública (`https://dummyjson.com/products/category/laptops`). |
| **`localStorage`** | El carrito se guarda como JSON y sobrevive a recargar la página. |
| **Google Fonts** | Inter para el texto y Space Grotesk para los títulos. |
| **GitHub Pages** | Hosting estático, gratis, desde la rama `main`. |

No hay proceso de build, no hay `package.json`, no hay dependencias que instalar.
Se necesita **Node.js** solo para revisar la sintaxis del script, no para ejecutarlo.

## Instalación y uso

```bash
git clone https://github.com/NicoLeo13/nucleo.git
cd nucleo
```

Como la página pide `productos.json` con `fetch`, **no sirve abrir el archivo con
doble clic**: el navegador bloquea esa lectura desde `file://`. Hay que servir la
carpeta por HTTP con cualquiera de estas opciones:

```bash
# Python (viene en casi todas las máquinas)
python3 -m http.server 8000

# Node.js
npx serve .
```

Después abrir `http://localhost:8000`.

Para publicar, subir los archivos a cualquier hosting estático y activar GitHub
Pages con la rama `main`. Este repo ya está configurado.

## Cómo funciona

### Catálogo

- **Productos**: ocho componentes de PC viven en `productos.json` (un único lugar;
  el HTML no repite esos datos). Campos: `id`, `nombre`, `spec`, `specs`, `precio`,
  `foto`, `alt`, `ancho`, `alto`, `fotoBaja`, `etiqueta`, `stock`. El script los
  pide con `fetch` + `await`, muestra esqueletos de carga y un mensaje si falla.
- **Notebooks**: se piden a una API REST pública con `fetch`. Los datos vienen
  con otros nombres; `adaptarNotebook()` los traduce a la misma tarjeta. Si la API
  falla, la sección muestra un aviso con botón **Reintentar** y el resto de la
  página sigue funcionando.

### Carrito

- Botón en el encabezado con contador de unidades.
- Panel lateral accesible: se cierra con la ×, con el velo o con **Escape**, el
  foco va al botón de cerrar y el **Tab** no se escapa del panel.
- Cantidades con +/−, sacar, vaciar (con confirmación) y total.
- El carrito guarda solo `{ id, cantidad }` bajo la clave `nucleo:carrito`.
  El nombre, la foto y el precio se buscan en el catálogo. Al leerlo se valida,
  se descartan ids que ya no existen y se ajustan cantidades al stock real.
- Respeta el stock; un producto sin stock no se puede agregar.
- **Finalizar compra** es una simulación con `async / await`: el botón se
  bloquea, espera 1,2 s, vacía el carrito y avisa. **No se cobra nada.**

### Formulario de contacto

Validación en JavaScript, sin `Formspree` ni otro servicio:

- campos requeridos, nombre de dos letras o más, formato de correo, mensaje.
- error debajo de cada campo, borde rojo con `aria-invalid`, `aria-live`.
- al enviar con datos válidos agradece por nombre y limpia el formulario.
- el formulario **no envía datos**; es una demostración.

### Accesibilidad y SEO

- `lang="es"`, encabezados en orden, `<nav aria-label>`, regiones `aria-live`.
- `alt` en todas las imágenes; foco visible; `prefers-reduced-motion`.
- Enlace para saltar el contenido; navegación por teclado en el panel.
- Metaetiquetas `description`, `keywords`, `author`, `robots`, `theme-color`,
  `canonical`, Open Graph y Twitter Card.

### Layout

- **Productos**: tarjetas en **Flexbox** (`flex-wrap`) que bajan solas.
- **Reseñas**: **Grid** de dos columnas; la primera reseña ocupa la fila entera.
- **Contacto**: **Media Queries**, se apila en una columna en pantallas chicas.
- **Backgrounds**: degradados en la portada y en las secciones grises; fondo de
  notebooks y tarjetas.

## Estructura

```text
.
├── index.html        # la página
├── styles.css        # todos los estilos, ordenados por sección
├── script.js         # todo el JavaScript
├── productos.json    # los ocho componentes
├── README.md
└── assets/
    ├── *.jpg / *.png # fotos reales de los productos
    └── credits.json  # autor, licencia y origen de cada foto
```

## Revisar un cambio

```bash
node --check script.js
```

Y servir la carpeta con el servidor local, revisando a **1440, 768 y 390 px** de
ancho con la consola del navegador abierta.

## Créditos de las fotos

Las fotos son reales y de uso libre; el crédito de cada una está en el pie de la
página y en `assets/credits.json`. Las notebooks se muestran con datos de
demostración de DummyJSON. Si se borra un asset, sacarlo también de
`assets/credits.json` y de `productos.json`.

## Pendiente antes de publicar

- **Precios**: son estimados, para el ejercicio. Reemplazar por los reales.
- **Contacto**: `hola@nucleo.com` y el teléfono son de ejemplo.
- **Reseñas**: son texto de ejemplo, no de clientes reales.
- **Pagos**: la compra es simulada; conectar una pasarela si hace falta.
