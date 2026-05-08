# TN Customer Birthday App

App privada para Tienda Nube / Nuvemshop que:

- agrega un campo `Fecha de nacimiento` en checkout
- lo muestra debajo de `Datos de facturación`
- y guarda el valor en el custom field de cliente `Fecha de nacimiento`

## Qué hace

La app usa `Checkout Slots` en el slot `after_billing_form`, que es el punto más cercano a la sección de facturación del checkout oficial.

Cuando el cliente completa el campo y hace clic en `Guardar fecha`:

1. la UI del checkout envía el valor al backend de esta app
2. el backend identifica la tienda por `storeId`
3. intenta resolver el cliente por `customer.id` o por email
4. guarda el valor en el custom field de cliente usando:
   `PUT /customers/{id}/custom-fields/values`

## Requisitos

- cuenta Partner de Tienda Nube
- una app creada como `For Your Customers`
- el custom field de cliente `Fecha de nacimiento` ya creado
- Node.js 22+

## Variables de entorno

Copiá `.env.example` a `.env` y completá:

```bash
cp .env.example .env
```

Variables clave:

- `APP_URL`
  URL pública de tu backend, por ejemplo `https://mi-app.example.com`
- `REDIRECT_PATH`
  Path del callback OAuth. Por defecto: `/oauth/callback`
- `APP_ID`
  App ID de Partners
- `CLIENT_SECRET`
  Client secret de Partners
- `USER_AGENT`
  Formato recomendado: `Nombre App (tu@email.com)`
- `CUSTOM_FIELD_NAME`
  Debe coincidir con el campo que creaste en Tienda Nube. Por defecto: `Fecha de nacimiento`

## Instalar dependencias

```bash
npm install
```

## Desarrollo local

```bash
npm run dev
```

Esto levanta:

- backend en `http://localhost:3000`
- worker compilado en `dist/public/worker.js`

## Configuración en Partners

En tu app de Partners:

1. `Aplicaciones > Crear aplicación`
2. elegí `Para tus clientes`
3. en `Editar datos` configurá:
   - Redirect URL: `https://TU-APP.com/oauth/callback`
   - URL pública del worker: `https://TU-APP.com/worker.js`
   - scopes mínimos:
     - leer clientes
     - escribir clientes
     - leer customer custom fields
     - escribir customer custom fields

## Obtener el token de la tienda

La autenticación oficial funciona así:

1. instalás la app en tu tienda demo o real usando:
   `https://TU-APP.com/install`
2. Tienda Nube redirige a tu `Redirect URL` con `?code=...`
3. este proyecto hace el intercambio automáticamente en:
   `/oauth/callback`
4. el token queda guardado en:
   `data/tokens.json`

Referencia oficial:

- https://dev.nuvemshop.com.br/en/docs/applications/authentication

## Probar

1. asegurate de que tu backend esté publicado
2. instalá la app en tu tienda
3. abrí un checkout
4. completá email / datos del cliente
5. cargá `Fecha de nacimiento`
6. hacé clic en `Guardar fecha`
7. verificá en `Clientes > Editar cliente > Campos personalizados`

## Limitaciones

- el checkout nativo no persiste custom fields de cliente por sí mismo; por eso la app hace un guardado vía API
- si el cliente todavía no existe cuando se completa el campo, la app intenta resolverlo por email
- si querés máxima robustez, lo ideal es complementar esto con webhook de orden/cliente para reconciliar casos límite

## Endpoints del backend

- `GET /health`
- `GET /install`
- `GET /oauth/callback`
- `GET /api/customer-birthday?storeId=...&customerId=...`
- `POST /api/customer-birthday`

## API usada

- `GET /customers/custom-fields`
- `GET /customers/{id}/custom-fields`
- `PUT /customers/{id}/custom-fields/values`
- `GET /customers?email=...`

Documentación oficial:

- https://tiendanube.github.io/api-documentation/resources/customer
- https://tiendanube.github.io/api-documentation/resources/customers/custom-fields
- https://dev.nuvemshop.com.br/en/docs/applications/nube-sdk/slots/checkout-slots
- https://dev.nuvemshop.com.br/en/docs/applications/nube-sdk/state
