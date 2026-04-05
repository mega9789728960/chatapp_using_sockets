import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/useAuthStore';
import Home from './Home';
import Chat from './Chat';
import './App.css';

function App() {
  const { authUser, checkAuth, isCheckingAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isCheckingAuth) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p>Loading ChatApp…</p>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route
          path="/"
          element={authUser ? <Navigate to="/chat" /> : <Home />}
        />
        <Route
          path="/chat"
          element={authUser ? <Chat /> : <Navigate to="/" />}
        />
      </Routes>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: 'rgba(15, 58, 50, 0.95)',
            color: '#f0f2f5',
            border: '1px solid rgba(37, 211, 102, 0.2)',
            borderRadius: '12px',
            backdropFilter: 'blur(10px)',
            fontFamily: "'Inter', sans-serif",
            fontSize: '0.88rem',
          },
          success: {
            iconTheme: {
              primary: '#25d366',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ff6b6b',
              secondary: '#fff',
            },
          },
        }}
      />
    </>
  );
}

export default App;
