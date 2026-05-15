import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import { auth } from '../config/firebase';
import axios from 'axios';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔥 Listen to auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();

          const response = await axios.get(
            'http://localhost:5000/api/auth/me',
            {
              headers: { Authorization: `Bearer ${token}` }
            }
          );

          setUser({
            ...firebaseUser,
            ...response.data
          });

        } catch (error) {
          console.error("Failed to fetch user from backend", error);
          setUser(firebaseUser);
        }
      } else {
        setUser(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // 🔥 SIGNUP (correct way)
  const signup = async (email, password, role) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);

    const token = await userCredential.user.getIdToken();

    // Register in backend WITH TOKEN
    const response = await axios.post(
      'http://localhost:5000/api/auth/register',
      { role },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    // Force token refresh to pick up custom claims set by backend
    const refreshedToken = await userCredential.user.getIdToken(true);
    
    // Update local user state immediately with role
    setUser({ ...userCredential.user, ...response.data });
    
    return userCredential;
  };

  // 🔥 LOGIN (sync with backend)
  const login = async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);

    const token = await userCredential.user.getIdToken(true); // Force refresh to get latest claims

    let userData;
    try {
      // First try to fetch the existing user
      const response = await axios.get(
        'http://localhost:5000/api/auth/me',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      userData = response.data;
    } catch (error) {
      // If user is in Firebase but missing in MongoDB (e.g., DB wipe), recreate them
      if (error.response && error.response.status === 404) {
        // Try to read role from token claims, default to Employee
        const tokenPayload = JSON.parse(atob(token.split('.')[1]));
        const fallbackRole = tokenPayload.role || "Employee";
        
        const response = await axios.post(
          'http://localhost:5000/api/auth/register',
          { role: fallbackRole },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        userData = response.data;
      } else {
        throw error;
      }
    }

    // Update local user state immediately with role
    setUser({ ...userCredential.user, ...userData });

    return userCredential;
  };

  const logout = () => signOut(auth);

  const value = { user, login, signup, logout, loading };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};