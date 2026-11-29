import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from './authSession';
import { ROLES } from '../data/roles';

const SESSION_KEY = 'sc_api_session';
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

async function authRequest(path, options) {
  const response = await fetch('/api/auth/' + path, options);
  if (!response.ok) {
    throw Object.assign(new Error('La solicitud de autenticación no se completó.'), { status: response.status });
  }
  return response.json();
}

function enviarDatos(path, datos) {
  return authRequest(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });
}

function perfil(usuario) {
  return { ...usuario, rol: API_ROLES[usuario.rol] ?? null, usuario: usuario.email };
}

function leerSesion() {
  try {
    const guardada = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    return guardada?.token && guardada.expiresAt > Date.now() ? guardada : null;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [sesionInicial] = useState(leerSesion);
  const [sesion, setSesion] = useState(null);
  const [verificando, setVerificando] = useState(Boolean(sesionInicial));

  useEffect(() => {
    for (const key of ['sc_sesion', 'sc_usuarios', 'sc_roles']) localStorage.removeItem(key);

    if (!sesionInicial) {
      sessionStorage.removeItem(SESSION_KEY);
      return;
    }

    const controller = new AbortController();
    authRequest('me', {
      headers: { Authorization: 'Bearer ' + sesionInicial.token },
      signal: controller.signal,
    }).then((usuario) => {
      if (!controller.signal.aborted) setSesion({ ...sesionInicial, usuario: perfil(usuario) });
    }).catch(() => {
      if (!controller.signal.aborted) sessionStorage.removeItem(SESSION_KEY);
    }).finally(() => {
      if (!controller.signal.aborted) setVerificando(false);
    });
    return () => controller.abort();
  }, [sesionInicial]);

  useEffect(() => {
    if (!sesion) return;
    const timer = setTimeout(() => {
      sessionStorage.removeItem(SESSION_KEY);
      setSesion(null);
    }, Math.max(0, sesion.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [sesion]);

  const login = async (email, password) => {
    const respuesta = await enviarDatos('login', { email: email.trim(), password });
    const usuario = await authRequest('me', { headers: { Authorization: 'Bearer ' + respuesta.token } });
    const datos = { token: respuesta.token, expiresAt: Date.now() + respuesta.expiresIn * 1000 };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(datos));
    setSesion({ ...datos, usuario: perfil(usuario) });
  };

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setSesion(null);
  }, []);

  const token = sesion?.token;
  const solicitar = useCallback(async (ruta, { signal, body, method = body ? 'POST' : 'GET' } = {}) => {
    if (!token) throw Object.assign(new Error('La sesión no está disponible.'), { status: 401 });

    const headers = { Authorization: 'Bearer ' + token };
    if (body) headers['Content-Type'] = 'application/json';
    const respuesta = await fetch(ruta, {
      method,
      headers,
      signal,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (respuesta.status === 401 && leerSesion()?.token === token) logout();
    if (!respuesta.ok) throw Object.assign(new Error('La solicitud no se completó.'), { status: respuesta.status });
    return respuesta.status === 204 ? undefined : respuesta.json();
  }, [token, logout]);

  return (
    <AuthContext.Provider value={{
      usuario: sesion?.usuario ?? null,
      rol: sesion?.usuario.rol ?? null,
      roles,
      verificando,
      login,
      logout,
      solicitar,
      registrar: (datos) => enviarDatos('registro', datos),
    }}>
      {children}
    </AuthContext.Provider>
  );
};