import { expect, it } from 'vitest';
import { nextVersion } from './release.mjs';

it('bumps the patch by default', () => {
  expect(nextVersion('0.4.0')).toBe('0.4.1');
  expect(nextVersion('0.4.9', 'patch')).toBe('0.4.10');
});

it('bumps minor and major', () => {
  expect(nextVersion('0.4.3', 'minor')).toBe('0.5.0');
  expect(nextVersion('0.4.3', 'major')).toBe('1.0.0');
});

it('accepts an explicit greater version', () => {
  expect(nextVersion('0.4.0', '1.0.0')).toBe('1.0.0');
  expect(nextVersion('0.4.0', '0.4.2')).toBe('0.4.2');
});

it('rejects invalid or non-greater versions', () => {
  expect(() => nextVersion('0.4.0', '0.4.0')).toThrow('not greater');
  expect(() => nextVersion('0.4.0', '0.3.9')).toThrow('not greater');
  expect(() => nextVersion('0.4.0', '1.0')).toThrow('expected');
  expect(() => nextVersion('0.4.0', 'v1.0.0')).toThrow('expected');
  expect(() => nextVersion('0.4.0', 'huge')).toThrow('expected');
});
