import { createContext, useContext, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('cms_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Returns { ok: true } on a normal login, { ok: false } on failure, or
  // { ok: true, requiresOtp: true, userId } when the account has 2FA
  // enabled — the Login page then shows an OTP step and calls verifyOtp.
  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', { email, password });
      if (data.requiresOtp) {
        return { ok: true, requiresOtp: true, userId: data.userId };
      }
      localStorage.setItem('cms_token', data.token);
      localStorage.setItem('cms_user', JSON.stringify(data.user));
      setUser(data.user);
      return { ok: true };
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
      return { ok: false };
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyOtp = useCallback(async (userId, code) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/verify-otp', { userId, code });
      localStorage.setItem('cms_token', data.token);
      localStorage.setItem('cms_user', JSON.stringify(data.user));
      setUser(data.user);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired code.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('cms_token');
    localStorage.removeItem('cms_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, verifyOtp, logout, loading, error }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
