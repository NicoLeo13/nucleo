# Núcleo · Componentes de PC y notebooks

Tienda simple con **HTML, CSS y JavaScript**, sin librerías. Productos en cards
responsivas, notebooks desde una **API pública** y **carrito** guardado en el
navegador.

**Demo:** https://nicoleo13.github.io/nucleo/

## Tecnologías

HTML5 · CSS3 (variables, Flexbox, Grid, Media Queries, degradados) · JavaScript
(DOM, `fetch`, `async/await`, `localStorage`, validación de formulario) · Google
Fonts · GitHub Pages.

## Cómo correrlo

1. `git clone https://github.com/NicoLeo13/nucleo.git`
2. `cd nucleo`
3. Serví la carpeta por HTTP: `python3 -m http.server 8000` (o `npx serve .`).
4. Abrí `http://localhost:8000`.

No hay que instalar nada. No hay proceso de build. Como la página pide datos con
`fetch`, no funciona con doble clic. `node --check script.js` revisa la sintaxis.

## Cómo está armado

- `index.html`, `styles.css`, `script.js`, `productos.json`, `assets/`.
- **Productos**: tarjetas con Flexbox. **Reseñas**: Grid. **Contacto**:
  responsivo con Media Queries. **Backgrounds** en la portada y secciones.
- **Carrito**: `localStorage`, stock, compra simulada con `async/await`, avisos.
- **Fetch API**: notebooks de una API REST pública. Los componentes viven en
  `productos.json`.
- **Formulario**: validación JS (campos requeridos, formato de correo). No envía
  datos.
- **SEO + accesibilidad**: metaetiquetas, `alt`, teclado, foco visible, `aria-*`.

## Publicar

GitHub Pages sobre la rama `main`. URL: `https://nicoleo13.github.io/nucleo/`.

## Detalles

- Precios estimados; no se cobra; la compra es una simulación.
- Los datos de contacto y las reseñas son de ejemplo.
- Fotos reales con crédito en el pie y en `assets/credits.json`. Las notebooks
  usan datos de demostración de DummyJSON.
