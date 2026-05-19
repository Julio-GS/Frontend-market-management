# Frontend Integration Guide (Auth, Products, Sales, Promociones, Inventory, Reports)

Este documento es **solo para integración frontend**: endpoints, ejemplos `curl`, respuestas esperadas y forma de uso.

## Base URL y autenticación

- Base URL local: `http://localhost:3001/api/v1`
- Auth header para endpoints privados:

```http
Authorization: Bearer <access_token>
```

### Flujo mínimo de token

1. `POST /auth/login`
2. Guardar `access_token` y `refresh_token`
3. En `401`, refrescar con `POST /auth/refresh`
4. Reintentar request original

---

## 1) Auth

### POST `/auth/login`

```bash
curl -X POST "http://localhost:3001/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "Admin123!"
  }'
```

Respuesta esperada (200):

```json
{
  "access_token": "<jwt>",
  "refresh_token": "<jwt>",
  "user": {
    "id": "uuid",
    "username": "admin",
    "role": "admin"
  }
}
```

### POST `/auth/register`

```bash
curl -X POST "http://localhost:3001/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john.doe@omnia.com",
    "password": "SecurePassword123!",
    "firstName": "John",
    "lastName": "Doe",
    "role": "cajero"
  }'
```

### POST `/auth/refresh`

```bash
curl -X POST "http://localhost:3001/api/v1/auth/refresh" \
  -H "Content-Type: application/json" \
  -d '{ "refresh_token": "<refresh_token>" }'
```

### GET `/auth/me`

```bash
curl "http://localhost:3001/api/v1/auth/me" \
  -H "Authorization: Bearer <access_token>"
```

---

## 2) Products

> Módulo protegido. Campos de producto están en español (ej: `codigo`, `detalle`, `precio_venta`).

### POST `/products` (crear)

```bash
curl -X POST "http://localhost:3001/api/v1/products" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "codigo": "COCA-2.25L",
    "detalle": "Coca Cola 2.25L",
    "codigo_barras": "7790895001567",
    "precio_venta": 1200,
    "costo": 850,
    "iva": 21,
    "stock_minimo": 20,
    "maneja_stock": true
  }'
```

### GET `/products` (listar + filtros)

```bash
curl "http://localhost:3001/api/v1/products?search=coca&isActive=true" \
  -H "Authorization: Bearer <access_token>"
```

### GET `/products/:id`

```bash
curl "http://localhost:3001/api/v1/products/<product_id>" \
  -H "Authorization: Bearer <access_token>"
```

### PATCH `/products/:id`

```bash
curl -X PATCH "http://localhost:3001/api/v1/products/<product_id>" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{ "precio_venta": 1299 }'
```

### PATCH `/products/:id/stock`

```bash
curl -X PATCH "http://localhost:3001/api/v1/products/<product_id>/stock" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{ "quantity": 10 }'
```

### DELETE `/products/:id` (soft delete)

```bash
curl -X DELETE "http://localhost:3001/api/v1/products/<product_id>" \
  -H "Authorization: Bearer <access_token>"
```

---

## 3) Sales (`/ventas`)

### POST `/ventas` (crear venta)

```bash
curl -X POST "http://localhost:3001/api/v1/ventas" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "caja_id": "550e8400-e29b-41d4-a716-446655440111",
    "items": [
      {
        "producto_id": "550e8400-e29b-41d4-a716-446655440000",
        "cantidad": 2
      }
    ],
    "medios_pago": [
      { "medio_pago": "efectivo", "monto": 5000 }
    ],
    "observaciones": "Venta mostrador"
  }'
```

Respuesta esperada (201, ejemplo):

```json
{
  "id": "venta-uuid",
  "numero_ticket": "A0001-00001234",
  "estado": "confirmada",
  "total": 5000,
  "items": []
}
```

### GET `/ventas` (paginado/filtros)

```bash
curl "http://localhost:3001/api/v1/ventas?page=1&limit=20&incluir_anuladas=false" \
  -H "Authorization: Bearer <access_token>"
```

### GET `/ventas/ticket/:numero`

```bash
curl "http://localhost:3001/api/v1/ventas/ticket/A0001-00001234" \
  -H "Authorization: Bearer <access_token>"
```

### POST `/ventas/:id/anular`

```bash
curl -X POST "http://localhost:3001/api/v1/ventas/<venta_id>/anular" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{ "motivo_anulacion": "Cliente solicitó anulación por error de carga" }'
```

---

## 4) Promociones

### GET `/promociones/vigentes`

```bash
curl "http://localhost:3001/api/v1/promociones/vigentes" \
  -H "Authorization: Bearer <access_token>"
```

### POST `/promociones`

```bash
curl -X POST "http://localhost:3001/api/v1/promociones" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Descuento 20% limpieza",
    "tipo": "descuento_porcentaje",
    "valor_descuento": 20,
    "fecha_inicio": "2026-01-01",
    "fecha_fin": "2026-12-31",
    "productos_ids": ["550e8400-e29b-41d4-a716-446655440000"]
  }'
```

### POST `/promociones/:id/productos`

```bash
curl -X POST "http://localhost:3001/api/v1/promociones/<promo_id>/productos" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{ "productos_ids": ["550e8400-e29b-41d4-a716-446655440000"] }'
```

---

## 5) Inventory

### POST `/inventory/movement`

```bash
curl -X POST "http://localhost:3001/api/v1/inventory/movement" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "550e8400-e29b-41d4-a716-446655440000",
    "type": "ENTRY",
    "quantity": 10,
    "reason": "Stock replenishment"
  }'
```

### POST `/inventory/adjust`

```bash
curl -X POST "http://localhost:3001/api/v1/inventory/adjust" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "550e8400-e29b-41d4-a716-446655440000",
    "newStock": 50,
    "reason": "Physical inventory count"
  }'
```

### POST `/inventory/bulk-movement`

```bash
curl -X POST "http://localhost:3001/api/v1/inventory/bulk-movement" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      { "productId": "550e8400-e29b-41d4-a716-446655440000", "quantity": 5, "movementType": "ENTRY" },
      { "productId": "550e8400-e29b-41d4-a716-446655440001", "setStockTo": 30 }
    ],
    "continueOnError": true
  }'
```

Respuesta esperada (201/207):

```json
{
  "success": true,
  "processedCount": 2,
  "failedCount": 0,
  "results": [],
  "movements": [],
  "errors": []
}
```

### GET `/inventory/movements` y `/inventory/low-stock`

```bash
curl "http://localhost:3001/api/v1/inventory/movements?type=ENTRY" \
  -H "Authorization: Bearer <access_token>"

curl "http://localhost:3001/api/v1/inventory/low-stock?threshold=10" \
  -H "Authorization: Bearer <access_token>"
```

---

## 6) Reports

### GET reportes

```bash
curl "http://localhost:3001/api/v1/reports/stock-actual" \
  -H "Authorization: Bearer <access_token>"

curl "http://localhost:3001/api/v1/reports/ventas-diarias?fecha_desde=2026-01-01&fecha_hasta=2026-01-31" \
  -H "Authorization: Bearer <access_token>"
```

### POST `/reports/export-pdf`

```bash
curl -X POST "http://localhost:3001/api/v1/reports/export-pdf" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "reportType": "stock_actual",
    "filters": {}
  }' \
  --output stock-actual.pdf
```

### POST `/reports/export-excel`

```bash
curl -X POST "http://localhost:3001/api/v1/reports/export-excel" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "reportType": "ventas_diarias",
    "filters": { "fecha_desde": "2026-01-01", "fecha_hasta": "2026-01-31" }
  }' \
  --output ventas-diarias.xlsx
```

---

## Manejo de errores para frontend

- `400`: payload inválido (validaciones DTO)
- `401`: token inválido/expirado
- `403`: usuario sin rol permitido
- `404`: recurso no encontrado
- `409`: conflicto (ej: SKU duplicado)
- `503` (reports/stock-actual): vista SQL requerida no disponible

Respuesta de error típica NestJS:

```json
{
  "statusCode": 400,
  "message": ["password must be longer than or equal to 8 characters"],
  "error": "Bad Request"
}
```

## Uso recomendado en frontend (mínimo)

1. Crear cliente HTTP con `baseURL=/api/v1`.
2. Interceptor para `Authorization: Bearer`.
3. Interceptor de `401` para refresh token.
4. Tipar requests/responses por módulo con los ejemplos de arriba.
