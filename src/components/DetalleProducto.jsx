import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useProductos } from '../data/useProductos';
import EstadoProductos from './EstadoProductos';
import ImagenProducto from './ImagenProducto';
import { useCarrito } from "../context/CarritoContext";
import { useAuth } from "../context/authSession";
import { obtenerPrecioFinal } from "../data/tienda";

function DetalleProducto() {
  const { id } = useParams();
  const { agregar } = useCarrito();
  const { usuario, rol, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { datos: producto, estado } = useProductos(id);

  const agregarAlCarrito = () => {
    if (rol !== "cliente") {
      // Una sesión de otro rol cerraría el paso a /login, así que se cierra primero
      if (usuario) logout();
      navigate("/login", { state: { desde: location.pathname } });
      return;
    }
    agregar(producto);
  };

  if (!producto) {
    return (
      <div className="container mt-4">
        <EstadoProductos estado={estado} />
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-md-6">
          <ImagenProducto producto={producto} className="img-fluid rounded" />
        </div>

        <div className="col-md-6">
          <h1>{producto.nombre}</h1>
          <p>Categoría: {producto.categoria}</p>
          <h3>
            Precio:{' '}
            {producto.precioOferta < producto.precio && (
              <del className="text-muted me-1">${producto.precio.toLocaleString("es-CL")}</del>
            )}
            ${obtenerPrecioFinal(producto).toLocaleString("es-CL")}
          </h3>
          <p>
            Tiempo de preparación: {producto.tiempo_prep} minutos
          </p>
          <p>Stock disponible: {producto.stock}</p>

          {rol !== 'vendedor' && (
            <button className="btn btn-success" onClick={agregarAlCarrito} disabled={producto.stock <= 0}>
              {producto.stock > 0 ? "Agregar al carrito" : "Sin stock"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default DetalleProducto;