import { describe, expect, it } from 'vitest';
import { prepararPedido } from '../../src/data/pedidosApi';

describe('contrato de creación de pedidos', () => {
  it('usa el cliente autenticado y consolida las cantidades por id de MySQL', () => {
    const items = [{ id: 3, cantidad: 1, precio: 25 }, { id: 3, cantidad: 2 }];
    expect(prepararPedido(8, items, 'delivery', ' Calle Principal 10 ', '')).toEqual({
      clienteId: 8,
      tipo: 'DELIVERY',
      direccion: 'Calle Principal 10',
      observaciones: null,
      productos: [{ productoId: 3, cantidad: 3 }],
    });
  });

  it('envía SALA para un pedido en el local y descarta la dirección de delivery', () => {
    expect(prepararPedido(8, [{ id: 3, cantidad: 1 }], 'sala', 'Calle Principal', ''))
      .toMatchObject({ tipo: 'SALA', direccion: null });
  });

  it('rechaza ítems locales antiguos sin un id de MySQL', () => {
    expect(() => prepararPedido(8, [{ id: 'PR001', cantidad: 1 }], 'sala', '', ''))
      .toThrow('Revisa el carrito');
  });
});