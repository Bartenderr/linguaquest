import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useGameStore } from './store/gameStore';
import { useTheme } from './hooks/useTheme';

import Landing from './pages/Landing';
import Onboarding from './pages/Onboarding';
import EasyLevel from './pages/EasyLevel';
import MediumLevel from './pages/MediumLevel';
import HardLevel from './pages/HardLevel';
import Summary from './pages/Summary';
import WelcomeProject from './pages/WelcomeProject';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAudio from './pages/admin/AdminAudio';
import AdminCodes from './pages/admin/AdminCodes';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminLayout from './pages/admin/AdminLayout';

function ProtectedRoute({ children, minLevel }: { children: React.ReactNode; minLevel?: string }) {
  const { sessionToken, currentLevel } = useGameStore();

  if (!sessionToken) return <Navigate to="/" replace />;

  const levelOrder = ['onboarding', 'easy', 'medium', 'hard', 'summary'];
  if (minLevel && levelOrder.indexOf(currentLevel) < levelOrder.indexOf(minLevel)) {
    const redirectMap: Record<string, string> = {
      onboarding: '/onboarding',
      easy: '/level/easy',
      medium: '/level/medium',
      hard: '/level/hard',
    };
    return <Navigate to={redirectMap[currentLevel] ?? '/onboarding'} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  useTheme(); // Initialize theme

  return (
    <BrowserRouter>
      <AnimatePresence mode="wait">
        <Routes>
          {/* Contributor flow */}
          <Route path="/" element={<Landing />} />
          <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
          <Route path="/level/easy" element={<ProtectedRoute minLevel="easy"><EasyLevel /></ProtectedRoute>} />
          <Route path="/level/medium" element={<ProtectedRoute minLevel="medium"><MediumLevel /></ProtectedRoute>} />
          <Route path="/level/hard" element={<ProtectedRoute minLevel="hard"><HardLevel /></ProtectedRoute>} />
          <Route path="/summary" element={<ProtectedRoute minLevel="hard"><Summary /></ProtectedRoute>} />
          <Route path="/welcome" element={<ProtectedRoute><WelcomeProject /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="audio" element={<AdminAudio />} />
            <Route path="codes" element={<AdminCodes />} />
            <Route path="analytics" element={<AdminAnalytics />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </BrowserRouter>
  );
}
