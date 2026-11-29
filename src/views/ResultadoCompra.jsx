import { Link, useSearchParams } from 'react-router-dom';
import DetallesPedido from '../components/DetallesPedido';
import { estadosPedido, formatoTotal } from '../data/pedidosApi';
import { useConsultaPedidos } from '../data/useConsultaPedidos';

const ResultadoCompra = ({ tipo }) => {
  const [params] = useSearchParams();
  const id = params.get('pedido');
  const ruta = tipo === 'exitosa' && /^[1-9]\d*$/.test(id ?? '') ? '/api/v1/pedidos/' + id : null;
  const { datos: pedido, error } = useConsultaPedidos(ruta);

  return (
    <main className="container py-5" style={{ maxWidth: 720 }}>
      {!ruta && <h1 className="h3">No se encontró el resumen de la compra</h1>}
      {ruta && !pedido && !error && <p role="status">Consultando el pedido…</p>}
      {error && <p className="alert alert-danger" role="alert">No se pudo consultar el pedido. Revisa Mis pedidos.</p>}
      {pedido && (
        <>
          <div className="alert alert-success" role="status">
            <h1 className="h3">¡Pedido registrado!</h1>
            <p className="mb-0">Tu pedido #{pedido.id} fue registrado correctamente.</p>
          </div>
          <section className="card card-body mb-4">
            <h2 className="h5">Resumen del pedido</h2>
            <DetallesPedido id={pedido.id} />
            <p>Entrega: {pedido.tipo === 'DELIVERY' ? 'Delivery' : 'En el local'}</p>
            <p>Estado: {estadosPedido[pedido.estado]?.[0] ?? pedido.estado}</p>
            <p className="fw-bold mb-0">Total: {formatoTotal(pedido.total)}</p>
          </section>
        </>
      )}
      <div className="d-flex flex-wrap gap-2">
        <Link className="btn btn-success" to="/pedidos">Ver mis pedidos</Link>
        <Link className="btn btn-outline-secondary" to="/">Volver al inicio</Link>
      </div>
    </main>
  );
};

export default ResultadoCompra;