import { useState } from 'react';
import { Link } from 'react-router-dom';
import DetallesPedido from '../components/DetallesPedido';
import { useAuth } from '../context/authSession';
import { estadosPedido, formatoTotal } from '../data/pedidosApi';
import { useConsultaPedidos } from '../data/useConsultaPedidos';

function TarjetaPedido({ pedido, esCliente }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, color] = estadosPedido[pedido.estado] ?? [pedido.estado, 'secondary'];

  return (
    <div className="card mb-3 shadow-sm">
      <div className="card-header d-flex justify-content-between align-items-center">
        <strong>Pedido #{pedido.id}{!esCliente && ' · Cliente #' + pedido.clienteId}</strong>
        <span className={'badge bg-' + color}>{estado}</span>
      </div>
      <div className="card-body">
        <p className="small text-muted mb-2">{new Date(pedido.fecha).toLocaleString('es-CL')} · {pedido.tipo === 'DELIVERY' ? 'Delivery' : 'En el local'}</p>
        <p className="fw-bold">Total: {formatoTotal(pedido.total)}</p>
        <button className="btn btn-outline-success" type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
          {abierto ? 'Ocultar detalles' : 'Ver detalles'}
        </button>
        {abierto && <div className="mt-3"><DetallesPedido id={pedido.id} /></div>}
      </div>
    </div>
  );
}

const Pedidos = ({ integrado = false }) => {
  const { rol, roles } = useAuth();
  const { datos: pedidos, error } = useConsultaPedidos('/api/v1/pedidos');
  const esCliente = rol === 'cliente';

  return (
    <div className={integrado ? undefined : 'container mt-4'}>
      {!integrado && <h1>{esCliente ? 'Mis pedidos' : 'Pedidos — ' + (roles[rol] ?? rol)}</h1>}
      {error && <p className="alert alert-danger" role="alert">{error.status === 403 ? 'Tu cuenta no tiene permiso para consultar pedidos.' : 'No se pudieron cargar los pedidos. Revisa la conexión e inténtalo nuevamente.'}</p>}
      {!error && !pedidos && <p role="status">Cargando pedidos…</p>}
      {pedidos?.length === 0 && (
        <p className="text-muted">
          {esCliente ? <>Aún no tienes pedidos. <Link to="/categorias">Ver productos</Link></> : 'No hay pedidos disponibles para tu rol.'}
        </p>
      )}
      {pedidos?.map((pedido) => <TarjetaPedido key={pedido.id} pedido={pedido} esCliente={esCliente} />)}
    </div>
  );
};

export default Pedidos;