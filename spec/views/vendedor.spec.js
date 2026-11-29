import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Rutas } from '../../src/App.jsx';
import { AuthContext } from '../../src/context/authSession';
import { CarritoProvider } from '../../src/context/CarritoContext.jsx';

vi.mock('../../src/data/useProductos', () => ({
  useProductos: () => ({
    estado: 'listo',
    datos: { id: 2, nombre: 'Pastel de choclo', categoria: 'Plato fuerte', precio: 8500, stock: 5, tiempo_prep: 15 },
  }),
}));

function vista(ruta, rol = 'vendedor') {
  return renderToStaticMarkup(createElement(AuthContext.Provider, {
    value: { rol, usuario: { nombre: 'Cuenta de prueba' }, roles: { vendedor: 'Vendedor' } },
  }, createElement(CarritoProvider, null,
    createElement(MemoryRouter, { initialEntries: [ruta] }, createElement(Rutas)))));
}

describe('navegación de VENDEDOR', () => {
  it('muestra los accesos de consulta y oculta las acciones de compra', () => {
    const html = vista('/producto/2');
    expect(html).toContain('Pastel de choclo');
    expect(html).toContain('href="/catalogo"');
    expect(html).toContain('href="/pedidos"');
    expect(html).toContain('Cerrar sesión');
    expect(html).not.toContain('Agregar al carrito');
    expect(html).not.toMatch(/href="\/(?:admin|carrito|checkout|contacto)"/);
  });

  it.each(['/admin', '/carrito', '/checkout', '/contacto', '/compra/exitosa'])(
    'bloquea el acceso directo a %s',
    (ruta) => expect(vista(ruta)).toContain('No tienes permiso'),
  );

  it('mantiene la acción de compra en la ficha de un cliente', () => {
    expect(vista('/producto/2', 'cliente')).toContain('Agregar al carrito');
  });
});
