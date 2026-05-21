import { useLocation } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const ROUTE_TITLES = {
  '/': 'Login',
  '/login': 'Login',
  '/verify-email': 'Verify Email',
  '/dashboard': 'Dashboard',
};

export default function DocumentTitle() {
  const { pathname } = useLocation();
  useDocumentTitle(ROUTE_TITLES[pathname] ?? null);
  return null;
}
