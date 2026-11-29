import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthContext } from './authSession';
import { authRequest, conBloqueoSesion, errorHttp, solicitudAutenticada } from './sesionApi';
import { ROLES } from '../data/roles';

const SESION_CERRADA = 'sc_sesion_cerrada';
const API_ROLES = {
  CLIENTE: 'cliente',
  VENDEDOR: 'vendedor',
  ADMINISTRADOR: 'admin',
  MESERO: 'recepcion',
  COCINERO: 'chef',
  JEFE_COCINA: 'jefe_cocina',
  REPARTIDOR: 'delivery',
};
const roles = { ...ROLES, vendedor: 'Vendedor', recepcion: 'Mesero', chef: 'Cocinero', jefe_cocina: 'Jefe de cocina', delivery: 'Repartidor' };

function perfil(usuario) {
  return { ...usuario, rol: API_ROLES[usuario.rol] ?? null, usuario: usuario.email };
}

export const AuthProvider = ({ children }) => {
  const [sesion, setSesion] = useState(null);
  const [verificando, setVerificando] = useState(true);
  const actual = useRef(null);
  const generacion = useRef(0);
  const pendiente = useRef(null);

  const actualizar = useCallback((datos) => {
    const siguiente = datos && {
      token: datos.token,
      usuario: perfil(datos.usuario),
      expiresAt: Date.now() + datos.expiresIn * 1000,
    };
    actual.current = siguiente;
    setSesion(siguiente);
    return siguiente;
  }, []);

  const renovar = useCallback((tokenAnterior) => {
    const turno = generacion.current;
    if (localStorage.getItem(SESION_CERRADA)) return Promise.resolve(null);
    if (tokenAnterior && actual.current?.token !== tokenAnterior) {
      return Promise.resolve(actual.current?.token ?? null);
    }
    if (pendiente.current?.turno === turno) return pendiente.current.promesa;

    const promesa = Promise.resolve().then(() => conBloqueoSesion(() => {
      if (turno !== generacion.current || localStorage.getItem(SESION_CERRADA)) return null;
      return authRequest('renovar');
    })).then((datos) => {
      if (turno !== generacion.current || !datos) return null;
      if (actual.current && actual.current.usuario.id !== datos.usuario.id) {
        actualizar(null);
        return null;
      }
      return actualizar(datos).token;
    }).catch(() => {
      if (turno === generacion.current) {
        localStorage.setItem(SESION_CERRADA, '1');
        actualizar(null);
      }
      return null;
    }).finally(() => {
      if (pendiente.current?.promesa === promesa) pendiente.current = null;
    });
    pendiente.current = { turno, promesa };
    return promesa;
  }, [actualizar]);

  useEffect(() => {
    for (const key of ['sc_sesion', 'sc_usuarios', 'sc_roles']) localStorage.removeItem(key);
    sessionStorage.removeItem('sc_api_session');
    let montado = true;

    renovar().finally(() => {
      if (montado) setVerificando(false);
    });

    const sincronizar = ({ key, newValue }) => {
      if (key === SESION_CERRADA && newValue) {
        generacion.current++;
        actualizar(null);
      }
    };
    window.addEventListener('storage', sincronizar);
    return () => {
      montado = false;
      window.removeEventListener('storage', sincronizar);
    };
  }, [actualizar, renovar]);

  useEffect(() => {
    if (!sesion) return;
    const restante = sesion.expiresAt - Date.now();
    const anticipacion = Math.min(30000, restante / 2);
    const timer = setTimeout(() => renovar(sesion.token), Math.max(1000, restante - anticipacion));
    return () => clearTimeout(timer);
  }, [sesion, renovar]);

  const login = async (email, password) => {
    const turno = ++generacion.current;
    await conBloqueoSesion(async () => {
      const respuesta = await authRequest('login', { email: email.trim(), password });
      if (turno !== generacion.current) return;
      localStorage.removeItem(SESION_CERRADA);
      actualizar(respuesta);
    });
  };

  const logout = useCallback(async () => {
    generacion.current++;
    localStorage.setItem(SESION_CERRADA, '1');
    actualizar(null);
    try {
      await conBloqueoSesion(() => authRequest('logout'));
      return true;
    } catch {
      return false;
    }
  }, [actualizar]);

  const solicitar = useCallback(async (ruta, opciones = {}) => {
    const token = actual.current?.token;
    const turno = generacion.current;
    if (!token) throw errorHttp(401);
    try {
      return await solicitudAutenticada(ruta, opciones, token, (anterior) =>
        turno === generacion.current ? renovar(anterior) : null);
    } catch (error) {
      if (error.status === 401 && turno === generacion.current && actual.current) {
        await logout();
      }
      throw error;
    }
  }, [logout, renovar]);

  return (
    <AuthContext.Provider value={{
      usuario: sesion?.usuario ?? null,
      rol: sesion?.usuario.rol ?? null,
      roles,
      verificando,
      login,
      logout,
      solicitar,
      registrar: (datos) => authRequest('registro', datos),
    }}>
      {children}
    </AuthContext.Provider>
  );
};
