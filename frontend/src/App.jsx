import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SurveyPage from './pages/SurveyPage';
import DashboardPage from './pages/DashboardPage';
import ResponsesPage from './pages/ResponsesPage';
import AccountsPage from './pages/AccountsPage';

// Accueil : le questionnaire (public), ou le tableau de bord pour un admin
function Home() {
  const { isAdmin } = useAuth();
  return <Navigate to={isAdmin ? '/admin' : '/survey'} replace />;
}

// Questionnaire ouvert à tous ; un admin est renvoyé vers ses statistiques
function PublicSurvey() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Navigate to="/admin" replace /> : <SurveyPage />;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/survey" element={<PublicSurvey />} />
          <Route path="/admin" element={<ProtectedRoute role="ADMIN"><DashboardPage /></ProtectedRoute>} />
          <Route path="/admin/responses" element={<ProtectedRoute role="ADMIN"><ResponsesPage /></ProtectedRoute>} />
          <Route path="/admin/accounts" element={<ProtectedRoute role="ADMIN"><AccountsPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
