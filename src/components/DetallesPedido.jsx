import { formatoTotal } from '../data/pedidosApi';
import { useConsultaPedidos } from '../data/useConsultaPedidos';

export default function DetallesPedido({ id }) {
  const { datos, error } = useConsultaPedidos('/api/v1/pedidos/' + id + '/detalles');

  if (error) return <p className="text-danger" role="alert">No se pudo consultar el detalle del pedido.</p>;
  if (!datos) return <p role="status">Cargando detalles…</p>;
  if (!datos.length) return <p className="text-muted">El pedido no tiene artículos.</p>;

  return (
    <ul className="mb-2">
      {datos.map((item) => (
        <li key={item.id}>
          {item.cantidad} × {item.nombreProducto} — {formatoTotal(item.subtotal)}
        </li>
      ))}
    </ul>
  );
}