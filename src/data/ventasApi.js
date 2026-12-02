import { formatoTotal } from './pedidosApi';

export function obtenerReporteVentas(solicitar, desde, hasta, signal) {
  const parametros = new URLSearchParams({ desde, hasta });
  return solicitar('/api/v1/ventas/reportes?' + parametros.toString(), { signal });
}

export function prepararDevolucion(form, detalle) {
  const detallePedidoId = Number(form.detallePedidoId);
  const cantidad = Number(form.cantidad);
  const motivo = String(form.motivo ?? '').trim();

  if (!detalle || detalle.id !== detallePedidoId) {
    throw new Error('Selecciona un producto del pedido.');
  }
  if (!Number.isSafeInteger(cantidad) || cantidad <= 0 || cantidad > detalle.cantidadDisponible) {
    throw new Error('La cantidad debe estar entre 1 y las unidades disponibles para devolución.');
  }
  if (motivo.length > 500) throw new Error('El motivo admite hasta 500 caracteres.');

  return { detallePedidoId, cantidad, motivo };
}

export function registrarDevolucion(solicitar, pedidoId, body) {
  return solicitar('/api/v1/ventas/' + pedidoId + '/devoluciones', { method: 'POST', body });
}

export function listarDevolucionesPedido(solicitar, pedidoId, signal) {
  return solicitar('/api/v1/ventas/' + pedidoId + '/devoluciones', { signal });
}

export function errorVentas(error, operacion) {
  const mensajes = {
    400: 'Revisa el rango de fechas y los datos de la devolución.',
    401: 'La sesión expiró. Vuelve a iniciar sesión.',
    403: 'Solo un administrador puede consultar reportes o registrar devoluciones.',
    404: 'El pedido o producto ya no está disponible.',
    409: operacion === 'devolucion'
      ? 'El pedido debe estar entregado y la cantidad no puede superar lo aún disponible para devolución.'
      : 'No se pudo consultar el reporte. Revisa las fechas e inténtalo nuevamente.',
  };
  return mensajes[error.status] ?? 'No se pudo completar la solicitud. Revisa la conexión e inténtalo nuevamente.';
}

export { formatoTotal };
