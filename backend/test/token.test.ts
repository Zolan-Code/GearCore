import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firmarToken, verificarToken } from '../src/auth/token.ts';

process.env.JWT_SECRET = 'x'.repeat(40);

test('token válido devuelve el id del usuario', () => {
  assert.equal(verificarToken(firmarToken('usuario-1')), 'usuario-1');
});

test('token alterado o vencido se rechaza', () => {
  const token = firmarToken('usuario-1');
  const [h, , f] = token.split('.');
  const falso = Buffer.from(JSON.stringify({ sub: 'admin', exp: 9999999999 })).toString('base64url');
  assert.equal(verificarToken(`${h}.${falso}.${f}`), null);
  assert.equal(verificarToken(firmarToken('usuario-1', -1)), null);
  assert.equal(verificarToken('basura'), null);
});

test('token firmado con otro secreto se rechaza', () => {
  const token = firmarToken('usuario-1');
  process.env.JWT_SECRET = 'y'.repeat(40);
  assert.equal(verificarToken(token), null);
});
