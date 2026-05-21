import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import VerifyEmail from './pages/VerifyEmail';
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
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/trip/new" element={<Dashboard />} />
          <Route path="/trip/:id" element={<Dashboard />} />
        </Routes>
      </Router>
    </SettingsProvider>
  );
}

export default App;
