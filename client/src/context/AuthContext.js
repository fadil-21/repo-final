import React, { createContext, useContext, useEffect, useState } from 'react';
import API from '../utils/api';

const AuthContext = createContext();

const persistSession = (data, setUser) => {
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data));
  setUser(data);
  return data;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password, role) => {
    const { data } = await API.post('/auth/login', { email, password, role });
    return persistSession(data, setUser);
  };

  const registerPatient = async (formData) => {
    const { data } = await API.post('/auth/register', formData);
    return persistSession(data, setUser);
  };

  const registerAdmin = async (formData) => {
    const { data } = await API.post('/auth/admin/register', formData);
    return persistSession(data, setUser);
  };

  const resetDoctorPassword = async (payload) => {
    const { data } = await API.post('/auth/doctor/reset-password', payload);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        registerPatient,
        registerAdmin,
        resetDoctorPassword,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
