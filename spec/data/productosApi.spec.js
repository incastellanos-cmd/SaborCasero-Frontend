import { afterEach, describe, expect, it, vi } from 'vitest';
import { buscarProducto, listarProductos } from '../../src/data/productosApi';

const producto = {
  id: 42, codigo: 'PR001', nombre: 'Pastel de choclo', categoria: 'Plato fuerte',
  precio: 8500, stock: 3, tiempoPreparacion: 15,
};

afterEach(() => vi.unstubAllGlobals());

describe('API de productos', () => {
  it('usa los datos del listado y asocia la foto por código sin reemplazar el id', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify([producto])));
    vi.stubGlobal('fetch', fetch);
    const signal = new AbortController().signal;

    await expect(listarProductos(signal)).resolves.toEqual([{
      id: 42, codigo: 'PR001', nombre: 'Pastel de choclo', categoria: 'Plato fuerte',
      precio: 8500, stock: 3, tiempo_prep: 15, imagen: '/imagenes/pastel-de-choclo.jpg',
    }]);
    expect(fetch).toHaveBeenCalledWith('/api/v1/productos', { signal });
  });

  it('consulta el detalle por id y distingue un producto inexistente', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetch);

    await expect(buscarProducto(42)).rejects.toMatchObject({ status: 404 });
    expect(fetch).toHaveBeenCalledWith('/api/v1/productos/42', { signal: undefined });
  });

  it('mantiene un catálogo vacío sin agregar registros locales', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]')));
    await expect(listarProductos()).resolves.toEqual([]);
  });
});
