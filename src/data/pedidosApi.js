export function prepararPedido(clienteId, items, metodoEntrega, direccion, telefono) {
  if (!items.length) throw new Error('Tu carrito está vacío.');
  if (metodoEntrega === 'delivery' && !direccion.trim()) {
    throw new Error('Ingresa la dirección de entrega.');
  }
  const productos = new Map();
  for (const { id, cantidad } of items) {
    if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(cantidad) || cantidad <= 0) {
      throw new Error('Revisa el carrito. Quita los artículos antiguos y agrégalos de nuevo desde el catálogo.');
    }
    productos.set(id, (productos.get(id) ?? 0) + cantidad);
  }

  const delivery = metodoEntrega === 'delivery';
  return {
    clienteId,
    tipo: delivery ? 'DELIVERY' : 'SALA',
    direccion: delivery ? direccion.trim() : null,
    observaciones: telefono.trim() ? 'Teléfono de contacto: ' + telefono.trim() : null,
    productos: [...productos].map(([productoId, cantidad]) => ({ productoId, cantidad })),
  };
}

export const formatoTotal = (total) => '$' + Number(total).toLocaleString('es-CL');

export const estadosPedido = {
  RECIBIDO: ['Recibido', 'secondary'],
  EN_PREPARACION: ['En preparación', 'warning'],
  LISTO_PARA_ENTREGAR: ['Listo para entregar', 'info'],
  EN_CAMINO: ['En camino', 'primary'],
  ENTREGADO: ['Entregado', 'success'],
};