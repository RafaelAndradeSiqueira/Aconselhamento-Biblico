import { randomBytes } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { DataCipher } from '../src/common/security/data-cipher.js';
import { originGuard } from '../src/common/security/origin-guard.js';
import { hashPassword, verifyPassword } from '../src/common/security/passwords.js';
import { generateToken, hashToken } from '../src/common/security/tokens.js';
import { buildHistory, titleFromThemes, type StoredTurn } from '../src/modules/conversations/conversation-history.js';
import type { CounselingResult } from '../src/modules/counseling/graph/counseling.state.js';

const key = randomBytes(32).toString('base64');

describe('DataCipher', () => {
  it('cifra e decifra, com IV novo a cada vez', () => {
    const cipher = new DataCipher(key);
    const a = cipher.encrypt('Estou com medo de perder o emprego.');
    const b = cipher.encrypt('Estou com medo de perder o emprego.');

    expect(a).toMatch(/^v1:/);
    expect(a).not.toBe(b);
    expect(a).not.toContain('medo');
    expect(cipher.decrypt(a)).toBe('Estou com medo de perder o emprego.');
  });

  it('recusa texto adulterado e chave errada', () => {
    const cipher = new DataCipher(key);
    const payload = cipher.encrypt('relato');
    const raw = Buffer.from(payload.slice(3), 'base64');

    raw[raw.length - 1] = raw.at(-1)! ^ 1;
    expect(() => cipher.decrypt(`v1:${raw.toString('base64')}`)).toThrow();
    expect(() => new DataCipher(randomBytes(32).toString('base64')).decrypt(payload)).toThrow();
  });

  it('exige chave de 32 bytes', () => {
    expect(() => new DataCipher(randomBytes(16).toString('base64'))).toThrow(/32 bytes/);
  });

  it('cifra JSON', () => {
    const cipher = new DataCipher(key);

    expect(cipher.decryptJson(cipher.encryptJson({ kind: 'off_topic', text: 'x' }))).toEqual({ kind: 'off_topic', text: 'x' });
  });
});

describe('senhas e tokens', () => {
  it('hash de senha confere só com a senha certa', async () => {
    const hash = await hashPassword('uma frase longa de teste');

    expect(hash).not.toContain('frase');
    expect(await verifyPassword('uma frase longa de teste', hash)).toBe(true);
    expect(await verifyPassword('outra senha qualquer', hash)).toBe(false);
  }, 20_000);

  it('token opaco e hash determinístico', () => {
    const token = generateToken();

    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(generateToken()).not.toBe(token);
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).toHaveLength(64);
  });
});

describe('originGuard', () => {
  const guard = originGuard(['http://localhost:5173']);

  const run = (method: string, origin?: string) => {
    const next = vi.fn();
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));

    guard({ method, headers: origin ? { origin } : {} } as never, { status } as never, next);

    return { next, status };
  };

  it('deixa passar leitura, origem do app e chamadas sem Origin', () => {
    expect(run('GET', 'https://outro.site').next).toHaveBeenCalled();
    expect(run('POST', 'http://localhost:5173').next).toHaveBeenCalled();
    expect(run('POST').next).toHaveBeenCalled();
  });

  it('bloqueia escrita vinda de outro site', () => {
    const { next, status } = run('POST', 'https://outro.site');

    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(403);
  });
});

describe('histórico da conversa', () => {
  const counsel: CounselingResult = {
    kind: 'counsel',
    understanding: 'Compreensão.',
    guidance: 'Orientação.',
    citations: [{ passageId: 'PHP.4.6-7', reference: 'Filipenses 4.6-7', verseStart: 6, verseEnd: 7, why: 'Porque sim.', verses: [] }],
    application: 'Aplicação.',
    encouragement: 'Encorajamento.',
  } as CounselingResult;

  it('fica vazio se ainda não houve aconselhamento (próximo envio é relato novo)', () => {
    const turns: StoredTurn[] = [
      { role: 'user', content: 'qual o resultado do jogo?', result: null },
      { role: 'assistant', content: null, result: { kind: 'off_topic', text: 'Fora do tema.' } },
    ];

    expect(buildHistory(turns)).toEqual([]);
  });

  it('monta pares pessoa/conselheiro com as referências citadas', () => {
    const turns: StoredTurn[] = [
      { role: 'user', content: 'Estou ansioso com o trabalho.', result: null },
      { role: 'assistant', content: null, result: counsel },
      { role: 'user', content: 'E se piorar?', result: null },
    ];
    const history = buildHistory(turns);

    expect(history).toHaveLength(2);
    expect(history[0]).toEqual({ role: 'user', content: 'Estou ansioso com o trabalho.' });
    expect(history[1]!.content).toContain('Filipenses 4.6-7');
  });

  it('título vem dos dois primeiros temas', () => {
    expect(titleFromThemes([])).toBeNull();
    expect(titleFromThemes(['ansiedade', 'medo'] as never)).toContain('·');
  });
});
