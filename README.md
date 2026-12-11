# Festora

Plataforma de invitaciones digitales para bodas y cumpleaños. El mismo diseño se usa en el catálogo, el editor y la página publicada.

Un pago de USD 25 por evento incluye las funciones, el álbum colaborativo y los 30 diseños. No hay abono ni costo por invitado. Los cobros reales quedan deshabilitados hasta elegir un proveedor: el entorno de prueba simula la acreditación y no pide ni guarda datos de tarjeta.

## Cómo correrlo

```bash
npm install
npm run dev
```

La página queda en http://127.0.0.1:5173 y la API en http://127.0.0.1:4000. Si no hay `MONGODB_URI`, el desarrollo usa una base temporal que se borra al cerrar el proceso.

Para mirarla desde el celular en la misma red:

```bash
npm run dev:phone
```

## Publicar

1. Crear un cluster en MongoDB Atlas y copiar la cadena de conexión.
2. Copiar `.env.example` a `.env`. Completar `MONGODB_URI`, `JWT_SECRET` y, si hace falta el panel de Festora, `PLATFORM_ADMIN_EMAIL` y `PLATFORM_ADMIN_PASSWORD`.
3. En el hosting, definir esas variables y `NODE_ENV=production`.
4. Compilar con `npm run build` y arrancar con `npm start`.

El proceso escucha `PORT`, sirve la página compilada y la API. Las fotos y el audio quedan en `data/media`, separado del repositorio. En un disco efímero hay que montar un volumen.

## Pruebas

```bash
npm test
```

Cubren el aislamiento entre organizadores, el pago, la publicación, los slugs, la vigencia y la acreditación.

## Decisiones todavía abiertas

- Elegir el proveedor y la cuenta receptora antes de habilitar cobros reales. `PAYMENT_WEBHOOK_SECRET` tiene que existir para aceptar avisos firmados. Una redirección del navegador no acredita el pago.
- Los límites iniciales del álbum (500 MB por evento, 8 MB por foto, 80 MB por video y 12 MB por audio) se cambian en Administración y no se anuncian como capacidad ilimitada.
- La vigencia pública de 90 días no borra archivos ni respuestas. La conservación posterior queda para definir.
