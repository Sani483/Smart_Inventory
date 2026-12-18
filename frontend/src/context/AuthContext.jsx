import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api.js';
import { AuthContext } from './authContext.js';

const TOKEN_KEY = 'smart-inventory.jwt';

const getStoredToken = () => window.localStorage.getItem(TOKEN_KEY);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const requestInterceptor = api.interceptors.request.use((config) => {
      const storedToken = getStoredToken();
      if (storedToken) {
        config.headers.Authorization = `Bearer ${storedToken}`;
      } else {
        delete config.headers.Authorization;
      }
      return config;
    });

    const responseInterceptor = api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 && getStoredToken()) {
          clearSession();
        }
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.request.eject(requestInterceptor);
      api.interceptors.response.eject(responseInterceptor);
    };
  }, [clearSession]);

  useEffect(() => {
    const storedToken = getStoredToken();
    if (!storedToken) {
      return undefined;
    }

    let active = true;
    api.get('/auth/me')
      .then(({ data }) => {
        if (!data?.user) {
          throw new Error('The server returned an invalid profile response.');
        }
        if (active) {
          setToken(storedToken);
          setUser(data.user);
        }
      })
      .catch((error) => {
        if (!active) {
          return;
        }
        if (error.response?.status === 401) {
          clearSession();
        } else {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    if (typeof data?.token !== 'string' || !data.user) {
      throw new Error('The server returned an invalid login response.');
    }

    window.localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details);
    if (!data?.user) {
      throw new Error('The server returned an invalid registration response.');
    }
    return data;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(() => ({
    user,
    token,
    isLoading,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout
  }), [user, token, isLoading, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
