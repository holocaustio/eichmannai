import { describe, expect, it } from 'vitest';
import { silentSignInUrl, withoutMark } from '@/lib/accounts/silent';

const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36';
const at = (search: string, hash = '') => ({ pathname: '/witnesses/Adolf%20Rosenberg', search, hash });

describe('looking for a sign-in made on another Holocaust IO site', () => {
  it('comes back to the same page and line', () => {
    const url = new URL(silentSignInUrl(at('?q=ghetto', '#s21-t40-en'), CHROME)!, 'https://theeichmanntrial.org');
    expect(url.pathname).toBe('/api/auth/login');
    expect(url.searchParams.has('silent')).toBe(true);
    expect(url.searchParams.get('next')).toBe('/witnesses/Adolf%20Rosenberg?q=ghetto#s21-t40-en');
  });

  it('does not look again after coming back, or after a sign-in that failed', () => {
    expect(silentSignInUrl(at('?q=ghetto&checked=1'), CHROME)).toBeNull();
    expect(silentSignInUrl(at('?error=sign-in&next=%2Fonboarding'), CHROME)).toBeNull();
  });

  it('leaves crawlers on the page', () => {
    expect(silentSignInUrl(at(''), 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBeNull();
  });

  it('takes only its own mark off the address', () => {
    expect(withoutMark('?q=ghetto&checked=1')).toBe('?q=ghetto');
    expect(withoutMark('?checked=1')).toBe('');
    expect(withoutMark('?q=a%20b')).toBe('?q=a%20b');
  });
});
