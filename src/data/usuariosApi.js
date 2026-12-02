export const ROLES_SISTEMA = [
  ['CLIENTE', 'Cliente'],
  ['VENDEDOR', 'Vendedor'],
  ['MESERO', 'Mesero'],
  ['COCINERO', 'Cocinero'],
  ['JEFE_COCINA', 'Jefe de cocina'],
  ['REPARTIDOR', 'Repartidor'],
  ['ADMINISTRADOR', 'Administrador'],
];

export function listarUsuariosAdmin(solicitar, signal) {
  return solicitar('/api/v1/cuentas', { signal });
}

export function prepararUsuarioAdmin(form, editando) {
  const nombre = String(form.nombre ?? '').trim();
  const email = String(form.email ?? '').trim().toLowerCase();
  const password = String(form.password ?? '');
  const roles = new Set(ROLES_SISTEMA.map(([rol]) => rol));

  if (!nombre || !email) throw new Error('Completa el nombre y el correo.');
  if (nombre.length > 255 || email.length > 255) {
    throw new Error('El nombre y el correo admiten hasta 255 caracteres.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Ingresa un correo válido.');
  }
  if (!roles.has(form.rol)) throw new Error('Selecciona un rol válido.');
  if (editando === null && password.length < 8) {
    throw new Error('La contraseña debe tener al menos 8 caracteres.');
  }
  if (password && (password.length < 8 || new TextEncoder().encode(password).length > 72)) {
    throw new Error('La contraseña debe tener entre 8 y 72 bytes UTF-8.');
  }

  return {
    nombre,
    email,
    password,
    telefono: String(form.telefono ?? '').trim(),
    direccion: String(form.direccion ?? '').trim(),
    rol: form.rol,
    activo: editando === null ? true : form.activo === true || form.activo === 'true',
  };
}

export function guardarUsuarioAdmin(solicitar, id, body) {
  return solicitar(id === null ? '/api/v1/cuentas' : '/api/v1/cuentas/' + id, {
    method: id === null ? 'POST' : 'PUT',
    body,
  });
}

export function eliminarUsuarioAdmin(solicitar, id) {
  return solicitar('/api/v1/cuentas/' + id, { method: 'DELETE' });
}

export function errorUsuarioAdmin(error, operacion) {
  const mensajes = {
    400: 'Revisa los datos. La contraseña debe tener al menos 8 caracteres.',
    401: 'La sesión expiró. Vuelve a iniciar sesión.',
    403: 'Solo un administrador puede gestionar usuarios.',
    404: 'El usuario ya no está disponible. Actualiza la tabla.',
    409: operacion === 'eliminar'
      ? 'No se puede desactivar esta cuenta (no desactives tu propia cuenta ni al último administrador).'
      : 'El correo ya está registrado o no se puede quitar el último administrador.',
  };
  return mensajes[error.status] ?? 'No se pudo completar la solicitud. Revisa la conexión y actualiza la tabla antes de reintentar.';
}
