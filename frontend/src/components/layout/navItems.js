/** Primary navigation (order matches the product design). `primary` items stay visible on tablets. */
import { Cpu, FolderOpen, GitCompare, History, LayoutDashboard, Layers, Sparkles, Wand2 } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', end: true, icon: Sparkles, group: 'Workspace', primary: true },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Workspace', primary: true },
  { to: '/enhance', label: 'Enhance', icon: Wand2, group: 'Workspace', primary: true },
  { to: '/compare', label: 'Compare', icon: GitCompare, group: 'Workspace', primary: true },
  { to: '/batches', label: 'Batch Processing', icon: Layers, group: 'Workspace' },
  { to: '/models', label: 'Models', icon: Cpu, group: 'Library' },
  { to: '/projects', label: 'Projects', icon: FolderOpen, group: 'Library' },
  { to: '/history', label: 'History', icon: History, group: 'Library' },
];

/** Routes that belong to a nav section without being its exact path. */
export function sectionFor(pathname) {
  if (pathname.startsWith('/runs/')) return '/history';
  if (pathname.startsWith('/batches/')) return '/batches';
  if (pathname.startsWith('/projects/')) return '/projects';
  return null;
}

/** The nav item that owns a path (exact match, `end` items exact only, else section prefix). */
export function activeItemFor(pathname) {
  const section = sectionFor(pathname);
  return NAV_ITEMS.find((item) => (item.end ? pathname === item.to : pathname === item.to || section === item.to)) ?? null;
}
