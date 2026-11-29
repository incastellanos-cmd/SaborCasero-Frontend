import { useEffect, useState } from 'react';
import { buscarProducto, listarProductos } from './productosApi';

export function useProductos(id) {
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const consulta = id === undefined
      ? listarProductos(controller.signal)
      : buscarProducto(id, controller.signal);

    consulta.then((datos) => {
      if (!controller.signal.aborted) setResultado({ id, datos, estado: 'listo' });
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setResultado({ id, estado: error.status === 404 && id !== undefined ? 'noEncontrado' : 'error' });
      }
    });
    return () => controller.abort();
  }, [id]);

  return resultado?.id === id && resultado ? resultado : { estado: 'cargando' };
}
