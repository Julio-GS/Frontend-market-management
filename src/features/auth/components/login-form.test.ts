import { describe, expect, it } from 'vitest';
import { LoginSchema } from './login-form.schema';

describe('LoginSchema', () => {
  it('acepta credenciales válidas por username/password', () => {
    const result = LoginSchema.safeParse({
      username: 'cajero',
      password: '123456',
    });

    expect(result.success).toBe(true);
  });

  it('rechaza username corto', () => {
    const result = LoginSchema.safeParse({
      username: 'ab',
      password: '123456',
    });

    expect(result.success).toBe(false);
  });

  it('rechaza password corto', () => {
    const result = LoginSchema.safeParse({
      username: 'cajero',
      password: '123',
    });

    expect(result.success).toBe(false);
  });
});
