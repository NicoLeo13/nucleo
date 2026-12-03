/* ============================================================================
   Núcleo · script.js
   ----------------------------------------------------------------------------
   Todo el JavaScript de la página, en el orden en que se lee:

   1. Datos y utilidades
   2. Cargar los datos (async / await)
   3. Dibujar los productos en el DOM
   4. El carrito (localStorage) y la compra
   5. El formulario de contacto
   6. Eventos
   7. Arranque

   Los componentes se leen de `productos.json` y las notebooks llegan desde una
   API REST pública con `fetch`. Por eso la página necesita un servidor local
   (`python3 -m http.server 8000`): desde `file://` el navegador bloquea la
   lectura del JSON.
   ============================================================================ */

"use strict";

/* ============================================================================
   1. DATOS Y UTILIDADES
   ============================================================================ */

// Los dos catálogos. Los componentes salen del JSON y las notebooks de la API.
let catalogo = { componentes: [], notebooks: [] };

// El carrito guarda solo el id y la cantidad: {"id": "rtx-4090", "cantidad": 2}.
// El nombre y el precio salen del catálogo, así no se duplican datos.
let carrito = [];

// Nombre de la llave con la que el carrito se guarda en el navegador.
const CLAVE_CARRITO = "nucleo:carrito";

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

// Referencias al carrito.
const botonCarrito = $("#abrir-carrito");
const contadorCarrito = $("#contador-carrito");
const panelCarrito = $("#carrito");
const velo = $("#velo");
const botonCerrar = $("#cerrar-carrito");
const listaCarrito = $("#carrito-lista");
const carritoVacio = $("#carrito-vacio");
const carritoPie = $("#carrito-pie");
const totalCarrito = $("#carrito-total");
const botonComprar = $("#comprar");
const aviso = $("#aviso");

/* ============================================================================
   2. CARGAR LOS DATOS (async / await)
   `fetch` pide datos por la red. `await` espera la respuesta sin bloquear el
   resto de la página: mientras llega, el navegador sigue vivo.

   Los componentes son ocho, siempre los mismos, y viven en el repositorio.
   Las notebooks se piden a una API REST pública (DummyJSON) para tener un
   catálogo que no hay que mantener a mano.
   ============================================================================ */

const API_NOTEBOOKS =
  "https://dummyjson.com/products/category/laptops?limit=6";

async function cargarComponentes() {
  const respuesta = await fetch("productos.json");

  // `fetch` no falla solo porque el servidor responda con un error:
  // hay que mirar `respuesta.ok`.
  if (!respuesta.ok) {
    throw new Error(`El servidor respondió ${respuesta.status}`);
  }

  const datos = await respuesta.json();
  return datos.componentes;
}

async function cargarNotebooks() {
  const respuesta = await fetch(API_NOTEBOOKS);

  if (!respuesta.ok) {
    throw new Error(`La API respondió ${respuesta.status}`);
  }

  const datos = await respuesta.json();

  // La API devuelve los campos con otros nombres. `adaptarNotebook` los
  // traduce a la misma forma que usan los componentes, así las dos tarjetas
  // se dibujan con el mismo código.
  return datos.products.map(adaptarNotebook);
}

// La API devuelve la garantía en inglés. Traducimos los valores conocidos.
const GARANTIAS = {
  "1 year warranty": "1 año",
  "2 year warranty": "2 años",
  "3 year warranty": "3 años",
  "5 year warranty": "5 años",
  "Lifetime warranty": "De por vida",
  "No warranty": "Sin garantía",
};

function adaptarNotebook(producto) {
  return {
    id: `api-${producto.id}`,
    nombre: producto.title,
    precio: producto.price,
    foto: producto.thumbnail,
    alt: `Notebook ${producto.title}`,
    stock: producto.stock,
    uso: `Notebook ${producto.brand} para trabajo y estudio.`,
    specs: [
      { dato: "Marca", valor: producto.brand ?? "Sin dato" },
      {
        dato: "Garantía",
        valor: GARANTIAS[producto.warrantyInformation] ?? "Consultar",
      },
      { dato: "Valoración", valor: `${producto.rating} de 5` },
    ],
  };
}

// Mientras los productos viajan, mostramos tarjetas grises del mismo tamaño.
function mostrarEsqueletosComponentes() {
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

function mostrarEsqueletosNotebooks() {
  const esqueleto = () => {
    const item = document.createElement("article");
    item.className = "notebook notebook--esqueleto";
    item.innerHTML = `
      <div class="esqueleto esqueleto--foto"></div>
      <div class="esqueleto esqueleto--titulo"></div>
      <div class="esqueleto esqueleto--texto"></div>
      <div class="esqueleto esqueleto--precio"></div>
    `;
    return item;
  };

  listaNotebooks.replaceChildren(esqueleto(), esqueleto());
  listaNotebooks.setAttribute("aria-busy", "true");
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

  // Sin catálogo no hay precios ni nombres: el carrito no puede funcionar.
  // Lo desactivamos para no mostrar un carrito vacío que confunda.
  botonCarrito.disabled = true;
}

// Si la API de notebooks no responde, la sección queda con un aviso y un botón
// para volver a intentar. Así el resto de la página sigue funcionando.
function mostrarErrorNotebooks(error) {
  console.error("No se pudo cargar la lista de notebooks:", error);

  listaNotebooks.setAttribute("aria-busy", "false");

  const mensaje = document.createElement("div");
  mensaje.className = "estado estado--error";

  const titulo = document.createElement("strong");
  titulo.textContent = "No pudimos cargar las notebooks.";

  const detalle = document.createElement("span");
  detalle.textContent = "Revisá la conexión y probá otra vez.";

  const reintentar = document.createElement("button");
  reintentar.className = "boton boton--chico";
  reintentar.type = "button";
  reintentar.id = "reintentar-notebooks";
  reintentar.textContent = "Reintentar";

  mensaje.append(titulo, detalle, reintentar);
  listaNotebooks.replaceChildren(mensaje);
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

    <div class="producto__acciones">
      <button
        class="boton boton--chico boton--ancho"
        type="button"
        data-agregar="${producto.id}"
        ${producto.stock === 0 ? "disabled" : ""}
      >
        ${producto.stock === 0 ? "Sin stock" : "Agregar al carrito"}
      </button>
      <a class="producto__consultar" href="#contacto">Consultar</a>
    </div>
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
      <div class="producto__acciones">
        <button
          class="boton boton--chico boton--ancho"
          type="button"
          data-agregar="${producto.id}"
          ${producto.stock === 0 ? "disabled" : ""}
        >
          ${producto.stock === 0 ? "Sin stock" : "Agregar al carrito"}
        </button>
        <a class="producto__consultar" href="#contacto">Consultar</a>
      </div>
    </div>
  `;

  return item;
}

function dibujarComponentes() {
  listaComponentes.replaceChildren(...catalogo.componentes.map(tarjetaComponente));
  listaComponentes.setAttribute("aria-busy", "false");
  listaComponentes.classList.remove("productos--cargando");
}

function dibujarNotebooks() {
  listaNotebooks.replaceChildren(...catalogo.notebooks.map(tarjetaNotebook));
  listaNotebooks.setAttribute("aria-busy", "false");
}

// Se usa cuando la API falló y la persona toca "Reintentar".
async function reintentarNotebooks() {
  mostrarEsqueletosNotebooks();

  try {
    catalogo.notebooks = await cargarNotebooks();
    dibujarNotebooks();

    // Puede haber productos de la API guardados en el carrito: ahora que
    // conocemos sus precios, los volvemos a dibujar.
    normalizarCarrito();
    guardarCarrito();
    dibujarCarrito();
  } catch (error) {
    mostrarErrorNotebooks(error);
  }
}

/* ============================================================================
   4. EL CARRITO (localStorage) Y LA COMPRA
   El carrito es una lista de `{ id, cantidad }`. Se guarda como texto JSON en
   localStorage: `JSON.stringify` lo convierte a texto y `JSON.parse` lo
   devuelve a objeto. Así sigue ahí aunque se recargue la página.
   ============================================================================ */

function leerCarrito() {
  try {
    const guardado = localStorage.getItem(CLAVE_CARRITO);
    if (!guardado) return [];

    const datos = JSON.parse(guardado);

    // Nunca confiamos del todo en lo guardado: puede ser viejo o estar roto.
    return datos.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        Number.isInteger(item.cantidad) &&
        item.cantidad > 0,
    );
  } catch (error) {
    console.warn("No pudimos leer el carrito guardado:", error);
    return [];
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
  } catch (error) {
    console.warn("No pudimos guardar el carrito:", error);
  }
}

function productoPorId(id) {
  return (
    catalogo.componentes.find((producto) => producto.id === id) ??
    catalogo.notebooks.find((producto) => producto.id === id) ??
    null
  );
}

// Si el catálogo cambió, descartamos ids que ya no existen y ajustamos las
// cantidades al stock disponible.
function normalizarCarrito() {
  carrito = leerCarrito()
    .map((item) => {
      const producto = productoPorId(item.id);
      if (!producto) return null;

      const cantidad = Math.min(item.cantidad, producto.stock);
      return cantidad > 0 ? { id: item.id, cantidad } : null;
    })
    .filter(Boolean);
}

function unidadesEnCarrito() {
  return carrito.reduce((suma, item) => suma + item.cantidad, 0);
}

function totalDelCarrito() {
  return carrito.reduce((suma, item) => {
    const producto = productoPorId(item.id);
    return suma + (producto ? producto.precio * item.cantidad : 0);
  }, 0);
}

function lineaCarrito(item) {
  const producto = productoPorId(item.id);
  const fila = document.createElement("li");
  fila.className = "linea-carrito";

  fila.innerHTML = `
    <img
      class="linea-carrito__foto"
      src="${producto.foto}"
      alt=""
      width="64"
      height="64"
      loading="lazy"
    />
    <div class="linea-carrito__datos">
      <p class="linea-carrito__nombre">${producto.nombre}</p>
      <p class="linea-carrito__precio">${formatearPrecio.format(producto.precio)} c/u</p>
      <div class="cantidad">
        <button
          class="cantidad__boton"
          type="button"
          data-accion="menos"
          data-id="${producto.id}"
          aria-label="Quitar una unidad de ${producto.nombre}"
        >
          −
        </button>
        <span class="cantidad__valor">${item.cantidad}</span>
        <button
          class="cantidad__boton"
          type="button"
          data-accion="mas"
          data-id="${producto.id}"
          aria-label="Agregar una unidad de ${producto.nombre}"
          ${item.cantidad >= producto.stock ? "disabled" : ""}
        >
          +
        </button>
      </div>
    </div>
    <button
      class="linea-carrito__quitar"
      type="button"
      data-accion="quitar"
      data-id="${producto.id}"
      aria-label="Sacar ${producto.nombre} del carrito"
    >
      ×
    </button>
  `;

  return fila;
}

function dibujarCarrito() {
  const unidades = unidadesEnCarrito();

  contadorCarrito.textContent = unidades;
  contadorCarrito.hidden = unidades === 0;
  botonCarrito.setAttribute(
    "aria-label",
    unidades === 0
      ? "Abrir carrito"
      : `Abrir carrito, ${unidades} ${unidades === 1 ? "producto" : "productos"}`,
  );

  const hayProductos = carrito.length > 0;
  carritoVacio.hidden = hayProductos;
  listaCarrito.hidden = !hayProductos;
  carritoPie.hidden = !hayProductos;

  totalCarrito.textContent = formatearPrecio.format(totalDelCarrito());
  listaCarrito.replaceChildren(...carrito.map(lineaCarrito));
}

function agregarAlCarrito(id) {
  const producto = productoPorId(id);
  if (!producto) return;

  const linea = carrito.find((item) => item.id === id);
  const cantidadActual = linea ? linea.cantidad : 0;

  if (producto.stock === 0) {
    mostrarAviso(`${producto.nombre} no tiene stock.`);
    return;
  }

  if (cantidadActual >= producto.stock) {
    mostrarAviso(`Ya tenés todas las unidades de ${producto.nombre}.`);
    return;
  }

  if (linea) {
    linea.cantidad += 1;
  } else {
    carrito.push({ id, cantidad: 1 });
  }

  guardarCarrito();
  dibujarCarrito();
  mostrarAviso(`Agregaste ${producto.nombre} al carrito.`);
}

function cambiarCantidad(id, cambio) {
  const linea = carrito.find((item) => item.id === id);
  const producto = productoPorId(id);
  if (!linea || !producto) return;

  const nuevaCantidad = linea.cantidad + cambio;

  // Bajar de uno significa sacar el producto.
  if (nuevaCantidad < 1) {
    quitarDelCarrito(id);
    return;
  }

  if (nuevaCantidad > producto.stock) {
    mostrarAviso(`No quedan más unidades de ${producto.nombre}.`);
    return;
  }

  linea.cantidad = nuevaCantidad;
  guardarCarrito();
  dibujarCarrito();
}

function quitarDelCarrito(id) {
  const producto = productoPorId(id);

  carrito = carrito.filter((item) => item.id !== id);
  guardarCarrito();
  dibujarCarrito();

  if (producto) mostrarAviso(`Sacaste ${producto.nombre} del carrito.`);
}

function vaciarCarrito() {
  if (carrito.length === 0) return;

  // `confirm` devuelve true si la persona acepta y false si cancela.
  if (!window.confirm("¿Seguro que querés vaciar el carrito?")) return;

  carrito = [];
  guardarCarrito();
  dibujarCarrito();
  mostrarAviso("El carrito quedó vacío.");
}

// Devuelve una promesa que se resuelve sola después de unos milisegundos.
// Es la forma más corta de simular la espera de un servidor.
function esperar(milisegundos) {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

// `async` permite usar `await` adentro. El botón se bloquea mientras la
// promesa está pendiente para que nadie compre dos veces sin querer.
async function finalizarCompra() {
  if (carrito.length === 0) return;

  const total = totalDelCarrito();

  botonComprar.disabled = true;
  botonComprar.textContent = "Procesando…";

  try {
    await esperar(1200);

    carrito = [];
    guardarCarrito();
    dibujarCarrito();
    cerrarCarrito();
    mostrarAviso(`Compra simulada por ${formatearPrecio.format(total)}. ¡Gracias!`);
  } catch (error) {
    console.error("Falló la compra simulada:", error);
    mostrarAviso("No pudimos terminar la compra. Probá de nuevo.");
  } finally {
    // `finally` corre siempre: con éxito o con error.
    botonComprar.disabled = false;
    botonComprar.textContent = "Finalizar compra";
  }
}

function abrirCarrito() {
  panelCarrito.classList.add("carrito--abierto");
  velo.classList.add("velo--visible");
  panelCarrito.setAttribute("aria-hidden", "false");
  botonCarrito.setAttribute("aria-expanded", "true");
  document.body.classList.add("sin-scroll");

  // Si había un aviso en pantalla, lo escondemos: el panel ya cuenta todo.
  aviso.classList.remove("aviso--visible");

  // Llevamos el foco al botón de cerrar para poder salir con el teclado.
  botonCerrar.focus();
}

function cerrarCarrito() {
  panelCarrito.classList.remove("carrito--abierto");
  velo.classList.remove("velo--visible");
  panelCarrito.setAttribute("aria-hidden", "true");
  botonCarrito.setAttribute("aria-expanded", "false");
  document.body.classList.remove("sin-scroll");
  botonCarrito.focus();
}

let temporizadorAviso;
function mostrarAviso(mensaje) {
  aviso.textContent = mensaje;
  aviso.classList.add("aviso--visible");

  // Si aparece otro aviso, reiniciamos el reloj del anterior.
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(
    () => aviso.classList.remove("aviso--visible"),
    2800,
  );
}

/* ============================================================================
   5. EL FORMULARIO DE CONTACTO
   El formulario no se envía a ningún servidor: validamos acá y mostramos el
   resultado. Es una demostración, igual que la compra del carrito.
   ============================================================================ */

const formulario = $("#formulario-contacto");
const estadoFormulario = $("#formulario-estado");

const campos = {
  nombre: $("#nombre"),
  email: $("#email"),
  mensaje: $("#mensaje"),
};

// Un correo tiene que tener algo, una arroba, un dominio y un punto.
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

// Cada campo sabe cómo revisarse y qué decir si está mal.
const VALIDADORES = {
  nombre: (valor) =>
    valor.trim().length >= 2 ? "" : "Escribí tu nombre (dos letras o más).",
  email: (valor) =>
    CORREO_VALIDO.test(valor.trim())
      ? ""
      : "Escribí un correo válido, por ejemplo nombre@correo.com.",
  mensaje: (valor) =>
    valor.trim().length >= 10
      ? ""
      : "Contanos qué necesitás (al menos 10 caracteres).",
};

function marcarCampo(campo, mensaje) {
  // `aria-invalid` pinta el borde de rojo y avisa a los lectores de pantalla.
  campo.setAttribute("aria-invalid", mensaje ? "true" : "false");
  $(`#error-${campo.id}`).textContent = mensaje;
}

function validarCampo(campo) {
  const mensaje = VALIDADORES[campo.id](campo.value);
  marcarCampo(campo, mensaje);
  return mensaje === "";
}

function validarFormulario() {
  const resultados = Object.values(campos).map(validarCampo);
  return resultados.every(Boolean);
}

function limpiarErrores() {
  Object.values(campos).forEach((campo) => {
    campo.removeAttribute("aria-invalid");
    $(`#error-${campo.id}`).textContent = "";
  });
}

function mostrarEstadoFormulario(mensaje, tipo) {
  estadoFormulario.textContent = mensaje;
  estadoFormulario.className = "formulario__estado";
  if (tipo) estadoFormulario.classList.add(`formulario__estado--${tipo}`);
}

formulario.addEventListener("submit", (evento) => {
  // Sin esto el navegador recargaría la página y perderíamos lo escrito.
  evento.preventDefault();

  if (!validarFormulario()) {
    mostrarEstadoFormulario("Revisá los campos marcados.", "error");

    const primero = Object.values(campos).find(
      (campo) => campo.getAttribute("aria-invalid") === "true",
    );
    primero?.focus();
    return;
  }

  const nombre = campos.nombre.value.trim().split(" ")[0];
  mostrarEstadoFormulario(
    `¡Gracias, ${nombre}! Recibimos tu consulta y te respondemos dentro del día hábil.`,
    "ok",
  );

  formulario.reset();
  limpiarErrores();
});

// Mientras se escribe, el error del campo se corrige solo. Al salir del campo
// se valida igual, para avisar si quedó vacío.
Object.values(campos).forEach((campo) => {
  campo.addEventListener("input", () => {
    mostrarEstadoFormulario("");
    if (campo.getAttribute("aria-invalid") === "true") validarCampo(campo);
  });

  campo.addEventListener("blur", () => validarCampo(campo));
});

/* ============================================================================
   6. EVENTOS
   Un solo `click` en todo el documento escucha a los botones que se crean
   después, aunque no existan todavía cuando arranca la página.
   ============================================================================ */

document.addEventListener("click", (evento) => {
  const botonAgregar = evento.target.closest("[data-agregar]");
  if (botonAgregar) {
    agregarAlCarrito(botonAgregar.dataset.agregar);
    return;
  }

  const botonAccion = evento.target.closest("[data-accion]");
  if (botonAccion) {
    const { accion, id } = botonAccion.dataset;
    if (accion === "mas") cambiarCantidad(id, 1);
    if (accion === "menos") cambiarCantidad(id, -1);
    if (accion === "quitar") quitarDelCarrito(id);
    return;
  }

  if (evento.target.closest("#abrir-carrito")) {
    abrirCarrito();
    return;
  }

  if (evento.target.closest("#cerrar-carrito") || evento.target.closest("#velo")) {
    cerrarCarrito();
    return;
  }

  if (evento.target.closest("#vaciar-carrito")) {
    vaciarCarrito();
    return;
  }

  if (evento.target.closest("#comprar")) {
    finalizarCompra();
    return;
  }

  if (evento.target.closest("#reintentar-notebooks")) {
    reintentarNotebooks();
  }
});

document.addEventListener("keydown", (evento) => {
  const abierto = panelCarrito.classList.contains("carrito--abierto");
  if (!abierto) return;

  if (evento.key === "Escape") {
    cerrarCarrito();
    return;
  }

  // Con el carrito abierto, el Tab no se escapa hacia la página de atrás.
  if (evento.key === "Tab") {
    const enfocables = [
      ...panelCarrito.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((elemento) => elemento.closest("[hidden]") === null);

    if (enfocables.length === 0) {
      evento.preventDefault();
      return;
    }

    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];

    if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  }
});

/* ============================================================================
   7. ARRANQUE
   El `<script>` lleva `defer`, así que el HTML ya está leído cuando esto
   corre: podemos buscar los elementos sin esperar `DOMContentLoaded`.
   ============================================================================ */

async function iniciar() {
  mostrarEsqueletosComponentes();
  mostrarEsqueletosNotebooks();

  // Pedimos las dos fuentes a la vez. `allSettled` espera a las dos y no
  // corta todo si una falla: cada sección muestra su propio estado.
  const [componentes, notebooks] = await Promise.allSettled([
    cargarComponentes(),
    cargarNotebooks(),
  ]);

  if (componentes.status === "fulfilled") {
    catalogo.componentes = componentes.value;
    dibujarComponentes();
  } else {
    mostrarErrorCatalogo(componentes.reason);
  }

  if (notebooks.status === "fulfilled") {
    catalogo.notebooks = notebooks.value;
    dibujarNotebooks();
  } else {
    mostrarErrorNotebooks(notebooks.reason);
  }

  // El carrito se lee recién ahora: para dibujarlo hacen falta los precios
  // y los nombres del catálogo. Si el catálogo no cargó, no lo tocamos.
  if (catalogo.componentes.length > 0) {
    normalizarCarrito();
    guardarCarrito();
    dibujarCarrito();
  }
}

iniciar();
