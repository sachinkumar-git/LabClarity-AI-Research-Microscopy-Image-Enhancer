/** Navigation actions for signed-out visitors: sign in, and create an account when registration is open. */
import { LogIn, UserPlus } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { isPublicPath } from '../../utils/authRouting.js';
import { Button } from '../common/Button.jsx';

export function GuestActions({ stacked = false, onNavigate }) {
  const { registrationOpen } = useAuth();
  const { pathname, search } = useLocation();
  // From a private page, come back to it after signing in.
  const state = isPublicPath(pathname) ? undefined : { from: `${pathname}${search}` };
  const size = stacked ? 'md' : 'sm';

  return (
    <div className={stacked ? 'grid gap-2 sm:grid-cols-2' : 'flex items-center gap-1.5 sm:gap-2'}>
      <Button as={Link} to="/signin" state={state} onClick={onNavigate} variant={stacked ? 'secondary' : 'ghost'} size={size} icon={LogIn}>
        Sign In
      </Button>
      {registrationOpen && (
        // Phones and tablets keep only "Sign In" in the bar; "Create Account" is in the menu sheet / on the sign-in page.
        <span className={stacked ? 'grid' : 'hidden sm:inline-flex md:hidden lg:inline-flex'}>
          <Button as={Link} to="/register" state={state} onClick={onNavigate} size={size} icon={UserPlus}>
            Create Account
          </Button>
        </span>
      )}
    </div>
  );
}
