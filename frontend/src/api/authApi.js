/** Account endpoints. The session itself lives in an HttpOnly cookie that scripts cannot read. */
import { request } from './client.js';

export const getSession = (signal) => request('/auth/session', { signal });
export const signIn = (email, password) => request('/auth/login', { method: 'POST', body: { email, password } });
export const register = (email, password) => request('/auth/register', { method: 'POST', body: { email, password } });
export const signOut = () => request('/auth/logout', { method: 'POST' });
