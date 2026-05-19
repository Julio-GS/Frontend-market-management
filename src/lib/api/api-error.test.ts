import { describe, expect, it } from 'vitest';

import { parseApiResponse } from './api-error';

function buildResponse(options: { ok: boolean; status: number; payload: unknown }) {
  return {
    ok: options.ok,
    status: options.status,
    json: async () => options.payload,
  } as Pick<Response, 'ok' | 'status' | 'json'> as Response;
}

describe('parseApiResponse', () => {
  it('devuelve payload cuando la respuesta es exitosa', async () => {
    const response = buildResponse({
      ok: true,
      status: 200,
      payload: { id: 'p-1', codigo: 'A100', precio_venta: 1200 },
    });

    const payload = await parseApiResponse<{ id: string; codigo: string; precio_venta: number }>(
      response,
      'Error al listar productos'
    );

    expect(payload.codigo).toBe('A100');
    expect(payload.precio_venta).toBe(1200);
  });

  it('normaliza errores conocidos con status, code y mensajes', async () => {
    const validationResponse = buildResponse({
      ok: false,
      status: 400,
      payload: {
        statusCode: 400,
        error: 'Bad Request',
        message: ['codigo requerido', 'precio invalido'],
      },
    });

    const forbiddenResponse = buildResponse({
      ok: false,
      status: 403,
      payload: {
        statusCode: 403,
        message: 'No autorizado para esta acción',
      },
    });

    await expect(parseApiResponse(validationResponse, 'Error genérico')).rejects.toMatchObject({
      status: 400,
      code: 'validation_error',
      messages: ['codigo requerido', 'precio invalido'],
    });

    await expect(parseApiResponse(forbiddenResponse, 'Error genérico')).rejects.toMatchObject({
      status: 403,
      code: 'forbidden',
      messages: ['No autorizado para esta acción'],
    });
  });

  it('usa fallback cuando el backend no devuelve mensaje legible', async () => {
    const response = buildResponse({
      ok: false,
      status: 503,
      payload: { dependency: 'reports' },
    });

    await expect(parseApiResponse(response, 'Servicio temporalmente no disponible')).rejects.toMatchObject({
      status: 503,
      code: 'service_unavailable',
      messages: ['Servicio temporalmente no disponible'],
    });
  });
});
