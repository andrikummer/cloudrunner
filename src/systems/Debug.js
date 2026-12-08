// Debug-Modus über die Adresse: ?debug=1
// Weitere Schalter: ?labels=0 blendet die Platzhalter-Etiketten aus.

const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');

export const DEBUG = params.get('debug') === '1';

export function urlFlag(name) {
  return params.get(name);
}
