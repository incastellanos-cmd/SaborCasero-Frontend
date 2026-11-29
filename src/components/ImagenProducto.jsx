export default function ImagenProducto({ producto, className, style }) {
  if (producto.imagen) {
    return <img src={producto.imagen} alt={producto.nombre} className={className} style={style} />;
  }

  return (
    <div className={className + ' bg-light text-muted d-flex align-items-center justify-content-center'}
      style={{ minHeight: 160, ...style }}>
      Sin imagen
    </div>
  );
}
