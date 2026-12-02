# Sabor Casero Frontend

## Ejecución local: backend, Gateway y frontend

Necesitas Java 21, Node.js/npm y Laragon con MySQL iniciado. Apache no es necesario. El backend usa por defecto MySQL en `localhost:3306`, base `saborcasero_db`, usuario `root` y contraseña vacía. Si tu instalación tiene otra configuración, define `DB_USER` y `DB_PASSWORD` antes de iniciar el backend.

Si todavía no existe la base, créala una sola vez desde HeidiSQL o phpMyAdmin:

```sql
CREATE DATABASE saborcasero_db;
```

Abre **tres terminales de PowerShell** y deja los tres procesos activos. Ajusta `C:\Users\TU_USUARIO` a la ruta de tu equipo si es distinta.

### Terminal 1: backend Spring Boot (puerto 8080)

```powershell
cd C:\Users\TU_USUARIO\Desktop\FullStuck\Eva3-Fullstack
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
.\mvnw.cmd spring-boot:run
```

La clave JWT aleatoria se conserva en esta terminal mientras corre el backend; no la publiques ni la agregues al repositorio. Al reiniciar el backend puedes generar una nueva clave con los mismos comandos.

### Terminal 2: Gateway Spring Cloud (puerto 8081)

```powershell
cd C:\Users\TU_USUARIO\Desktop\FullStuck\Eva3-Fullstack
.\mvnw.cmd -f gateway\pom.xml spring-boot:run
```

El Gateway reenvía los alias `/api/v1/catalogo`, `/api/v1/ventas`, `/api/v1/cuentas` y `/api/v1/sesion` a las rutas internas del backend.

### Terminal 3: frontend React/Vite (puerto 5173)

```powershell
cd C:\Users\TU_USUARIO\Desktop\FullStuck\SaborCasero-Frontend
npm.cmd install
npm.cmd run dev
```

Abre la dirección que muestra Vite, normalmente **http://localhost:5173**. El proxy de desarrollo envía `/api` al Gateway en `localhost:8081`.

Para comprobar que todo responde, visita **http://localhost:5173/api/v1/catalogo**; debe devolver el catálogo en JSON. Inicia sesión en la web para probar pedidos, reportes y devoluciones. El reporte y las devoluciones requieren una cuenta de administrador. Para detener un servicio, usa `Ctrl+C` en su terminal.

Si un puerto ya está ocupado, detén la instancia anterior o cierra la terminal correspondiente antes de volver a arrancarlo.

## Pruebas

Las pruebas unitarias se ejecutan con Vitest:

```bash
npm test
```

La suite cubre los CRUD de productos y usuarios, reportes, devoluciones, el checkout y otras vistas.

## Flujos de demostración

El registro, el formulario de contacto y el checkout funcionan localmente con el backend. El sistema registra devoluciones y actualiza stock, pero no procesa reembolsos de dinero reales.
