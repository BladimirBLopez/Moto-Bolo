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

Esta versión es un prototipo de desarrollo. Todavía faltan inicio de sesión y permisos por usuario, cierres de caja con arqueo, compras y proveedores, comprobantes imprimibles y facturación fiscal. No publiques información comercial real ni habilites el uso público antes de completar el acceso por usuarios y validar el sistema. El modo Neon requiere ejecutar el esquema SQL y aún debe probarse con tu proyecto de Neon.

## Tienda pública

- `/` muestra el catálogo público, filtros, búsqueda y carrito de consulta.
- `/admin` abre la gestión comercial existente.
- Configura `WHATSAPP_NUMBER` con el número del negocio en formato internacional, solo dígitos. Si no está configurado, la tienda permite copiar el pedido.
- Con Neon, el catálogo consulta productos y existencias de la misma base. En modo demo utiliza los datos locales del navegador.
- El pedido abre WhatsApp con un mensaje preparado. La disponibilidad y el precio se confirman con el negocio. El carrito no descuenta inventario ni registra una venta.
- La confirmación de edad es una declaración del visitante. Debe definirse el proceso de verificación para la operación real.
- Antes de publicar, sigue pendiente implementar el acceso de usuarios a la administración.
