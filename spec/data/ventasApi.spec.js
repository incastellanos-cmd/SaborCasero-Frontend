import { describe, expect, it, vi } from 'vitest';
import {
  listarDevolucionesPedido, obtenerReporteVentas, prepararDevolucion, registrarDevolucion,
} from '../../src/data/ventasApi';

describe('reportes y devoluciones', () => {
  it('consulta reportes por rango de fechas a través del alias del Gateway', async () => {
    const solicitar = vi.fn().mockResolvedValue({ totalNeto: 4000 });
    await expect(obtenerReporteVentas(solicitar, '2026-12-01', '2026-12-31'))
      .resolves.toEqual({ totalNeto: 4000 });
    expect(solicitar).toHaveBeenCalledWith(
      '/api/v1/ventas/reportes?desde=2026-12-01&hasta=2026-12-31',
      { signal: undefined },
    );
  });

  it('valida cantidades y vincula la devolución a una línea del pedido', () => {
    const detalle = { id: 8, cantidadDisponible: 3 };
    expect(prepararDevolucion(
      { detallePedidoId: '8', cantidad: '2', motivo: ' Sin abrir ' },
      detalle,
    )).toEqual({ detallePedidoId: 8, cantidad: 2, motivo: 'Sin abrir' });
    expect(() => prepararDevolucion({ detallePedidoId: '8', cantidad: '4' }, detalle)).toThrow();
    expect(() => prepararDevolucion({ detallePedidoId: '9', cantidad: '1' }, detalle)).toThrow();
  });

  it('usa POST para registrar una devolución y GET para consultar su historial', async () => {
    const solicitar = vi.fn().mockResolvedValue([]);
    const body = { detallePedidoId: 8, cantidad: 1, motivo: '' };
    await registrarDevolucion(solicitar, 42, body);
    await listarDevolucionesPedido(solicitar, 42);

    expect(solicitar).toHaveBeenNthCalledWith(1, '/api/v1/ventas/42/devoluciones', { method: 'POST', body });
    expect(solicitar).toHaveBeenNthCalledWith(2, '/api/v1/ventas/42/devoluciones', { signal: undefined });
  });
});
