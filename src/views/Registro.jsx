import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authSession';

const VACIO = { clave: '', confirmarClave: '', nombre: '', email: '', telefono: '', direccion: '' };

const Registro = () => {
  const { usuario, verificando, registrar } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(VACIO);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (verificando) return <p className="container mt-4" role="status">Verificando sesión…</p>;
  if (usuario) return <Navigate to="/" replace />;

  const actualizar = (campo) => (e) => setForm((anterior) => ({ ...anterior, [campo]: e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    if (form.clave !== form.confirmarClave) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (!form.nombre.trim() || new TextEncoder().encode(form.clave).length > 72) {
      setError('Ingresa un nombre y una contraseña de hasta 72 bytes.');
      return;
    }

    setEnviando(true);
    try {
      await registrar({
        nombre: form.nombre.trim(),
        email: form.email.trim(),
        password: form.clave,
        telefono: form.telefono.trim() || null,
        direccion: form.direccion.trim() || null,
      });
      navigate('/login', { replace: true, state: { aviso: 'Tu cuenta fue creada. Inicia sesión con tu correo electrónico.' } });
    } catch (fallo) {
      const mensajes = {
        400: 'Revisa los datos ingresados.',
        409: 'Ese correo ya está registrado.',
      };
      setError(mensajes[fallo.status] ?? 'No se pudo crear la cuenta. Intenta nuevamente.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="container my-5" style={{ maxWidth: 620 }}>
      <h1 className="mb-4">Crear cuenta</h1>
      <form className="card card-body text-start" onSubmit={enviar}>
        <div className="mb-3">
          <label className="form-label" htmlFor="registro-nombre">Nombre completo</label>
          <input id="registro-nombre" className="form-control" maxLength={255} value={form.nombre} onChange={actualizar('nombre')} required />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="registro-email">Correo electrónico</label>
          <input id="registro-email" className="form-control" type="email" autoComplete="email" maxLength={255} value={form.email} onChange={actualizar('email')} required />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="registro-telefono">Teléfono</label>
          <input id="registro-telefono" className="form-control" type="tel" autoComplete="tel" value={form.telefono} onChange={actualizar('telefono')} maxLength={255} />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="registro-direccion">Dirección de entrega</label>
          <input id="registro-direccion" className="form-control" autoComplete="street-address" value={form.direccion} onChange={actualizar('direccion')} maxLength={255} />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="registro-clave">Contraseña</label>
          <input id="registro-clave" className="form-control" type="password" autoComplete="new-password" minLength={8} maxLength={72} value={form.clave} onChange={actualizar('clave')} required />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="registro-confirmar">Confirmar contraseña</label>
          <input id="registro-confirmar" className="form-control" type="password" autoComplete="new-password" value={form.confirmarClave} onChange={actualizar('confirmarClave')} required />
        </div>
        {error && <p className="alert alert-danger py-2">{error}</p>}
        <button className="btn btn-success" type="submit" disabled={enviando}>{enviando ? "Creando cuenta…" : "Crear cuenta"}</button>
        <p className="mt-3 mb-0">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>.</p>
      </form>
    </main>
  );
};

export default Registro;
