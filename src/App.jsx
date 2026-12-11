import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './components/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import { MarketApp } from './main';

export default function App() {
  const { user, logout } = useAuth();
  const [demo, setDemo] = useState(false);
  return <BrowserRouter><Routes>
    <Route path="/" element={user || demo ? <Navigate to="/dashboard" replace /> : <Login onExplore={() => setDemo(true)} />} />
    <Route path="/dashboard" element={demo ? <MarketApp /> : <ProtectedRoute><MarketApp user={user} onLogout={logout} /></ProtectedRoute>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter>;
}
