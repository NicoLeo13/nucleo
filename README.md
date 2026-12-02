# Núcleo

Página de una tienda de componentes de PC y notebooks. El nombre es Núcleo. Está hecha con
**HTML, CSS y JavaScript**, sin librerías ni frameworks.

## Qué hay adentro

| Archivo          | Qué es                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| `index.html`     | La página: encabezado, portada, secciones, carrito lateral, contacto y pie.                     |
| `styles.css`     | Todos los estilos, ordenados por sección y comentados en español.                               |
| `app.js`         | El catálogo, el carrito con `localStorage` y la compra simulada con `async / await`.            |
| `productos.json` | Los datos de los diez productos: nombre, precio, foto, texto alternativo y stock.               |
| `assets/`        | Las fotos de los productos, con sus créditos en `assets/credits.json`.                          |

## Cómo abrirla

Hace falta un servidor local, porque el catálogo se pide con `fetch` y el navegador no
deja leer archivos así desde `file://`:

```bash
python3 -m http.server 8000
```

Después, abrir `http://localhost:8000`. Con doble clic el HTML abre, pero el catálogo
muestra un aviso en vez de los productos.

## Qué hace

- Pide `productos.json` con `fetch` y espera la respuesta con `async / await`.
- Dibuja las tarjetas en el DOM y muestra esqueletos mientras carga.
- Guarda el carrito en `localStorage`: sobrevive a recargar la página y a cerrar el
  navegador.
- Controla el stock: no se pueden agregar más unidades de las que hay y un producto sin
  stock no se puede comprar.
- "Finalizar compra" es una simulación: espera 1,2 segundos con `await`, vacía el carrito
  y avisa. No se cobra nada.
- El panel del carrito se abre con el botón del encabezado y se cierra con la ×, con el
  velo o con la tecla Escape.

El capítulo 17 de la wiki explica todo el JavaScript paso a paso.

## Qué hay que cambiar antes de publicar

1. **Los precios.** Son estimados, para el ejercicio. Están en `productos.json`.
   Reemplazalos por los precios reales del local. La advertencia está escrita en el pie
   de la página.
2. **El formulario.** El `action` del `<form>` apunta a `https://formspree.io/f/XXXXXXXX`.
3. **Los datos de contacto.** El correo `hola@nucleo.com` y el teléfono son de ejemplo.
4. **Las reseñas.** Las tres reseñas son texto de ejemplo, no de clientes reales.
5. **Los equipos.** Las fotos son de los modelos reales, pero cada equipo puede venir
   con distinta memoria o disco: conviene aclarar qué configuración hay disponible.
6. **La compra.** Es simulada. Para cobrar de verdad hay que conectar una pasarela de
   pagos en `finalizarCompra()`.

## Créditos de las fotos

Las fotos son reales y de uso libre. En el pie de la página está el crédito de cada una
y en `assets/credits.json` están los datos completos (autor, licencia y página de origen).

- ASUS Strix RTX 4090 — Benlisquare, CC BY-SA 4.0
- AMD Ryzen 7 5800X — Michael Wolf, CC BY-SA 3.0
- Samsung 980 PRO 1TB — D-Kuru, CC BY-SA 4.0
- Módulo de memoria DDR4 16 GB — PantheraLeo1359531, CC BY 4.0
- HP EliteBook 840 G8 — Infinatious, CC BY-SA 4.0
- Lenovo ThinkPad T14 Gen 2 — ThinhproVN, CC BY-SA 4.0
- Placa ASRock AB350M Pro4 — Ilya Plekhanov, CC BY-SA 4.0
- Gabinete Kolink Observatory RGB — PantheraLeo1359531, CC BY 4.0
- Fuente modular ATX — Project Kei, CC BY-SA 4.0
- Cooler Noctua NH-U12P — Eric Gaba (Sting), CC BY-SA 3.0
