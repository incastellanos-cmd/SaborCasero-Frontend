export function errorHttp(status) {
  return Object.assign(new Error('La solicitud no se completó.'), { status });
}

export async function authRequest(path, body) {
  const headers = { 'X-Sabor-Sesion': '1' };
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/v1/sesion/' + path, {
    method: 'POST',
    credentials: 'same-origin',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw errorHttp(response.status);
  return response.status === 204 ? undefined : response.json();
}

export function conBloqueoSesion(accion) {
  return globalThis.navigator?.locks
    ? navigator.locks.request('saborcasero-sesion', accion)
    : accion();
}

export async function solicitudAutenticada(ruta, opciones, token, renovar) {
  const { signal, body, method = body ? 'POST' : 'GET' } = opciones;
  const enviar = (acceso) => fetch(ruta, {
    method,
    signal,
    headers: {
      Authorization: 'Bearer ' + acceso,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let respuesta = await enviar(token);
  if (respuesta.status === 401 && !signal?.aborted) {
    const nuevoToken = await renovar(token);
    if (nuevoToken && !signal?.aborted) respuesta = await enviar(nuevoToken);
  }
  if (!respuesta.ok) throw errorHttp(respuesta.status);
  return respuesta.status === 204 ? undefined : respuesta.json();
}
