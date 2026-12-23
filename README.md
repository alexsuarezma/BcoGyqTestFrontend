# ShoppingCart — aplicación web

Aplicación Angular del carrito de compras: login, productos con filtros, carrito, confirmación de compra, historial y gestión de productos para Admin.
Hecha con Angular 18 sin zone.js, Bootstrap 5 y Metronic 8. La API está en el repositorio `backend`.

![Productos](docs/capturas/productos.png)

## Ejecutar

Necesitas Node.js 20 (20.11.1 o superior) y la API en marcha (ver el README del repositorio `backend`). El comando depende de cómo la levantaste:

```bash
npm ci
npm start              # API con `dotnet run` → https://localhost:44311
npm run start:docker   # API con Docker      → http://localhost:44311
```

Abre <http://localhost:4200> y entra con `admin.demo01` o `cliente.demo01`. La contraseña es la que elegiste al crear los datos semilla.

### Con Docker

Si la API también corre en Docker, no necesitas Node.js:

```bash
docker build -t shoppingcart-web .
docker run --rm -p 4200:80 shoppingcart-web
```

### Si aparece un aviso de que no se pudo cargar la aplicación

- Comprueba que la API responde: abre `/swagger` en su dirección.
- Con `dotnet run`, el navegador debe confiar en el certificado: `dotnet dev-certs https --trust`. Si no basta, como suele pasar en Linux, abre <https://localhost:44311/swagger> y acepta el aviso.
- Usa el puerto 4200. Es el único origen que la API permite por defecto (`App__CorsOrigins`).

### Dirección de la API

| Archivo en `src/assets` | Lo usa | Dirección |
|---|---|---|
| `appconfig.json` | `npm start` | `https://localhost:44311` |
| `appconfig.container.json` | `npm run start:docker` y la imagen de Docker | `http://localhost:44311` |
| `appconfig.production.json` | `npm run build -- --configuration production` | `https://localhost:44311` |

## Pruebas y calidad

```bash
npm run lint
npm run test:ci   # necesita Google Chrome
npm run build
```

## Pantallas

| Ruta | Pantalla | Rol |
|---|---|---|
| `/account/login` | Inicio de sesión | — |
| `/app/products` | Productos: búsqueda, filtros por categoría, precio y stock, y paginación | Todos |
| `/app/cart` | Mi carrito: cantidades, subtotal, descuento y total | Todos |
| `/app/checkout` | Confirmar compra | Todos |
| `/app/orders` y `/app/orders/:id` | Mis compras y su detalle | Todos |
| `/app/admin/products` | Gestión de productos | Admin |
| `/app/users` y `/app/roles` | Usuarios y roles, de la plantilla ABP | Admin |

| Carrito | Confirmar compra |
|---|---|
| ![Carrito](docs/capturas/carrito.png) | ![Confirmar compra](docs/capturas/confirmar-compra.png) |

## Solución y decisiones técnicas

```
src/
  account/                    Inicio de sesión
  app/layout/                 Encabezado y menú por rol
  app/modules/catalog/        Productos, categorías y su gestión
  app/modules/sales/          Carrito, confirmación y órdenes
  app/users, app/roles        Pantallas de la plantilla ABP
  shared/auth/                Sesión, interceptor y guards
  shared/api/                 Dirección de la API, paginación y lectura de errores
  shared/design-system/       Componentes reutilizables ds-*
```

- **Sin zone.js.** El estado vive en `signal()` y `computed()`, y los componentes propios usan `OnPush`. Angular actualiza sólo cuando cambia un dato.
- **El carrito lo manda la API.** `CartService` guarda la última respuesta en un signal, que alimenta la pantalla y los contadores del menú. El front no calcula totales ni descuentos.
- **Peticiones del carrito en orden.** Salen de una en una, para que una respuesta atrasada no pise a una más nueva.
- **Servicios propios con `HttpClient`.** `auth`, `products`, `cart` y `orders` son cortos y tipados. No se generaron con NSwag porque son pocos endpoints con un contrato fijo, y el carrito y la sesión tienen lógica que un generador no crea. A cambio, los modelos se escriben a mano. Usuarios y roles sí usan los proxies de la plantilla (`shared/service-proxies`).
- **Sesión.** El interceptor agrega el token sólo a las peticiones de la API. Un 401 cierra la sesión y, al volver a entrar, regresa a la pantalla donde estabas. Los guards protegen todo lo que está bajo `/app`.
- **Token en una cookie de sesión**, como hace ABP. JavaScript puede leerla: es una limitación conocida del esquema con Bearer, y en producción convendría una cookie `HttpOnly`.
- **Errores en un solo lugar.** `readProblem` interpreta el formato de error de la API. Cada pantalla tiene estados de carga, vacío y error con opción de reintentar.
- **Compra sin respuesta.** Si se corta la conexión al comprar, la app consulta el carrito para saber si la orden pudo crearse, en vez de invitar a comprar dos veces.
- **Design system.** Tabla, paginador, campos, modales, tarjetas y resumen de compra son componentes `ds-*`, usados por todas las pantallas de la tienda.
- **Librerías de apoyo.** `abp-ng2-module` lee la sesión, los permisos y los textos que entrega ABP; `ngx-bootstrap` abre los modales; `sweetalert2` muestra avisos y confirmaciones; Metronic pone los estilos y los íconos. El carrito, la sesión, los servicios de la tienda y los componentes `ds-*` son código propio.
- **`package-lock.json` multiplataforma.** Incluye los binarios opcionales de Windows, Linux y macOS, para que `npm ci` funcione en los tres.
