import bcrypt from 'bcryptjs';

const COST = 12;
let dummyHash: string | null = null;

export const hashPassword = (plain: string) => bcrypt.hash(plain, COST);

export async function verifyPassword(plain: string, hash: string | null | undefined): Promise<boolean> {
  dummyHash ??= await bcrypt.hash('senha-ficticia-para-tempo-constante', COST);
  const matches = await bcrypt.compare(plain, hash ?? dummyHash);

  return Boolean(hash) && matches;
}
