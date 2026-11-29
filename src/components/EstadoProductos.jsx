export default function EstadoProductos({ estado, vacio, children }) {
  if (estado === 'cargando') return <p role="status">Cargando productos…</p>;
  if (estado === 'noEncontrado') return <h2>Producto no encontrado</h2>;
  if (estado === 'error') return <p className="alert alert-danger" role="alert">No se pudieron cargar los productos. Comprueba tu conexión e inténtalo de nuevo.</p>;
  if (vacio) return <p className="alert alert-info">Por ahora no hay productos disponibles.</p>;
  return children;
}
