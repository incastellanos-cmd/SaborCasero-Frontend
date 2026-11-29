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
  const productos = await solicitar('/api/v1/productos', signal);
  return productos.map(adaptarProducto);
}

export async function buscarProducto(id, signal) {
  const producto = await solicitar('/api/v1/productos/' + encodeURIComponent(id), signal);
  return adaptarProducto(producto);
}

export function listarProductosAdmin(solicitar, signal) {
  return solicitar('/api/v1/productos', { signal });
}

export function prepararProductoAdmin(form) {
  const codigo = form.codigo.trim();
  const nombre = form.nombre.trim();
  const categoria = form.categoria.trim();
  if (!codigo || !nombre || !categoria) throw new Error('Completa el código, el nombre y la categoría.');

  if ([codigo, nombre, categoria].some((valor) => valor.length > 255)) {
    throw new Error('El código, el nombre y la categoría admiten hasta 255 caracteres.');
  }

  const precioTexto = String(form.precio).trim();
  const precio = Number(precioTexto);
  const stock = Number(form.stock);
  const tiempoPreparacion = Number(form.tiempoPreparacion);
  if (!/^\d+(\.\d{1,2})?$/.test(precioTexto) || precio <= 0 || precio > 9999999999.99) {
    throw new Error('Ingresa un precio positivo de hasta 10 dígitos enteros y 2 decimales.');
  }
  if (String(form.stock).trim() === '' || !Number.isInteger(stock) || stock < 0 || stock > 2147483647) {
    throw new Error('El stock debe ser un entero entre 0 y 2147483647.');
  }
  if (!Number.isInteger(tiempoPreparacion) || tiempoPreparacion <= 0 || tiempoPreparacion > 2147483647) {
    throw new Error('El tiempo de preparación debe ser un entero positivo válido.');
  }

  return { codigo, nombre, categoria, precio, stock, tiempoPreparacion };
}

export function guardarProductoAdmin(solicitar, id, body) {
  return solicitar(id === null ? '/api/v1/productos' : '/api/v1/productos/' + id, {
    method: id === null ? 'POST' : 'PUT',
    body,
  });
}

export function eliminarProductoAdmin(solicitar, id) {
  return solicitar('/api/v1/productos/' + id, { method: 'DELETE' });
}

export function errorProductoAdmin(error, operacion) {
  if (error.status === 409 && operacion === 'eliminar') {
    return 'No se puede eliminar el producto porque está asociado a un pedido o a otros datos.';
  }
  if (error.status >= 500 && operacion === 'eliminar') {
    return 'El servidor no confirmó la eliminación. Si el producto está asociado a un pedido, debe conservarse.';
  }
  const mensajes = {
    400: 'Revisa los campos del producto.',
    401: 'La sesión expiró. Vuelve a iniciar sesión.',
    403: 'Tu cuenta no tiene permiso para gestionar productos.',
    404: 'El producto ya no está disponible. Actualiza la tabla.',
    409: 'El código comercial ya está en uso.',
  };
  return mensajes[error.status] ?? 'No se pudo completar la solicitud. Revisa la conexión y actualiza la tabla antes de reintentar.';
}
