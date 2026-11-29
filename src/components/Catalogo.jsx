import { Link } from 'react-router-dom';
import { useProductos } from '../data/useProductos';
import EstadoProductos from './EstadoProductos';
import ImagenProducto from './ImagenProducto';

function Catalogo() {
  const { datos: productos = [], estado } = useProductos();

  return (
    <div className="container mt-4">
      <h2>Catálogo de productos</h2>

      <EstadoProductos estado={estado} vacio={productos.length === 0}>
        <div className="row">
          {productos.map((producto) => (
            <div className="col-md-4 mb-4" key={producto.id}>
              <div className="card h-100">
                <ImagenProducto producto={producto} className="card-img-top" />

                <div className="card-body">
                  <h5 className="card-title">{producto.nombre}</h5>

                  <p className="card-text">
                    Categoría: {producto.categoria}
                  </p>

                  <p className="card-text">
                    Precio: ${producto.precio.toLocaleString("es-CL")}
                  </p>

                  <p className="card-text">
                    Tiempo de preparación: {producto.tiempo_prep} minutos
                  </p>

                  <Link className="btn btn-success" to={'/producto/' + producto.id}>Ver producto</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </EstadoProductos>
    </div>
  );
}

export default Catalogo;
