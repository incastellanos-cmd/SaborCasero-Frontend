import { Link } from 'react-router-dom';
import { useProductos } from '../data/useProductos';
import EstadoProductos from '../components/EstadoProductos';
import ImagenProducto from '../components/ImagenProducto';
import { obtenerPrecioFinal } from '../data/tienda';

const Ofertas = () => {
  const { datos = [], estado } = useProductos();
  const productos = datos.filter(
    (producto) => producto.precioOferta > 0 && producto.precioOferta < producto.precio
  );

  return (
    <main className="container py-4">
      <h1>Ofertas</h1>
      <p className="text-muted">Aprovecha los precios especiales de nuestros productos.</p>
      <EstadoProductos estado={estado} vacio={datos.length === 0}>
        {productos.length === 0 ? (
          <p className="alert alert-info">Por ahora no hay productos en oferta.</p>
        ) : (
          <div className="row g-4">
            {productos.map((producto) => (
              <div className="col-12 col-md-6 col-lg-4" key={producto.id}>
                <article className="card h-100">
                  <ImagenProducto producto={producto} className="card-img-top" />
                  <div className="card-body d-flex flex-column">
                    <span className="badge bg-danger align-self-start mb-2">Oferta</span>
                    <h2 className="h5 card-title">{producto.nombre}</h2>
                    <p className="mb-3">
                      <del className="text-muted me-2">${producto.precio.toLocaleString('es-CL')}</del>
                      <strong>${obtenerPrecioFinal(producto).toLocaleString('es-CL')}</strong>
                    </p>
                    <Link className="btn btn-success mt-auto" to={`/producto/${producto.id}`}>
                      Ver producto
                    </Link>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}
      </EstadoProductos>
    </main>
  );
};

export default Ofertas;
