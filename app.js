/* ============================================================================
   Núcleo · app.js
   ----------------------------------------------------------------------------
   Todo el JavaScript de la página, en el orden en que se lee:

   1. Datos y utilidades
   2. Cargar el catálogo (async / await)
   3. Dibujar los productos en el DOM
   4. Arranque

   La página abre con un servidor local (`python3 -m http.server 8000`) porque
   los productos se piden con `fetch`. Sin servidor, el navegador no deja leer
   `productos.json` desde `file://`.
   ============================================================================ */

"use strict";

/* ============================================================================
   1. DATOS Y UTILIDADES
   ============================================================================ */

// Los dos catálogos. Se llenan cuando termina `cargarCatalogo()`.
let catalogo = { componentes: [], notebooks: [] };

// Atajo para no escribir `document.querySelector` en cada línea.
const $ = (selector) => document.querySelector(selector);

// Da formato a los precios: 1450 se muestra como "US$ 1.450".
const formatearPrecio = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

// Referencias a los lugares del HTML donde vamos a escribir.
const listaComponentes = $("#lista-componentes");
const listaNotebooks = $("#lista-notebooks");

/* ============================================================================
   2. CARGAR EL CATÁLOGO (async / await)
   `fetch` pide un archivo por la red. `await` espera la respuesta sin
   bloquear el resto de la página: mientras llega, el navegador sigue vivo.
   ============================================================================ */

async function cargarCatalogo() {
  const respuesta = await fetch("productos.json");

  // `fetch` no falla solo porque el servidor responda con un error:
  // hay que mirar `respuesta.ok`.
  if (!respuesta.ok) {
    throw new Error(`El servidor respondió ${respuesta.status}`);
  }

  const datos = await respuesta.json();
  return datos;
}

// Mientras los productos viajan, mostramos tarjetas grises del mismo tamaño.
function mostrarEsqueletos() {
  const esqueleto = () => {
    const item = document.createElement("li");
    item.className = "producto producto--esqueleto";
    item.innerHTML = `
      <div class="esqueleto esqueleto--foto"></div>
      <div class="esqueleto esqueleto--titulo"></div>
      <div class="esqueleto esqueleto--texto"></div>
      <div class="esqueleto esqueleto--precio"></div>
    `;
    return item;
  };

  listaComponentes.replaceChildren(esqueleto(), esqueleto(), esqueleto(), esqueleto());
  listaComponentes.setAttribute("aria-busy", "true");
  listaComponentes.classList.add("productos--cargando");
}

// Si `fetch` falla, en vez de dejar la página vacía explicamos qué pasó.
function mostrarErrorCatalogo(error) {
  console.error("No se pudo cargar el catálogo:", error);

  listaComponentes.setAttribute("aria-busy", "false");
  listaComponentes.classList.remove("productos--cargando");

  const mensaje = document.createElement("li");
  mensaje.className = "estado estado--error";

  const titulo = document.createElement("strong");
  titulo.textContent = "No pudimos cargar el catálogo.";

  const detalle = document.createElement("span");
  detalle.textContent =
    "Si abriste el archivo con doble clic, probá desde la carpeta site/ con: python3 -m http.server 8000";

  mensaje.append(titulo, detalle);
  listaComponentes.replaceChildren(mensaje);
}

/* ============================================================================
   3. DIBUJAR LOS PRODUCTOS EN EL DOM
   Cada producto del JSON se convierte en un `<li>` con las mismas clases que
   antes estaban escritas a mano en el HTML.
   ============================================================================ */

// Texto corto que cuenta cuántas unidades quedan.
function textoStock(producto) {
  if (producto.stock === 0) return "Sin stock";
  if (producto.stock === 1) return "Última unidad";
  if (producto.stock <= 3) return `Quedan ${producto.stock}`;
  return "En stock";
}

// Clase de color para el puntito del stock.
function claseStock(producto) {
  if (producto.stock === 0) return "producto__stock--agotado";
  if (producto.stock <= 2) return "producto__stock--pocas";
  return "producto__stock--ok";
}

function tarjetaComponente(producto) {
  const item = document.createElement("li");
  item.className = "producto";
  item.dataset.id = producto.id;

  const claseFoto = producto.fotoBaja ? " producto__foto--baja" : "";

  item.innerHTML = `
    <div class="producto__marco">
      <img
        class="producto__foto${claseFoto}"
        src="${producto.foto}"
        alt="${producto.alt}"
        width="${producto.ancho}"
        height="${producto.alto}"
        loading="lazy"
      />
      ${producto.etiqueta ? `<span class="etiqueta">${producto.etiqueta}</span>` : ""}
    </div>

    <h3 class="producto__nombre">${producto.nombre}</h3>
    <p class="producto__spec">${producto.spec}</p>

    <div class="producto__pie">
      <p class="producto__precio">${formatearPrecio.format(producto.precio)}</p>
      <p class="producto__stock ${claseStock(producto)}">${textoStock(producto)}</p>
    </div>

    <a class="producto__consultar" href="#contacto">Consultar por este componente</a>
  `;

  return item;
}

function tarjetaNotebook(producto) {
  const item = document.createElement("article");
  item.className = "notebook";
  item.dataset.id = producto.id;

  const filas = producto.specs
    .map(
      (fila) => `
        <li>
          <span>${fila.dato}</span> ${fila.valor}
        </li>
      `,
    )
    .join("");

  item.innerHTML = `
    <img
      class="notebook__foto"
      src="${producto.foto}"
      alt="${producto.alt}"
      width="${producto.ancho}"
      height="${producto.alto}"
      loading="lazy"
    />
    <div class="notebook__datos">
      <h3 class="notebook__nombre">${producto.nombre}</h3>
      <p class="notebook__uso">${producto.uso}</p>
      <ul class="specs">${filas}</ul>
      <div class="producto__pie">
        <p class="notebook__precio">${formatearPrecio.format(producto.precio)}</p>
        <p class="producto__stock ${claseStock(producto)}">${textoStock(producto)}</p>
      </div>
      <a class="producto__consultar" href="#contacto">Consultar por esta notebook</a>
    </div>
  `;

  return item;
}

function dibujarCatalogo() {
  listaComponentes.replaceChildren(...catalogo.componentes.map(tarjetaComponente));
  listaComponentes.setAttribute("aria-busy", "false");
  listaComponentes.classList.remove("productos--cargando");

  listaNotebooks.replaceChildren(...catalogo.notebooks.map(tarjetaNotebook));
}

/* ============================================================================
   4. ARRANQUE
   El `<script>` lleva `defer`, así que el HTML ya está leído cuando esto
   corre: podemos buscar los elementos sin esperar `DOMContentLoaded`.
   ============================================================================ */

async function iniciar() {
  mostrarEsqueletos();

  try {
    catalogo = await cargarCatalogo();
    dibujarCatalogo();
  } catch (error) {
    mostrarErrorCatalogo(error);
  }
}

iniciar();
