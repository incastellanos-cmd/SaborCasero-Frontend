import { useEffect, useRef, useState } from 'react';
import Pedidos from './Pedidos';
import { useAuth } from '../context/authSession';
import { eliminarProductoAdmin, errorProductoAdmin, guardarProductoAdmin, listarProductosAdmin, prepararProductoAdmin } from '../data/productosApi';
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

const PanelRoles = () => (
  <p className="alert alert-info">La gestión de usuarios y roles aún no está disponible en la API.</p>
);

const PESTAÑAS = { pedidos: ['Pedidos', PanelPedidos], productos: ['Productos', PanelProductos], mensajes: ['Mensajes', PanelMensajes], roles: ['Roles y usuarios', PanelRoles] };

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
