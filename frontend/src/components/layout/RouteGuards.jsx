/**
 * Route guards. These only decide what the browser shows; the gateway still enforces authentication
 * on every data endpoint, so a guest never receives private data whatever the client renders.
 */
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { SignInPage } from '../../pages/SignInPage.jsx';
import { privateRouteView, safeRedirect } from '../../utils/authRouting.js';
import { PageSkeleton } from '../common/Skeleton.jsx';

/** Private page: shows sign-in in place (the URL is kept, so the page appears once signed in). */
export function RequireAuth({ children }) {
  const { status } = useAuth();
  const view = privateRouteView(status);
  if (view === 'loading') return <PageSkeleton />;
  if (view === 'signin') return <SignInPage reason="Sign in to open this page. Your projects and images are private to your account." />;
  return children;
}

/** /signin and /register: signed-in users go on to where they were heading (or the overview). */
export function GuestOnly({ mode }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageSkeleton />;
  if (status === 'signedIn') return <Navigate to={safeRedirect(location.state?.from)} replace />;
  return <SignInPage key={mode} initialMode={mode} />;
}
