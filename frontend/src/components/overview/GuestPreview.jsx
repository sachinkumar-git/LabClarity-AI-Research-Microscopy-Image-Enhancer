/**
 * Overview content for signed-out visitors. Nothing here calls the data API: guests see honest empty
 * states (zero activity, no projects) and a way in, never another user's data or invented numbers.
 */
import { Folder, FolderLock, LogIn, UserPlus } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../common/Button.jsx';

const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Same shape as GET /stats, all zeros, so the overview cards render their normal empty layout. */
export function emptyStats(days, now = new Date()) {
  const timeline = Array.from({ length: days }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i));
    return { date: isoDay(d), runs: 0, completed: 0, failed: 0 };
  });
  return { totals: { completed: 0, experiments: 0 }, modelsUsed: 0, avgDurationMs: null, timeline };
}

/** Stands in for "Recent Projects": explains that projects are private and offers sign-in. */
export function GuestProjects() {
  const { registrationOpen } = useAuth();
  return (
    <section className="glass flex h-full flex-col p-5">
      <header className="mb-2 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-400/10 text-brand-400"><Folder className="size-5" aria-hidden /></span>
        <div>
          <h2 className="text-base font-semibold text-white">Recent Projects</h2>
          <p className="text-xs text-slate-500">Continue your research work</p>
        </div>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-ink-800 text-slate-400"><FolderLock className="size-5" aria-hidden /></span>
        <p className="max-w-xs text-sm text-slate-400">
          Projects, images and run history are private to each account. Sign in to pick up where you left off.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button as={Link} to="/signin" variant="secondary" size="sm" icon={LogIn}>Sign In</Button>
          {registrationOpen && <Button as={Link} to="/register" size="sm" icon={UserPlus}>Create Account</Button>}
        </div>
      </div>
    </section>
  );
}
