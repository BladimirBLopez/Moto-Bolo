# Moto Bolo

Primera versión del sistema web de gestión para una licorería. Incluye resumen, punto de venta, productos, inventario, caja y reportes CSV.

## Abrir en Visual Studio Code

Abre esta carpeta en VS Code. En la terminal integrada ejecuta:

```powershell
npm install
npm run dev
```

Visita http://localhost:3000. Necesitas Node.js y npm. El proyecto utiliza Next.js y React.

## Modo demostración

Sin `DATABASE_URL`, se cargan productos y ventas ficticios. Los cambios se guardan en el almacenamiento local del navegador utilizado. No se comparten entre dispositivos ni deben utilizarse como registro comercial real. Para reiniciar la demo, elimina los datos locales de este sitio desde el navegador.

## Conectar Neon

1. Crea un proyecto PostgreSQL en Neon.
2. Abre SQL Editor, selecciona la base de datos y ejecuta el contenido de `db/schema.sql`.
3. Copia `.env.example` como `.env.local` en la raíz del proyecto.
4. Completa `DATABASE_URL` con la cadena de conexión de Neon.
5. Reinicia `npm run dev`. La aplicación mostrará «Conectado a Neon».

La base nueva empieza vacía y con la caja cerrada. Crea productos y abre la caja antes de vender. Las funciones SQL registran las ventas y descuentan existencias en una transacción.

## Cloudinary

Configura CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en .env.local o en las variables de Vercel. La aplicación carga las imágenes desde el servidor. En Nuevo producto puedes seleccionar una foto JPG, PNG o WebP de hasta 4 MB. La URL se asocia al producto. Después de cambiar las variables reinicia el servidor o vuelve a desplegar.

## Vercel

Cuando la aplicación esté preparada para uso real, sube el proyecto a un repositorio y ábrelo en Vercel como proyecto Next.js. Configura las variables del archivo `.env.example` en el entorno correspondiente y realiza un nuevo despliegue. Usa una base separada para pruebas.

## Comprobaciones

```powershell
npm test
npm run build
```

## Alcance actual

El sistema ya incluye inicio de sesión administrativo, gestión de caja con arqueo, compras, proveedores, reportes e impresión de recibos comerciales. La identidad de empleados se selecciona manualmente y no sustituye cuentas individuales. La facturación fiscal y algunas funciones contables siguen fuera del alcance. Antes de operar en producción, aplica todas las migraciones y valida la configuración de Neon.

## Tienda pública

- `/` muestra el catálogo público, filtros, búsqueda y carrito de consulta.
- `/admin` abre la gestión comercial existente.
- Configura `WHATSAPP_NUMBER` con el número del negocio en formato internacional, solo dígitos. Si no está configurado, la tienda permite copiar el pedido.
- Con Neon, el catálogo consulta productos y existencias de la misma base. En modo demo utiliza los datos locales del navegador.
- El pedido abre WhatsApp con un mensaje preparado. La disponibilidad y el precio se confirman con el negocio. El carrito no descuenta inventario ni registra una venta.
- La confirmación de edad es una declaración del visitante. Debe definirse el proceso de verificación para la operación real.
- La administración requiere una sesión válida; protege las credenciales y configura HTTPS al publicar.

## Gestión comercial ampliada

Después del esquema inicial, ejecuta **db/002_business.sql** en el SQL Editor de la misma base y rama de Neon. La migración es incremental y conserva los datos existentes. La versión anterior del panel sigue disponible mientras se aplica la migración.

- Compras y proveedores reutilizan los productos existentes. Una compra recibida actualiza stock y costo promedio ponderado. Las compras en efectivo descuentan caja. «Por pagar» identifica compras pendientes de pago y aún no incluye liquidación de cuentas.
- Caja registra movimientos, efectivo esperado y cierres con diferencia.
- Los gastos en efectivo se reflejan en caja una sola vez.
- La tienda registra solicitudes anónimas con número de pedido. El cliente puede compartir el número por WhatsApp. No se reserva stock al solicitar. Al entregar se registra una venta usando el precio de la solicitud y se descuenta stock.
- Las devoluciones reingresan productos aptos al inventario. La devolución de una venta en efectivo afecta el efectivo esperado.
- Reportes muestran resultados acumulados estimados. La reposición sugerida usa mínimos y ventas netas de los últimos 30 días.
- Los códigos de barras pueden asignarse desde Productos y utilizarse en el buscador del panel.
- La selección de empleado es manual; no autentica la identidad del operador. Siguen fuera de alcance la facturación fiscal y la liquidación formal de cuentas por pagar.

Las pruebas incluyen operaciones de la migración sobre PostgreSQL local mediante PGlite.

## Empleados y turnos

Después de 002_business.sql, ejecuta **db/003_employees.sql** en el SQL Editor de la misma base y rama de Neon. Conserva las ventas anteriores como sin asignar.

- En Empleados puedes crear fichas con código único, activar o desactivar y abrir o cerrar turnos.
- En Punto de venta y Pedidos web puedes seleccionar manualmente un operador con turno abierto.
- La actividad acumulada muestra ventas y neto después de devoluciones por operador.
- La selección de empleado es manual y no verifica su identidad; el acceso al panel administrativo sí requiere inicio de sesión.

## Clientes, pagos y promociones

Ejecuta **db/004_commerce.sql** después de 003_employees.sql en la misma base y rama de Neon.

- Los clientes se identifican por teléfono y pueden asociarse a ventas y entregas.
- Las compras «Por pagar» admiten pagos parciales. Los pagos en efectivo se reflejan en caja.
- Las promociones por producto se aplican automáticamente durante sus fechas en la tienda y el punto de venta. Los pedidos conservan el precio registrado.
- En el resumen y los reportes puedes imprimir recibos comerciales de 72 mm mediante el diálogo del navegador. No son comprobantes fiscales.
- En celulares, la navegación inferior ofrece accesos rápidos a las operaciones principales.

## Catálogo web

Ejecuta **db/005_catalog.sql** después de 004_commerce.sql en la misma base y rama de Neon. En Productos, usa «Ficha web» para guardar la marca y descripción de cada bebida.

La tienda incluye fichas de producto compartibles, filtros por ofertas y disponibilidad, orden por precio o incorporación y favoritos y carrito guardados en el navegador. Las fotos siguen usando las imágenes de productos de Cloudinary.

## Banners de portada

Ejecuta **db/006_banners.sql** después de 005_catalog.sql en la misma base de Neon. Desde Admin → Banners web puedes subir imágenes a Cloudinary, definir fechas, orden, destino y pausar publicaciones. Usa una imagen horizontal de aproximadamente 1600 × 500 px y una versión móvil opcional de 800 × 600 px.

La portada muestra categorías y filtros antes del carrusel. Los banners pueden abrir el catálogo, las ofertas o una categoría. Sin banners publicados se mantiene la portada ilustrada predeterminada.

## Reintentos de operaciones

Después de 007_notifications.sql, ejecuta **db/008_operation_retries.sql** en la misma rama de Neon. La función conserva el resultado de una operación ya registrada cuando se reintenta, incluso si cambió el precio del producto.

En Productos, **Editar** reúne los datos del catálogo y conserva las existencias actuales. Los ajustes de stock se registran desde Inventario. Los formularios avisan antes de cerrar o cambiar de módulo con cambios pendientes.

## Autenticación, QR e inventario histórico

Aplica las migraciones en orden, después de `db/008_operation_retries.sql` y sobre la misma base Neon:

- `db/009_auth.sql`: usuarios y autenticación administrativa.
- `db/010_payment_qr.sql`: configuración del QR de cobro.
- `db/011_inventory_reporting.sql`: datos de proveedor por producto, metas de stock, cortes históricos e informes.
- `db/012_stock_alerts.sql`: avisos de reposición cuando las existencias alcanzan el mínimo configurado.
- `db/013_supplier_orders.sql`: órdenes a proveedores con seguimiento; al confirmar recepción registra la compra y actualiza existencias/costos.
- `db/014_capital_and_daily_reports.sql`: aportes/retiros del dueño y corte diario idempotente de inventario con notificación dentro del panel.

Los reportes incluyen períodos diarios, acumulados, estado de resultados estimado, flujo por medio de pago e inventario valorizado. Los reportes usan los datos reales registrados en el sistema.

En Compras, los productos que están bajo el mínimo permiten crear una orden pendiente para el proveedor; avanza por enviado, confirmado y en tránsito. La recepción permite informar las cantidades realmente recibidas y registra la compra una sola vez. En Caja se pueden registrar aportes y retiros de capital, reflejando efectivo en la sesión abierta. El sistema crea el corte y aviso diario la primera vez que el panel autenticado carga los datos ese día; esto no es un proceso en segundo plano mientras la aplicación no recibe visitas.

## Migraciones recientes

Después de `db/014_capital_and_daily_reports.sql`, ejecuta en orden sobre la misma base Neon:

- `db/015_box_units.sql`: unidades por caja de cada producto.
- `db/016_investment.sql`: compras marcadas como inversión nueva.
- `db/017_order_limit.sql`: máximo de 5 pedidos web por visitante cada 10 minutos.
- `db/018_void.sql`: anulación de gastos y compras con historial.
- `db/019_cash_shift.sql`: abrir la caja inicia el turno del cajero.
