import { hashPassword, verifyPassword } from './password';

describe('password hashing', () => {
  it('uses argon2id and a random salt', async () => {
    const a = await hashPassword('correct horse battery');
    const b = await hashPassword('correct horse battery');
    expect(a).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(a).not.toBe(b);
    expect(a).not.toContain('correct horse battery');
  });

  it('verifies only the right password', async () => {
    const h = await hashPassword('correct horse battery');
    await expect(verifyPassword(h, 'correct horse battery')).resolves.toBe(
      true,
    );
    await expect(verifyPassword(h, 'wrong')).resolves.toBe(false);
  });

  it('returns false for a malformed hash instead of throwing', async () => {
    await expect(verifyPassword('not-a-hash', 'x')).resolves.toBe(false);
  });
});
