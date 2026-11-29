import { describe, expect, it, vi } from 'vitest';
import {
  eliminarProductoAdmin, errorProductoAdmin, guardarProductoAdmin,
  listarProductosAdmin, prepararProductoAdmin,
} from '../../src/data/productosApi';

const formulario = {
  id: 42, codigo: ' PR99 ', nombre: ' Producto de prueba ', categoria: ' Prueba ',
  precio: '1234.50', stock: '0', tiempoPreparacion: '5', imagen: '/foto.jpg',
};

describe('CRUD de productos del administrador', () => {
  it('consulta el catálogo con el cliente autenticado', async () => {
    const signal = new AbortController().signal;
    const datos = [{ id: 42, codigo: 'PR99' }];
    const solicitar = vi.fn().mockResolvedValue(datos);
    await expect(listarProductosAdmin(solicitar, signal)).resolves.toEqual(datos);
    expect(solicitar).toHaveBeenCalledWith('/api/v1/productos', { signal });
  });

  it('envía el código comercial en el cuerpo y reserva el id para la ruta de edición', async () => {
    const solicitar = vi.fn().mockResolvedValue({ id: 42 });
    const body = prepararProductoAdmin(formulario);
    expect(body).toEqual({
      codigo: 'PR99', nombre: 'Producto de prueba', categoria: 'Prueba',
      precio: 1234.5, stock: 0, tiempoPreparacion: 5,
    });
    await guardarProductoAdmin(solicitar, null, body);
    await guardarProductoAdmin(solicitar, 42, body);
    expect(solicitar).toHaveBeenNthCalledWith(1, '/api/v1/productos', { method: 'POST', body });
    expect(solicitar).toHaveBeenNthCalledWith(2, '/api/v1/productos/42', { method: 'PUT', body });
  });

  it.each([
    { codigo: ' ' }, { nombre: '' }, { categoria: '' }, { precio: '0' },
    { precio: '1.001' }, { precio: '10000000000' }, { stock: '' },
    { stock: '-1' }, { stock: '0.5' }, { tiempoPreparacion: '0' }, { tiempoPreparacion: '1.5' },
  ])('rechaza datos inválidos antes de enviar %o', (cambio) => {
    expect(() => prepararProductoAdmin({ ...formulario, ...cambio })).toThrow();
  });

  it('acepta una eliminación sin cuerpo y propaga el conflicto de la API', async () => {
    const conflicto = { status: 409 };
    const solicitar = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(conflicto);
    await expect(eliminarProductoAdmin(solicitar, 42)).resolves.toBeUndefined();
    expect(solicitar).toHaveBeenCalledWith('/api/v1/productos/42', { method: 'DELETE' });
    await expect(eliminarProductoAdmin(solicitar, 42)).rejects.toBe(conflicto);
    expect(errorProductoAdmin(conflicto, 'eliminar')).toContain('asociado a un pedido');
    expect(errorProductoAdmin(conflicto, 'guardar')).toContain('código comercial');
    expect(errorProductoAdmin({ status: 500 }, 'eliminar')).toContain('no confirmó');
  });

  it.each([[400, 'campos'], [401, 'sesión'], [403, 'permiso'], [404, 'disponible']])(
    'explica el error HTTP %i', (status, texto) => {
      expect(errorProductoAdmin({ status }, 'guardar')).toContain(texto);
    },
  );
});
