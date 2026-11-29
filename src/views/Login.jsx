import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authSession';

const Login = () => {
  const { usuario: sesion, verificando, login } = useAuth();
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const location = useLocation();
  const destino = sesion?.rol === 'vendedor'
    ? '/catalogo'
    : location.state?.desde || (sesion?.rol === 'cliente' ? '/' : sesion?.rol === 'admin' ? '/admin' : '/pedidos');

  if (verificando) return <p className="container mt-4" role="status">Verificando sesión…</p>;
  if (sesion) return <Navigate to={destino} replace />;

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await login(email, clave);
    } catch (fallo) {
      setError(fallo.status === 401 ? 'Correo o contraseña incorrectos.' : 'No se pudo iniciar sesión. Intenta nuevamente.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="container mt-5" style={{ maxWidth: 420 }}>
      <h1 className="mb-3">Iniciar sesión</h1>
      {location.state?.aviso && <p className="alert alert-success">{location.state.aviso}</p>}
      {location.state?.errorSesion && <p className="alert alert-warning" role="alert">{location.state.errorSesion}</p>}
      <form onSubmit={enviar}>
        <div className="mb-3">
          <label htmlFor="email" className="form-label">Correo electrónico</label>
          <input id="email" type="email" autoComplete="username" maxLength={255} className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus required />
        </div>
        <div className="mb-3">
          <label htmlFor="clave" className="form-label">Contraseña</label>
          <input id="clave" type="password" autoComplete="current-password" maxLength={72} className="form-control" value={clave} onChange={(e) => setClave(e.target.value)} required />
        </div>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <button className="btn btn-success w-100" type="submit" disabled={enviando}>{enviando ? "Ingresando…" : "Entrar"}</button>
      </form>
      <p className="mt-3">¿No tienes cuenta? <Link to="/registro">Regístrate</Link>.</p>
    </div>
  );
};

export default Login;
