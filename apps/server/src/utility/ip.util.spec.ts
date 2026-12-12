import { describe, expect, it } from 'vitest';

import { IpUtil } from './ip.util';

describe('IpUtil', () => {
  describe('accountEmailTracker', () => {
    it.each([
      ['  User@Example.COM  ', 'user@example.com'],
      ['MiXeD@Case.COM', 'mixed@case.com'],
      ['\tuser@example.com\n', 'user@example.com'],
      [' \r\n user@example.com \t ', 'user@example.com'],
      ['user.name+tag@example.com', 'user.name+tag@example.com'],
      ['  User Name@Example.COM  ', 'user name@example.com'],
      ['', ''],
      ['   ', ''],
      ['\t\n\r ', ''],
    ])('should normalize %j to %j', (email, expected) => {
      expect(IpUtil.accountEmailTracker({ body: { email } })).toBe(expected);
    });

    it('should compose a decomposed email into Unicode NFC', () => {
      const decomposed = 'e\u0301';

      const result = IpUtil.accountEmailTracker({
        body: { email: `  ${decomposed}@Example.com ` },
      });

      expect(result).toBe('\u00e9@example.com');
      expect(result === result.normalize('NFC')).toBe(true);
      expect(result).toContain('\u00e9');
      expect(result).not.toContain('\u0301');
    });

    it('should normalize a mixed-case decomposed email', () => {
      const result = IpUtil.accountEmailTracker({ body: { email: 'JOSE\u0301@Example.com' } });

      expect(result).toBe('jos\u00e9@example.com');
      expect(result).toBe(result.normalize('NFC'));
    });

    it('should leave an already composed email in NFC', () => {
      const composed = 'jos\u00e9@example.com';

      const result = IpUtil.accountEmailTracker({ body: { email: ` ${composed} ` } });

      expect(result).toBe(composed);
      expect(result).toBe(result.normalize('NFC'));
    });

    it.each([
      ['a number', 42],
      ['null', null],
      ['undefined', undefined],
      ['an object', { email: 'user@example.com' }],
      ['an array', ['user@example.com']],
      ['a boolean', true],
    ])('should return an empty string when email is %s', (_label, email) => {
      expect(IpUtil.accountEmailTracker({ body: { email } })).toBe('');
    });

    it.each([
      ['a missing body', {}],
      ['an undefined body', { body: undefined }],
      ['an empty body', { body: {} }],
    ])('should return an empty string for %s', (_label, req) => {
      expect(IpUtil.accountEmailTracker(req)).toBe('');
    });

    it('should only read body.email and ignore other keys', () => {
      const req = {
        body: {
          email: '  User@Example.COM  ',
          extra: { nested: true },
          password: 'secret',
        },
        headers: { 'x-forwarded-for': '127.0.0.1' },
        query: { email: 'other@example.com' },
      };

      expect(IpUtil.accountEmailTracker(req)).toBe('user@example.com');
    });

    it('should not mutate the request object', () => {
      const req = { body: { email: '  User@Example.COM  ' } };
      const before = JSON.stringify(req);

      IpUtil.accountEmailTracker(req);

      expect(JSON.stringify(req)).toBe(before);
      expect(req.body.email).toBe('  User@Example.COM  ');
    });
  });
});
