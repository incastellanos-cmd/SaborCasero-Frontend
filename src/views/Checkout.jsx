import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authSession';
import { useCarrito } from '../context/CarritoContext';
import { formatoTotal, prepararPedido } from '../data/pedidosApi';

const Checkout = () => {
  const { usuario, solicitar } = useAuth();
  const { items, total, confirmarItems } = useCarrito();
  const navigate = useNavigate();
  const [form, setForm] = useState({ telefono: '', direccion: '', metodoEntrega: 'delivery' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const enCurso = useRef(false);

  const actualizar = (campo) => (e) => {
    setForm((anterior) => ({ ...anterior, [campo]: e.target.value }));
    setError('');
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (enCurso.current) return;

    let datos;
    try {
      datos = prepararPedido(usuario.id, items, form.metodoEntrega, form.direccion, form.telefono);
    } catch (fallo) {
      setError(fallo.message);
      return;
    }

    enCurso.current = true;
    setEnviando(true);
    setError('');
    try {
      const pedido = await solicitar('/api/v1/pedidos', { body: datos });
      confirmarItems(items);
      navigate('/compra/exitosa?pedido=' + pedido.id, { replace: true });
    } catch (fallo) {
      const mensajes = {
        400: 'Revisa los datos de entrega y las cantidades.',
        401: 'Tu sesión expiró. Vuelve a iniciar sesión.',
        403: 'Tu cuenta no tiene permiso para realizar este pedido.',
        404: 'Un producto ya no está disponible. Revisa tu carrito.',
        409: 'No hay stock suficiente. Ajusta las cantidades y vuelve a intentarlo.',
      };
      setError(mensajes[fallo.status] ?? 'No pudimos confirmar el pedido. Revisa Mis pedidos antes de volver a enviarlo.');
    } finally {
      enCurso.current = false;
      setEnviando(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="container mt-4">
        <h1>Finalizar compra</h1>
        <p className="alert alert-info">Tu carrito está vacío.</p>
        <Link className="btn btn-success" to="/categorias">Ver productos</Link>
      </main>
    );
  }

  return (
    <main className="container my-4" style={{ maxWidth: 900 }}>
      <h1 className="mb-4">Finalizar compra</h1>
      <div className="row g-4">
        <section className="col-12 col-lg-7">
          <form onSubmit={enviar}>
            <fieldset className="card card-body mb-4">
              <legend className="h5">Datos de contacto</legend>
              <div className="mb-3">
                <label className="form-label" htmlFor="checkout-nombre">Nombre completo</label>
                <input id="checkout-nombre" className="form-control" value={usuario.nombre} readOnly />
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="checkout-email">Correo electrónico</label>
                <input id="checkout-email" className="form-control" type="email" value={usuario.email} readOnly />
              </div>
              <div>
                <label className="form-label" htmlFor="checkout-telefono">Teléfono</label>
                <input id="checkout-telefono" className="form-control" type="tel" value={form.telefono} onChange={actualizar('telefono')} maxLength={100} />
              </div>
            </fieldset>

            <fieldset className="card card-body mb-4">
              <legend className="h5">Entrega</legend>
              <div className="form-check mb-2">
                <input id="entrega-delivery" className="form-check-input" type="radio" name="metodoEntrega" value="delivery" checked={form.metodoEntrega === 'delivery'} onChange={actualizar('metodoEntrega')} />
                <label className="form-check-label" htmlFor="entrega-delivery">Delivery</label>
              </div>
              <div className="form-check mb-3">
                <input id="entrega-retiro" className="form-check-input" type="radio" name="metodoEntrega" value="sala" checked={form.metodoEntrega === 'sala'} onChange={actualizar('metodoEntrega')} />
                <label className="form-check-label" htmlFor="entrega-retiro">En el local</label>
              </div>
              {form.metodoEntrega === 'delivery' && (
                <div>
                  <label className="form-label" htmlFor="checkout-direccion">Dirección de entrega</label>
                  <input id="checkout-direccion" className="form-control" value={form.direccion} onChange={actualizar('direccion')} maxLength={255} required />
                </div>
              )}
            </fieldset>

            {error && <p className="alert alert-danger" role="alert">{error}</p>}
            <div className="d-flex flex-wrap gap-2">
              <button className="btn btn-success" type="submit" disabled={enviando}>{enviando ? "Enviando pedido…" : "Confirmar compra"}</button>
              <Link className="btn btn-outline-secondary" to="/carrito">Volver al carrito</Link>
            </div>
          </form>
        </section>

        <aside className="col-12 col-lg-5">
          <div className="card card-body">
            <h2 className="h5">Resumen de compra</h2>
            <ul className="list-group list-group-flush mb-3">
              {items.map((item) => (
                <li className="list-group-item d-flex justify-content-between gap-3 px-0" key={item.id}>
                  <span>{item.cantidad} × {item.nombre}</span>
                  <span>${(item.precio * item.cantidad).toLocaleString('es-CL')}</span>
                </li>
              ))}
            </ul>
            <p className="d-flex justify-content-between mb-2"><span>Productos</span><span>${total.toLocaleString('es-CL')}</span></p>
            <p className="d-flex justify-content-between fw-bold mb-0"><span>Total estimado</span><span>{formatoTotal(total)}</span></p>
          </div>
        </aside>
      </div>
    </main>
  );
};

export default Checkout;
