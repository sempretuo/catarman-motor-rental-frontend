import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function ProtectedRoute({ children, allowedRole }) {
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const adminToken = localStorage.getItem('adminToken');

    const evaluateLocalAuth = () => {
      if (allowedRole === 'admin') {
        return Boolean(
          adminToken ||
            currentUser?.role === 'admin' ||
            currentUser?.email === 'admin@catarmanmoto.ph'
        );
      }
      if (allowedRole === 'customer') {
        return Boolean(currentUser);
      }
      return true;
    };

    const localOk = evaluateLocalAuth();
    setIsAuthorized(localOk);
    setAuthChecked(true);

    const verifyWithBackend = async () => {
      const token = adminToken || currentUser?.token;
      if (!token) return;

      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401 || res.status === 403) {
          if (allowedRole === 'admin') {
            localStorage.removeItem('adminToken');
          }
          setIsAuthorized(false);
          return;
        }

        if (!res.ok) return;
        const data = await res.json();
        const backendUser = data?.user || data;

        if (backendUser) {
          if (allowedRole === 'admin') {
            const validAdmin =
              backendUser.role === 'admin' ||
              backendUser.email === 'admin@catarmanmoto.ph';
            setIsAuthorized(validAdmin);
          } else if (allowedRole === 'customer') {
            setIsAuthorized(Boolean(backendUser.id || backendUser.email));
          }
        }
      } catch (err) {
        console.warn('Backend auth check unreachable; using localStorage session:', err);
      }
    };

    verifyWithBackend();
  }, [allowedRole]);

  if (!authChecked) {
    return null;
  }

  if (allowedRole === 'admin' && !isAuthorized) {
    return <Navigate to="/admin/login" replace />;
  }

  if (allowedRole === 'customer' && !isAuthorized) {
    return <Navigate to="/login" replace />;
  }

  return children;
}