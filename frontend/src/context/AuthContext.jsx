/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import { loginUser, sendRegisterOtp, verifyRegisterOtp, getMe } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('eventify_token'));
  const [loading, setLoading] = useState(true);

  function logout() {
    localStorage.removeItem('eventify_token');
    setToken(null);
    setUser(null);
  }

  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          const decoded = jwtDecode(token);
          // Check if token is expired
          if (decoded.exp * 1000 < Date.now()) {
            logout();
            return;
          }
          const { data } = await getMe();
          setUser(data);
        } catch (error) {
          console.error('Auth init error:', error);
          logout();
        }
      }
      setLoading(false);
    };
    initAuth();
  }, [token]);

  const login = async (credentials) => {
    const { data } = await loginUser(credentials);
    localStorage.setItem('eventify_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const sendOtp = async (userData) => {
    const { data } = await sendRegisterOtp(userData);
    return data;
  };

  const verifyOtp = async (verificationData) => {
    const { data } = await verifyRegisterOtp(verificationData);
    localStorage.setItem('eventify_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, sendOtp, verifyOtp, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
