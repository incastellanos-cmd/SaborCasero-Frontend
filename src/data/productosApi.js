const imagenes = new Map([
  ['PR001', '/imagenes/pastel-de-choclo.jpg'],
  ['PR002', '/imagenes/cazuela-de-vacuno.jpg'],
  ['PR003', '/imagenes/completo-italiano.jpg'],
  ['PR004', '/imagenes/churrasco-italiano.jpg'],
  ['PR005', '/imagenes/ensalada-chilena.jpg'],
  ['PR006', '/imagenes/jugo-de-frutilla.jpg'],
]);

function adaptarProducto({ id, codigo, nombre, categoria, precio, stock, tiempoPreparacion }) {
  return {
    id,
    codigo,
    nombre,
    categoria,
    precio: Number(precio),
    stock,
    tiempo_prep: tiempoPreparacion,
    imagen: imagenes.get(codigo) ?? null,
  };
}

async function solicitar(ruta, signal) {
  const respuesta = await fetch(ruta, { signal });
  if (!respuesta.ok) {
    throw Object.assign(new Error('No se pudo consultar el catálogo.'), { status: respuesta.status });
  }
  return respuesta.json();
}

export async function listarProductos(signal) {
  const productos = await solicitar('/api/productos', signal);
  return productos.map(adaptarProducto);
}

export async function buscarProducto(id, signal) {
  const producto = await solicitar('/api/productos/' + encodeURIComponent(id), signal);
  return adaptarProducto(producto);
}
