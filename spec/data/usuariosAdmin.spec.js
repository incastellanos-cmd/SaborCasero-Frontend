import { describe, expect, it, vi } from 'vitest';
import {
  eliminarUsuarioAdmin, errorUsuarioAdmin, guardarUsuarioAdmin,
  listarUsuariosAdmin, prepararUsuarioAdmin,
} from '../../src/data/usuariosApi';

const formulario = {
  nombre: '  Ana Pérez ', email: ' ANA@EXAMPLE.CL ', password: 'clave-segura',
  telefono: '123', direccion: 'Centro', rol: 'VENDEDOR', activo: true,
};

describe('CRUD de usuarios del administrador', () => {
  it('lista usuarios usando la sesión autenticada', async () => {
    const signal = new AbortController().signal;
    const solicitar = vi.fn().mockResolvedValue([]);

    await expect(listarUsuariosAdmin(solicitar, signal)).resolves.toEqual([]);
    expect(solicitar).toHaveBeenCalledWith('/api/v1/cuentas', { signal });
  });

  it('normaliza y valida los datos antes de crear o actualizar', () => {
    expect(prepararUsuarioAdmin(formulario, null)).toEqual({
      nombre: 'Ana Pérez', email: 'ana@example.cl', password: 'clave-segura',
      telefono: '123', direccion: 'Centro', rol: 'VENDEDOR', activo: true,
    });
    expect(prepararUsuarioAdmin({ ...formulario, password: '' }, 7).password).toBe('');
  });

  it.each([
    { nombre: ' ' }, { email: 'invalido' }, { password: 'corta' },
    { rol: 'SUPERUSUARIO' }, { nombre: 'n'.repeat(256) },
  ])('rechaza datos de usuario inválidos %o', (cambio) => {
    expect(() => prepararUsuarioAdmin({ ...formulario, ...cambio }, null)).toThrow();
  });

  it('usa POST al crear, PUT al editar y DELETE para desactivar', async () => {
    const solicitar = vi.fn().mockResolvedValue(undefined);
    const body = prepararUsuarioAdmin(formulario, null);

    await guardarUsuarioAdmin(solicitar, null, body);
    await guardarUsuarioAdmin(solicitar, 7, body);
    await eliminarUsuarioAdmin(solicitar, 7);

    expect(solicitar).toHaveBeenNthCalledWith(1, '/api/v1/cuentas', { method: 'POST', body });
    expect(solicitar).toHaveBeenNthCalledWith(2, '/api/v1/cuentas/7', { method: 'PUT', body });
    expect(solicitar).toHaveBeenNthCalledWith(3, '/api/v1/cuentas/7', { method: 'DELETE' });
  });

  it('explica fallos de permisos y conflictos', () => {
    expect(errorUsuarioAdmin({ status: 403 }, 'guardar')).toContain('administrador');
    expect(errorUsuarioAdmin({ status: 409 }, 'eliminar')).toContain('último administrador');
  });
});
