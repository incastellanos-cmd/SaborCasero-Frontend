import { Link, useNavigate } from 'react-router-dom';
import { useCarrito } from '../context/CarritoContext';
import { useAuth } from '../context/authSession';

const Navbar = () => {
  const { cantidadTotal } = useCarrito();
  const { usuario, rol, roles, logout } = useAuth();
  const navigate = useNavigate();

  const salir = async () => {
    const cerrada = await logout();
    navigate('/login', {
      replace: true,
      state: cerrada ? null : { errorSesion: 'No se confirmó el cierre en el servidor. Vuelve a intentarlo cuando haya conexión.' },
    });
  };

  if (rol === 'vendedor') {
    return (
      <nav className="navbar navbar-light bg-light shadow-sm">
        <div className="container d-flex flex-wrap gap-2">
          <span className="navbar-brand fw-bold">SaborCasero</span>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/catalogo" className="btn btn-outline-success">Productos</Link>
            <Link to="/pedidos" className="btn btn-outline-success">Pedidos</Link>
            <button className="btn btn-outline-secondary" type="button" onClick={salir}>Cerrar sesión</button>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light shadow-sm">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">SaborCasero</Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav me-auto">
            <li className="nav-item">
              <Link className="nav-link" to="/">Home</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/nosotros">Nosotros</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/blog">Blog</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/categorias">Categorías</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/ofertas">Ofertas</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/contacto">Contacto</Link>
            </li>
          </ul>
          <div className="d-flex align-items-center">
            {usuario ? (
              <>
                <span className="me-2 small text-muted">{usuario.nombre} · {roles[rol] ?? rol}</span>
                <Link to={rol === 'admin' ? '/admin' : '/pedidos'} className="btn btn-outline-success me-2">Pedidos</Link>
                {rol === 'cliente' && (
                  <Link to="/carrito" className="btn btn-success me-2">🛒 Carrito ({cantidadTotal})</Link>
                )}
                <button className="btn btn-outline-secondary" onClick={salir}>Salir</button>
              </>
            ) : (
              <Link to="/login" className="btn btn-success">Iniciar sesión</Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;