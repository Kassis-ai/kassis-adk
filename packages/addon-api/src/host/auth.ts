/**
 * Signed-in user and request auth for addon frontends (Kassis plan K1).
 * Loose first: fields the host adds later stay readable through the index signature.
 */
import type { HostUser } from './entities.js';

export interface AuthContextValue {
  user: HostUser | null;
  currentUser?: HostUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  logout: (scope?: 'all' | 'device') => Promise<void>;
  updateUser: (userData: Partial<HostUser>) => void;
  hasPermission: (permission: string) => boolean;
  [key: string]: unknown;
}

export type UseAuth = () => AuthContextValue;
export declare const useAuth: UseAuth;

export type GetAuthHeaders = () => Record<string, string>;
export declare const getAuthHeaders: GetAuthHeaders;

export type GetAuthToken = () => string;
export declare const getAuthToken: GetAuthToken;
