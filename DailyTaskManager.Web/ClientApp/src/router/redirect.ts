import type { LocationQueryValue } from 'vue-router'

/**
 * The "?redirect=" value after login, made safe. Only an address INSIDE our app is accepted ("/projects/42").
 * Without this check, a link like /login?redirect=https://evil.example would send the user to another site right
 * after they typed their password there (an "open redirect", used for phishing).
 */
export function safeRedirect(value: LocationQueryValue | LocationQueryValue[] | undefined): string {
  const path = Array.isArray(value) ? value[0] : value

  // Must start with ONE "/": "//evil.example" means "another site" to the browser.
  if (typeof path === 'string' && path.startsWith('/') && !path.startsWith('//')) {
    return path
  }

  return '/'
}
