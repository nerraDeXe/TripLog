import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import VerifyEmail from './pages/VerifyEmail';
import Favorites from './pages/Favorites';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import DocumentTitle from './components/DocumentTitle';
import { SettingsProvider } from './contexts/SettingsContext';
import './index.css';

function App() {
  return (
    <SettingsProvider>
      <Router>
        <DocumentTitle />
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/trip/new" element={<Dashboard />} />
          <Route path="/trip/:id" element={<Dashboard />} />
          <Route path="/favorites" element={<Favorites />} />
        </Routes>
      </Router>
    </SettingsProvider>
  );
}

export default App;
