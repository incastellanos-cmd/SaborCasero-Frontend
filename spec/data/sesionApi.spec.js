import { afterEach, describe, expect, it, vi } from 'vitest';
import { authRequest, solicitudAutenticada } from '../../src/context/sesionApi';

afterEach(() => vi.unstubAllGlobals());

describe('renovación de la sesión', () => {
  it('solicita la renovación mediante cookie sin enviar el token de renovación en el cuerpo', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);

    await authRequest('renovar');
    expect(fetch).toHaveBeenCalledWith('/api/v1/auth/renovar', {
      method: 'POST', credentials: 'same-origin', headers: { 'X-Sabor-Sesion': '1' }, body: undefined,
    });
  });

  it('reintenta una sola vez con el acceso renovado', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));
    const renovar = vi.fn().mockResolvedValue('acceso-nuevo');
    vi.stubGlobal('fetch', fetch);

    await expect(solicitudAutenticada('/api/v1/pedidos', {}, 'acceso-anterior', renovar))
      .rejects.toMatchObject({ status: 401 });
    expect(renovar).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][1].headers.Authorization).toBe('Bearer acceso-nuevo');
  });

  it('entrega el resultado cuando la solicitud renovada tiene éxito', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response('{"id":1}'));
    vi.stubGlobal('fetch', fetch);
    await expect(solicitudAutenticada('/api/v1/pedidos', {}, 'acceso', async () => 'nuevo'))
      .resolves.toEqual({ id: 1 });
  });

  it('no reintenta si no se renueva la sesión', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));
    vi.stubGlobal('fetch', fetch);
    await expect(solicitudAutenticada('/api/v1/pedidos', {}, 'acceso', async () => null))
      .rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('no intenta renovar ante un permiso denegado', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
    const renovar = vi.fn();
    await expect(solicitudAutenticada('/api/v1/productos', {}, 'acceso', renovar))
      .rejects.toMatchObject({ status: 403 });
    expect(renovar).not.toHaveBeenCalled();
  });

  it('acepta el cierre de sesión sin cuerpo de respuesta', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(authRequest('logout')).resolves.toBeUndefined();
  });
});
