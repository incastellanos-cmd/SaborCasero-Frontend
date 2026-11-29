import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authSession';

const RutaProtegida = ({ roles, children }) => {
  const { rol, verificando } = useAuth();
  const location = useLocation();

  if (verificando) return <p className="container mt-4" role="status">Verificando sesión…</p>;
  if (!rol) return <Navigate to="/login" replace state={{ desde: location.pathname + location.search }} />;
  if (roles && !roles.includes(rol)) {
    return (
      <div className="container mt-4">
        <div className="alert alert-warning">No tienes permiso para ver esta página.</div>
      </div>
    );
  }
  return children;
};

export default RutaProtegida;
