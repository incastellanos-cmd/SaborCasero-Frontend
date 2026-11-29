import { createContext, useContext, useEffect, useState } from 'react';

import { obtenerPrecioFinal } from '../data/tienda';
import { useAuth } from './authSession';

const CLAVE_CARRITO = 'sc_carrito';
const leer = (clave) => {
  try {
    const valor = JSON.parse(localStorage.getItem(clave));
    return Array.isArray(valor) ? valor : [];
  } catch {
    return [];
  }
};

const CarritoContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useCarrito = () => useContext(CarritoContext);

export const CarritoProvider = ({ children }) => {
  const [items, setItems] = useState(() => leer(CLAVE_CARRITO));
  const { rol } = useAuth();

  useEffect(() => {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items));
  }, [items]);

  const agregar = (producto) => {
    if ((rol && rol !== 'cliente') || producto.stock <= 0) return;
    setItems((prev) => {
      const existente = prev.find((i) => i.id === producto.id);
      if (existente) {
        if (existente.cantidad >= producto.stock) return prev;
        return prev.map((i) => (i.id === producto.id ? { ...i, stock: producto.stock, cantidad: i.cantidad + 1 } : i));
      }
      return [
        ...prev,
        {
          id: producto.id,
          nombre: producto.nombre,
          precio: obtenerPrecioFinal(producto),
          precioOriginal: producto.precio,
          imagen: producto.imagen,
          stock: producto.stock,
          cantidad: 1,
        },
      ];
    });
  };

  const cambiarCantidad = (id, cantidad) => {
    setItems((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, cantidad: Math.min(cantidad, i.stock) } : i))
        .filter((i) => i.cantidad > 0)
    );
  };

  const quitar = (id) => setItems((prev) => prev.filter((i) => i.id !== id));
  const vaciar = () => setItems([]);

  const total = items.reduce((suma, i) => suma + i.precio * i.cantidad, 0);
  const cantidadTotal = items.reduce((suma, i) => suma + i.cantidad, 0);

  const confirmarItems = (enviados) => {
    setItems((actuales) => actuales.flatMap((item) => {
      const enviado = enviados.find(({ id }) => id === item.id);
      const cantidad = item.cantidad - (enviado?.cantidad ?? 0);
      return cantidad > 0 ? [{ ...item, cantidad }] : [];
    }));
  };

  return (
    <CarritoContext.Provider
      value={{
        items,
        total,
        cantidadTotal,
        agregar,
        cambiarCantidad,
        quitar,
        vaciar,
        confirmarItems,
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
};
