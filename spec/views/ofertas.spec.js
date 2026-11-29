import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Ofertas from '../../src/views/Ofertas.jsx';

vi.mock('../../src/data/useProductos', () => ({
  useProductos: () => ({
    estado: 'listo',
    datos: [{ id: 42, nombre: 'Producto sin descuento', precio: 9500 }],
  }),
}));

describe('vista de ofertas', () => {
  it('muestra el estado sin ofertas cuando el catálogo no devuelve descuentos', () => {
    const html = renderToStaticMarkup(createElement(Ofertas));

    expect(html).toContain('Por ahora no hay productos en oferta.');
    expect(html).not.toContain('Producto sin descuento');
  });
});
