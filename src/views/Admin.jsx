import { useEffect, useRef, useState } from 'react';
import Pedidos from './Pedidos';
import { useAuth } from '../context/authSession';
import { eliminarProductoAdmin, errorProductoAdmin, guardarProductoAdmin, listarProductosAdmin, prepararProductoAdmin } from '../data/productosApi';
import { eliminarUsuarioAdmin, errorUsuarioAdmin, guardarUsuarioAdmin, listarUsuariosAdmin, prepararUsuarioAdmin, ROLES_SISTEMA } from '../data/usuariosApi';
import { errorVentas, formatoTotal, listarDevolucionesPedido, obtenerReporteVentas, prepararDevolucion, registrarDevolucion } from '../data/ventasApi';
import { obtenerMensajes } from '../data/mensajes';

const VACIO = { codigo: '', nombre: '', categoria: '', tiempoPreparacion: '', precio: '', stock: '' };

const PanelPedidos = () => <Pedidos integrado />;

const PanelProductos = () => {
  const { rol, solicitar } = useAuth();
  const [productos, setProductos] = useState(null);
  const [form, setForm] = useState(VACIO);
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState('');
  const [errorCarga, setErrorCarga] = useState('');
  const [version, setVersion] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const enCurso = useRef(false);

  useEffect(() => {
    if (rol !== 'admin') return;
    const controller = new AbortController();
    listarProductosAdmin(solicitar, controller.signal).then((datos) => {
      if (!controller.signal.aborted) setProductos(datos);
    }).catch((fallo) => {
      if (!controller.signal.aborted) setErrorCarga(errorProductoAdmin(fallo, 'consultar'));
    });
    return () => controller.abort();
  }, [rol, solicitar, version]);

  const restablecer = () => {
    setForm(VACIO);
    setEditando(null);
    setError('');
  };

  const actualizarTabla = () => {
    setProductos(null);
    setErrorCarga('');
    setVersion((actual) => actual + 1);
  };

  const operar = async (operacion, accion) => {
    if (rol !== 'admin' || enCurso.current) return;
    enCurso.current = true;
    setOcupado(true);
    setError('');
    try {
      await accion();
      restablecer();
      actualizarTabla();
    } catch (fallo) {
      setError(errorProductoAdmin(fallo, operacion));
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  };

  const cambiar = (campo) => (e) => setForm((actual) => ({ ...actual, [campo]: e.target.value }));

  const guardar = (e) => {
    e.preventDefault();
    let datos;
    try {
      datos = prepararProductoAdmin(form);
    } catch (fallo) {
      setError(fallo.message);
      return;
    }
    void operar('guardar', () => guardarProductoAdmin(solicitar, editando, datos));
  };

  const editar = (producto) => {
    setEditando(producto.id);
    setForm(producto);
    setError('');
  };

  const eliminar = (producto) => {
    if (window.confirm('¿Eliminar el producto ' + producto.nombre + '?')) {
      void operar('eliminar', () => eliminarProductoAdmin(solicitar, producto.id));
    }
  };

  if (rol !== 'admin') return <p className="alert alert-warning">Tu cuenta no tiene permiso para gestionar productos.</p>;
  const bloqueado = ocupado || productos === null;

  return (
    <>
      <form onSubmit={guardar}>
        <fieldset className="row g-2 mb-4" disabled={bloqueado}>
          <div className="col-md-2"><input className="form-control" aria-label="Código" placeholder="Código" value={form.codigo} onChange={cambiar('codigo')} maxLength={255} disabled={editando !== null} required /></div>
          <div className="col-md-3"><input className="form-control" aria-label="Nombre" placeholder="Nombre" value={form.nombre} onChange={cambiar('nombre')} maxLength={255} required /></div>
          <div className="col-md-2"><input className="form-control" aria-label="Categoría" placeholder="Categoría" value={form.categoria} onChange={cambiar('categoria')} maxLength={255} required /></div>
          <div className="col-md-1"><input className="form-control" aria-label="Tiempo de preparación (minutos)" type="number" min="1" step="1" placeholder="Min" value={form.tiempoPreparacion} onChange={cambiar('tiempoPreparacion')} required /></div>
          <div className="col-md-2"><input className="form-control" aria-label="Precio" type="number" min="0.01" step="0.01" placeholder="Precio" value={form.precio} onChange={cambiar('precio')} required /></div>
          <div className="col-md-2"><input className="form-control" aria-label="Stock" type="number" min="0" step="1" placeholder="Stock" value={form.stock} onChange={cambiar('stock')} required /></div>
          <div className="col-md-8 small text-muted align-self-center">Las fotos existentes se asocian por código. La API no permite editarlas.</div>
          <div className="col-md-4 d-flex gap-2">
            <button className="btn btn-success flex-fill" type="submit">{editando === null ? 'Agregar producto' : 'Guardar cambios'}</button>
            {editando !== null && <button className="btn btn-outline-secondary" type="button" onClick={restablecer}>Cancelar</button>}
          </div>
        </fieldset>
      </form>
      {error && <p className="alert alert-danger py-2" role="alert">{error}</p>}
      {ocupado && <p role="status">Procesando solicitud…</p>}
      {errorCarga ? (
        <div className="alert alert-danger" role="alert">
          <p>{errorCarga}</p>
          <button className="btn btn-outline-secondary" type="button" onClick={actualizarTabla}>Actualizar tabla</button>
        </div>
      ) : productos === null && <p role="status">Cargando productos…</p>}
      {productos?.length === 0 && <p className="text-muted">No hay productos registrados.</p>}
      {productos && (
        <div className="table-responsive">
          <table className="table table-sm align-middle">
            <thead>
              <tr><th>ID</th><th>Código</th><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Preparación</th><th></th></tr>
            </thead>
            <tbody>
              {productos.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.codigo}</td>
                  <td>{p.nombre}</td>
                  <td>{p.categoria}</td>
                  <td>${Number(p.precio).toLocaleString('es-CL')}</td>
                  <td>{p.stock}</td>
                  <td>{p.tiempoPreparacion} min</td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-primary me-1" type="button" disabled={bloqueado} onClick={() => editar(p)}>Modificar</button>
                    <button className="btn btn-sm btn-outline-danger" type="button" disabled={bloqueado} onClick={() => eliminar(p)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

const USUARIO_VACIO = { nombre: '', email: '', password: '', telefono: '', direccion: '', rol: 'CLIENTE', activo: true };

const PanelUsuarios = () => {
  const { rol, solicitar, usuario: actual } = useAuth();
  const [usuarios, setUsuarios] = useState(null);
  const [form, setForm] = useState(USUARIO_VACIO);
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState('');
  const [errorCarga, setErrorCarga] = useState('');
  const [version, setVersion] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const enCurso = useRef(false);

  useEffect(() => {
    if (rol !== 'admin') return;
    const controller = new AbortController();
    listarUsuariosAdmin(solicitar, controller.signal).then((datos) => {
      if (!controller.signal.aborted) setUsuarios(datos);
    }).catch((fallo) => {
      if (!controller.signal.aborted) setErrorCarga(errorUsuarioAdmin(fallo, 'consultar'));
    });
    return () => controller.abort();
  }, [rol, solicitar, version]);

  const restablecer = () => {
    setForm(USUARIO_VACIO);
    setEditando(null);
    setError('');
  };

  const actualizarTabla = () => {
    setUsuarios(null);
    setErrorCarga('');
    setVersion((actualVersion) => actualVersion + 1);
  };

  const operar = async (operacion, accion) => {
    if (rol !== 'admin' || enCurso.current) return;
    enCurso.current = true;
    setOcupado(true);
    setError('');
    try {
      await accion();
      restablecer();
      actualizarTabla();
    } catch (fallo) {
      setError(errorUsuarioAdmin(fallo, operacion));
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  };

  const cambiar = (campo) => (evento) => setForm((actualForm) => ({ ...actualForm, [campo]: evento.target.value }));

  const guardar = (evento) => {
    evento.preventDefault();
    let datos;
    try {
      datos = prepararUsuarioAdmin(form, editando);
    } catch (fallo) {
      setError(fallo.message);
      return;
    }
    void operar('guardar', () => guardarUsuarioAdmin(solicitar, editando, datos));
  };

  const editar = (usuario) => {
    setEditando(usuario.id);
    setForm({ ...usuario, password: '' });
    setError('');
  };

  const desactivar = (usuario) => {
    if (usuario.id === actual?.id) {
      setError('No puedes desactivar tu propia cuenta.');
      return;
    }
    if (window.confirm(`¿Desactivar la cuenta de ${usuario.email}?`)) {
      void operar('eliminar', () => eliminarUsuarioAdmin(solicitar, usuario.id));
    }
  };

  if (rol !== 'admin') return <p className="alert alert-warning">Tu cuenta no tiene permiso para gestionar usuarios.</p>;
  const bloqueado = ocupado || usuarios === null;

  return (
    <>
      <form onSubmit={guardar}>
        <fieldset className="row g-2 mb-4" disabled={bloqueado}>
          <div className="col-md-3"><input className="form-control" aria-label="Nombre" placeholder="Nombre" value={form.nombre} onChange={cambiar('nombre')} maxLength={255} required /></div>
          <div className="col-md-3"><input className="form-control" aria-label="Correo" type="email" placeholder="Correo" value={form.email} onChange={cambiar('email')} maxLength={255} required /></div>
          <div className="col-md-2"><input className="form-control" aria-label="Contraseña" type="password" placeholder={editando === null ? 'Contraseña' : 'Nueva contraseña (opcional)'} value={form.password} onChange={cambiar('password')} minLength={editando === null ? 8 : undefined} maxLength={72} required={editando === null} /></div>
          <div className="col-md-2">
            <select className="form-select" aria-label="Rol" value={form.rol} onChange={cambiar('rol')} required>
              {ROLES_SISTEMA.map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
            </select>
          </div>
          {editando !== null && (
            <div className="col-md-2">
              <select className="form-select" aria-label="Estado" value={String(form.activo)} onChange={(evento) => setForm((actualForm) => ({ ...actualForm, activo: evento.target.value === 'true' }))}>
                <option value="true">Activa</option>
                <option value="false">Inactiva</option>
              </select>
            </div>
          )}
          <div className="col-md-3"><input className="form-control" aria-label="Teléfono" placeholder="Teléfono (opcional)" value={form.telefono ?? ''} onChange={cambiar('telefono')} maxLength={255} /></div>
          <div className="col-md-5"><input className="form-control" aria-label="Dirección" placeholder="Dirección (opcional)" value={form.direccion ?? ''} onChange={cambiar('direccion')} maxLength={255} /></div>
          <div className="col-md-4 d-flex gap-2">
            <button className="btn btn-success flex-fill" type="submit">{editando === null ? 'Crear usuario' : 'Guardar cambios'}</button>
            {editando !== null && <button className="btn btn-outline-secondary" type="button" onClick={restablecer}>Cancelar</button>}
          </div>
        </fieldset>
      </form>
      {error && <p className="alert alert-danger py-2" role="alert">{error}</p>}
      {ocupado && <p role="status">Procesando solicitud…</p>}
      {errorCarga ? (
        <div className="alert alert-danger" role="alert">
          <p>{errorCarga}</p>
          <button className="btn btn-outline-secondary" type="button" onClick={actualizarTabla}>Actualizar tabla</button>
        </div>
      ) : usuarios === null && <p role="status">Cargando usuarios…</p>}
      {usuarios?.length === 0 && <p className="text-muted">No hay usuarios registrados.</p>}
      {usuarios && (
        <div className="table-responsive">
          <table className="table table-sm align-middle">
            <thead>
              <tr><th>ID</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th></th></tr>
            </thead>
            <tbody>
              {usuarios.map((usuario) => (
                <tr key={usuario.id}>
                  <td>{usuario.id}</td>
                  <td>{usuario.nombre}</td>
                  <td>{usuario.email}</td>
                  <td>{ROLES_SISTEMA.find(([valor]) => valor === usuario.rol)?.[1] ?? usuario.rol}</td>
                  <td>{usuario.activo ? 'Activa' : 'Inactiva'}</td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-sm btn-outline-primary me-1" type="button" disabled={bloqueado} onClick={() => editar(usuario)}>Modificar</button>
                    <button className="btn btn-sm btn-outline-danger" type="button" disabled={bloqueado || !usuario.activo || usuario.id === actual?.id} onClick={() => desactivar(usuario)}>Desactivar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

const fechaLocal = (fecha) => {
  const año = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${año}-${mes}-${dia}`;
};

const PanelReporteVentas = () => {
  const { rol, solicitar } = useAuth();
  const hoy = fechaLocal(new Date());
  const [desde, setDesde] = useState(hoy.slice(0, 8) + '01');
  const [hasta, setHasta] = useState(hoy);
  const [reporte, setReporte] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (rol !== 'admin') return;
    if (desde > hasta) {
      setReporte(null);
      setError('La fecha inicial debe ser anterior o igual a la fecha final.');
      return;
    }

    const controller = new AbortController();
    setReporte(null);
    setError('');
    obtenerReporteVentas(solicitar, desde, hasta, controller.signal).then((datos) => {
      if (!controller.signal.aborted) setReporte(datos);
    }).catch((fallo) => {
      if (!controller.signal.aborted) setError(errorVentas(fallo, 'reporte'));
    });
    return () => controller.abort();
  }, [desde, hasta, rol, solicitar, version]);

  if (rol !== 'admin') return <p className="alert alert-warning">Tu cuenta no tiene permiso para consultar reportes.</p>;

  return (
    <>
      <form className="row g-2 align-items-end mb-4">
        <div className="col-sm-4 col-md-3">
          <label className="form-label" htmlFor="reporte-desde">Desde</label>
          <input id="reporte-desde" className="form-control" type="date" value={desde} onChange={(evento) => setDesde(evento.target.value)} required />
        </div>
        <div className="col-sm-4 col-md-3">
          <label className="form-label" htmlFor="reporte-hasta">Hasta</label>
          <input id="reporte-hasta" className="form-control" type="date" value={hasta} onChange={(evento) => setHasta(evento.target.value)} required />
        </div>
        <div className="col-sm-4 col-md-3">
          <button className="btn btn-outline-primary" type="button" onClick={() => setVersion((actual) => actual + 1)}>Actualizar reporte</button>
        </div>
      </form>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {!error && !reporte && <p role="status">Cargando reporte…</p>}
      {reporte && (
        <>
          <p className="small text-muted">Las ventas consideran pedidos entregados. Las devoluciones se contabilizan por fecha de registro.</p>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-lg-3"><div className="card card-body"><span>Ventas entregadas</span><strong>{reporte.cantidadVentas}</strong></div></div>
            <div className="col-sm-6 col-lg-3"><div className="card card-body"><span>Total ventas</span><strong>{formatoTotal(reporte.totalVentas)}</strong></div></div>
            <div className="col-sm-6 col-lg-3"><div className="card card-body"><span>Total devoluciones</span><strong>{formatoTotal(reporte.totalDevoluciones)}</strong></div></div>
            <div className="col-sm-6 col-lg-3"><div className="card card-body"><span>Neto del período</span><strong>{formatoTotal(reporte.totalNeto)}</strong></div></div>
          </div>
          <h2 className="h5">Ventas entregadas</h2>
          {reporte.ventas.length === 0 ? <p className="text-muted">No hay ventas entregadas en este período.</p> : (
            <div className="table-responsive mb-4">
              <table className="table table-sm align-middle">
                <thead><tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Tipo</th><th>Total</th></tr></thead>
                <tbody>{reporte.ventas.map((venta) => (
                  <tr key={venta.pedidoId}>
                    <td>#{venta.pedidoId}</td>
                    <td>{new Date(venta.fecha).toLocaleString('es-CL')}</td>
                    <td>#{venta.clienteId}</td>
                    <td>{venta.tipo === 'DELIVERY' ? 'Delivery' : 'En el local'}</td>
                    <td>{formatoTotal(venta.total)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          <h2 className="h5">Devoluciones registradas</h2>
          {reporte.devoluciones.length === 0 ? <p className="text-muted">No hay devoluciones en este período.</p> : (
            <div className="table-responsive">
              <table className="table table-sm align-middle">
                <thead><tr><th>Pedido</th><th>Fecha</th><th>Producto</th><th>Cantidad</th><th>Monto</th><th>Motivo</th></tr></thead>
                <tbody>{reporte.devoluciones.map((devolucion) => (
                  <tr key={devolucion.id}>
                    <td>#{devolucion.pedidoId}</td>
                    <td>{new Date(devolucion.fecha).toLocaleString('es-CL')}</td>
                    <td>{devolucion.nombreProducto}</td>
                    <td>{devolucion.cantidad}</td>
                    <td>{formatoTotal(devolucion.monto)}</td>
                    <td>{devolucion.motivo || '—'}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
};

const PanelDevoluciones = () => {
  const { rol, solicitar } = useAuth();
  const [pedidos, setPedidos] = useState(null);
  const [pedidoId, setPedidoId] = useState('');
  const [detalles, setDetalles] = useState([]);
  const [devoluciones, setDevoluciones] = useState([]);
  const [form, setForm] = useState({ detallePedidoId: '', cantidad: '1', motivo: '' });
  const [error, setError] = useState('');
  const [errorCarga, setErrorCarga] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [versionPedidos, setVersionPedidos] = useState(0);
  const [versionDetalle, setVersionDetalle] = useState(0);

  useEffect(() => {
    if (rol !== 'admin') return;
    const controller = new AbortController();
    solicitar('/api/v1/ventas', { signal: controller.signal }).then((datos) => {
      if (!controller.signal.aborted) setPedidos(datos.filter((pedido) => pedido.estado === 'ENTREGADO'));
    }).catch((fallo) => {
      if (!controller.signal.aborted) setErrorCarga(errorVentas(fallo, 'devolucion'));
    });
    return () => controller.abort();
  }, [rol, solicitar, versionPedidos]);

  useEffect(() => {
    if (rol !== 'admin' || !pedidoId) {
      setDetalles([]);
      setDevoluciones([]);
      return undefined;
    }
    const controller = new AbortController();
    setErrorCarga('');
    Promise.all([
      solicitar('/api/v1/ventas/' + pedidoId + '/detalles', { signal: controller.signal }),
      listarDevolucionesPedido(solicitar, pedidoId, controller.signal),
    ]).then(([lineas, registros]) => {
      if (controller.signal.aborted) return;
      setDetalles(lineas);
      setDevoluciones(registros);
      setForm((actual) => ({
        ...actual,
        detallePedidoId: String(lineas.find((linea) => linea.cantidadDisponible > 0)?.id ?? ''),
      }));
    }).catch((fallo) => {
      if (!controller.signal.aborted) setErrorCarga(errorVentas(fallo, 'devolucion'));
    });
    return () => controller.abort();
  }, [pedidoId, rol, solicitar, versionDetalle]);

  const detalleSeleccionado = detalles.find((detalle) => detalle.id === Number(form.detallePedidoId));

  const guardar = async (evento) => {
    evento.preventDefault();
    setError('');
    setMensaje('');
    let datos;
    try {
      datos = prepararDevolucion(form, detalleSeleccionado);
    } catch (fallo) {
      setError(fallo.message);
      return;
    }

    setOcupado(true);
    try {
      const resultado = await registrarDevolucion(solicitar, pedidoId, datos);
      setMensaje(`Devolución registrada. Se reintegraron ${formatoTotal(resultado.monto)} y ${resultado.cantidad} unidad(es) al stock.`);
      setVersionDetalle((actual) => actual + 1);
      setVersionPedidos((actual) => actual + 1);
    } catch (fallo) {
      setError(errorVentas(fallo, 'devolucion'));
    } finally {
      setOcupado(false);
    }
  };

  if (rol !== 'admin') return <p className="alert alert-warning">Tu cuenta no tiene permiso para registrar devoluciones.</p>;

  return (
    <>
      {errorCarga && <p className="alert alert-danger" role="alert">{errorCarga}</p>}
      {pedidos === null && !errorCarga && <p role="status">Cargando pedidos entregados…</p>}
      {pedidos?.length === 0 && <p className="text-muted">No hay pedidos entregados disponibles para devolución.</p>}
      {pedidos?.length > 0 && (
        <>
          <div className="mb-3">
            <label className="form-label" htmlFor="pedido-devolucion">Pedido entregado</label>
            <select id="pedido-devolucion" className="form-select" value={pedidoId} onChange={(evento) => {
              setPedidoId(evento.target.value);
              setError('');
              setMensaje('');
            }}>
              <option value="">Selecciona un pedido…</option>
              {pedidos.map((pedido) => <option key={pedido.id} value={pedido.id}>Pedido #{pedido.id} · {new Date(pedido.fecha).toLocaleDateString('es-CL')} · {formatoTotal(pedido.total)}</option>)}
            </select>
          </div>
          {pedidoId && (
            <>
              {detalles.length === 0 && !errorCarga && <p role="status">Cargando productos del pedido…</p>}
              <form className="row g-2 align-items-end mb-4" onSubmit={guardar}>
                <div className="col-md-5">
                  <label className="form-label" htmlFor="producto-devolucion">Producto</label>
                  <select id="producto-devolucion" className="form-select" value={form.detallePedidoId} onChange={(evento) => setForm((actual) => ({ ...actual, detallePedidoId: evento.target.value }))} disabled={ocupado || detalles.length === 0} required>
                    <option value="">Selecciona un producto…</option>
                    {detalles.map((detalle) => <option key={detalle.id} value={detalle.id} disabled={detalle.cantidadDisponible === 0}>{detalle.nombreProducto} · disponibles: {detalle.cantidadDisponible}</option>)}
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="form-label" htmlFor="cantidad-devolucion">Cantidad</label>
                  <input id="cantidad-devolucion" className="form-control" type="number" min="1" max={detalleSeleccionado?.cantidadDisponible ?? 1} step="1" value={form.cantidad} onChange={(evento) => setForm((actual) => ({ ...actual, cantidad: evento.target.value }))} disabled={ocupado || !detalleSeleccionado} required />
                </div>
                <div className="col-md-3">
                  <label className="form-label" htmlFor="motivo-devolucion">Motivo (opcional)</label>
                  <input id="motivo-devolucion" className="form-control" maxLength="500" value={form.motivo} onChange={(evento) => setForm((actual) => ({ ...actual, motivo: evento.target.value }))} disabled={ocupado} />
                </div>
                <div className="col-md-2">
                  <button className="btn btn-warning w-100" type="submit" disabled={ocupado || !detalleSeleccionado}>Registrar devolución</button>
                </div>
              </form>
            </>
          )}
          {error && <p className="alert alert-danger" role="alert">{error}</p>}
          {mensaje && <p className="alert alert-success" role="status">{mensaje}</p>}
          {pedidoId && (
            <>
              <h2 className="h5">Productos del pedido</h2>
              <ul>
                {detalles.map((detalle) => <li key={detalle.id}>{detalle.nombreProducto}: compradas {detalle.cantidad}, devueltas {detalle.cantidadDevuelta}, disponibles {detalle.cantidadDisponible}</li>)}
              </ul>
              <h2 className="h5">Historial de devoluciones del pedido</h2>
              {devoluciones.length === 0 ? <p className="text-muted">Este pedido aún no tiene devoluciones.</p> : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle">
                    <thead><tr><th>Fecha</th><th>Producto</th><th>Cantidad</th><th>Monto</th><th>Motivo</th></tr></thead>
                    <tbody>{devoluciones.map((devolucion) => (
                      <tr key={devolucion.id}>
                        <td>{new Date(devolucion.fecha).toLocaleString('es-CL')}</td>
                        <td>{devolucion.nombreProducto}</td>
                        <td>{devolucion.cantidad}</td>
                        <td>{formatoTotal(devolucion.monto)}</td>
                        <td>{devolucion.motivo || '—'}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </>
      )}
    </>
  );
};

const PanelMensajes = () => {
  const [mensajes, setMensajes] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const cargar = () => {
      try {
        setMensajes(obtenerMensajes());
        setError('');
      } catch {
        setError('No se pudieron cargar los mensajes guardados.');
      }
    };

    cargar();
    window.addEventListener('storage', cargar);
    return () => window.removeEventListener('storage', cargar);
  }, []);

  if (error) return <p className="alert alert-danger">{error}</p>;
  if (mensajes.length === 0) return <p className="text-muted">No hay mensajes guardados.</p>;

  return (
    <div className="row g-3">
      {mensajes.map((mensaje) => (
        <article className="col-12" key={mensaje.id}>
          <div className="card">
            <div className="card-header d-flex flex-wrap justify-content-between gap-2">
              <strong>{mensaje.nombre}</strong>
              <time dateTime={mensaje.fecha}>{new Date(mensaje.fecha).toLocaleString('es-CL')}</time>
            </div>
            <div className="card-body text-start">
              <p><a href={`mailto:${mensaje.email}`}>{mensaje.email}</a></p>
              <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{mensaje.mensaje}</p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
};

const PESTAÑAS = {
  pedidos: ['Pedidos', PanelPedidos],
  productos: ['Productos', PanelProductos],
  ventas: ['Reporte de ventas', PanelReporteVentas],
  devoluciones: ['Devoluciones', PanelDevoluciones],
  mensajes: ['Mensajes', PanelMensajes],
  roles: ['Roles y usuarios', PanelUsuarios],
};

const Admin = () => {
  const [pestaña, setPestaña] = useState('pedidos');
  const Panel = PESTAÑAS[pestaña][1];
  return (
    <div className="container mt-4 mb-5">
      <h1>Panel de administración</h1>
      <ul className="nav nav-tabs mb-3">
        {Object.entries(PESTAÑAS).map(([id, [titulo]]) => (
          <li key={id} className="nav-item">
            <button className={`nav-link ${pestaña === id ? 'active' : ''}`} onClick={() => setPestaña(id)}>{titulo}</button>
          </li>
        ))}
      </ul>
      <Panel />
    </div>
  );
};

export default Admin;
