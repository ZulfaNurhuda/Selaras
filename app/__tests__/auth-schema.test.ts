import { loginSchema, registerSchema } from '../src/features/auth/schema';

describe('loginSchema', () => {
  it('menerima email dan kata sandi yang valid', () => {
    const result = loginSchema.safeParse({ email: 'a@b.com', password: 'apa saja' });
    expect(result.success).toBe(true);
  });

  it('menolak email yang bukan format email', () => {
    const result = loginSchema.safeParse({ email: 'bukan-email', password: 'x' });
    expect(result.success).toBe(false);
  });

  it('menolak kata sandi kosong', () => {
    const result = loginSchema.safeParse({ email: 'a@b.com', password: '' });
    expect(result.success).toBe(false);
  });
});

describe('registerSchema', () => {
  it('menolak kata sandi kurang dari 10 karakter', () => {
    const result = registerSchema.safeParse({
      email: 'a@b.com',
      password: 'pendek12',
      displayName: 'A',
    });
    expect(result.success).toBe(false);
  });

  it('menerima kata sandi tepat 10 karakter', () => {
    const result = registerSchema.safeParse({
      email: 'a@b.com',
      password: '1234567890',
      displayName: 'A',
    });
    expect(result.success).toBe(true);
  });

  it('menolak nama tampilan kosong', () => {
    const result = registerSchema.safeParse({
      email: 'a@b.com',
      password: '1234567890',
      displayName: '',
    });
    expect(result.success).toBe(false);
  });

  it('menolak nama tampilan lebih dari 50 karakter', () => {
    const result = registerSchema.safeParse({
      email: 'a@b.com',
      password: '1234567890',
      displayName: 'x'.repeat(51),
    });
    expect(result.success).toBe(false);
  });
});
