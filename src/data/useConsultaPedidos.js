import { useEffect, useState } from 'react';
import { useAuth } from '../context/authSession';

export function useConsultaPedidos(ruta) {
  const { solicitar } = useAuth();
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    if (!ruta) return;

    const controller = new AbortController();
    solicitar(ruta, { signal: controller.signal }).then((datos) => {
      if (!controller.signal.aborted) setResultado({ ruta, solicitar, datos });
    }).catch((error) => {
      if (!controller.signal.aborted) setResultado({ ruta, solicitar, error });
    });
    return () => controller.abort();
  }, [ruta, solicitar]);

  return resultado?.ruta === ruta && resultado?.solicitar === solicitar ? resultado : {};
}