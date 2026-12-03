export type AuthRoute = 'loading' | 'guest' | 'verify' | 'app';

export function getAuthRoute(loading: boolean, signedIn: boolean, verified: boolean): AuthRoute {
  if (loading) return 'loading';
  if (!signedIn) return 'guest';
  return verified ? 'app' : 'verify';
}
