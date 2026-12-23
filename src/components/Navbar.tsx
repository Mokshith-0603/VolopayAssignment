'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Car,
  Compass,
  Menu,
  Moon,
  PlusCircle,
  Plug,
  Sun,
  User as UserIcon,
  LogOut,
  X,
  Home,
  Route,
  Settings,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/pool', label: 'Find a Ride' },
  { href: '/offer', label: 'Offer a Ride' },
  { href: '/book', label: 'Book Private' },
  { href: '/connect-claude', label: 'Connect Claude' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, loading: authLoading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    router.push('/');
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-surface-border/80 dark:border-brand-dark-border bg-white/95 dark:bg-brand-dark-bg/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link href={user ? '/home' : '/'} className="shrink-0">
              <Logo size="md" />
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {user && (
                <Link
                  href="/home"
                  className={cn(
                    'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    pathname === '/home'
                      ? 'text-brand-orange bg-brand-orange-tint dark:bg-brand-orange/15'
                      : 'text-ink-secondary dark:text-ink-dark-muted hover:text-brand-navy dark:hover:text-white'
                  )}
                >
                  Dashboard
                </Link>
              )}
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    pathname === link.href || pathname?.startsWith(`${link.href}/`)
                      ? 'text-brand-orange bg-brand-orange-tint dark:bg-brand-orange/15'
                      : 'text-ink-secondary dark:text-ink-dark-muted hover:text-brand-navy dark:hover:text-white'
                  )}
                >
                  {link.label}
                </Link>
              ))}
              {user && (
                <Link
                  href="/my-rides"
                  className={cn(
                    'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    pathname?.startsWith('/my-rides')
                      ? 'text-brand-orange bg-brand-orange-tint dark:bg-brand-orange/15'
                      : 'text-ink-secondary dark:text-ink-dark-muted hover:text-brand-navy dark:hover:text-white'
                  )}
                >
                  My Rides
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-ink-secondary dark:text-ink-dark-muted hover:bg-gray-100 dark:hover:bg-brand-dark-elevated transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {authLoading ? (
              <div
                aria-label="Checking session"
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-surface-border dark:border-brand-dark-border animate-pulse"
              >
                <span className="w-7 h-7 rounded-full bg-gray-200 dark:bg-brand-dark-elevated" />
                <span className="hidden sm:inline w-14 h-3.5 rounded bg-gray-200 dark:bg-brand-dark-elevated" />
              </div>
            ) : user ? (
              <>
                <Link
                  href="/notifications"
                  aria-label="Notifications"
                  className="p-2 rounded-lg text-ink-secondary dark:text-ink-dark-muted hover:bg-gray-100 dark:hover:bg-brand-dark-elevated transition-colors"
                >
                  <Bell className="w-4 h-4" />
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-surface-border dark:border-brand-dark-border hover:border-brand-orange/50 transition-colors"
                  >
                    {profile?.profileImage || user.photoURL ? (
                      <img
                        src={profile?.profileImage || user.photoURL || ''}
                        alt={profile?.fullName || user.displayName || 'Profile'}
                        className="w-7 h-7 rounded-full object-cover"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-brand-orange text-white text-xs font-bold flex items-center justify-center">
                        {(profile?.fullName || user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="hidden sm:inline text-sm font-medium text-brand-navy dark:text-white max-w-[120px] truncate">
                      {(profile?.fullName || user.displayName || user.email?.split('@')[0] || 'Account').split(' ')[0]}
                    </span>
                  </button>

                  {menuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-56 rounded-xl border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card shadow-elevated z-50 py-1.5">
                        <div className="px-3.5 py-2 border-b border-surface-border dark:border-brand-dark-border">
                          <p className="text-sm font-semibold text-brand-navy dark:text-white truncate">
                            {profile?.fullName || 'Traveller'}
                          </p>
                          <p className="text-xs text-ink-secondary dark:text-ink-dark-muted truncate">
                            {user.email}
                          </p>
                        </div>
                        <Link
                          href="/my-rides/drafts"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink-primary dark:text-ink-dark hover:bg-gray-50 dark:hover:bg-brand-dark-elevated"
                        >
                          <Route className="w-4 h-4 text-brand-orange" />
                          My Drafts (Claude & Web)
                        </Link>
                        <Link
                          href="/driver"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink-primary dark:text-ink-dark hover:bg-gray-50 dark:hover:bg-brand-dark-elevated"
                        >
                          <Car className="w-4 h-4 text-ink-secondary" />
                          Driver Hub
                        </Link>
                        <Link
                          href="/profile"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink-primary dark:text-ink-dark hover:bg-gray-50 dark:hover:bg-brand-dark-elevated"
                        >
                          <UserIcon className="w-4 h-4 text-ink-secondary" />
                          Profile
                        </Link>
                        <Link
                          href="/settings"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink-primary dark:text-ink-dark hover:bg-gray-50 dark:hover:bg-brand-dark-elevated"
                        >
                          <Settings className="w-4 h-4 text-ink-secondary" />
                          Settings
                        </Link>
                        <div className="my-1 border-t border-surface-border dark:border-brand-dark-border" />
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-semibold text-brand-navy dark:text-white hover:bg-gray-100 dark:hover:bg-brand-dark-elevated transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-brand-orange hover:bg-brand-orange-deep text-white shadow-glow transition-colors"
                >
                  Get Started
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle menu"
              className="md:hidden p-2 rounded-lg text-ink-secondary dark:text-ink-dark-muted hover:bg-gray-100 dark:hover:bg-brand-dark-elevated"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        {mobileOpen && (
          <div className="md:hidden border-t border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card px-4 py-3 space-y-1">
            {user && (
              <Link
                href="/home"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-brand-navy dark:text-white hover:bg-gray-100 dark:hover:bg-brand-dark-elevated"
              >
                Dashboard
              </Link>
            )}
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-brand-navy dark:text-white hover:bg-gray-100 dark:hover:bg-brand-dark-elevated"
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  href="/my-rides"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-medium text-brand-navy dark:text-white hover:bg-gray-100 dark:hover:bg-brand-dark-elevated"
                >
                  My Rides &amp; Drafts
                </Link>
                <Link
                  href="/driver"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-medium text-brand-navy dark:text-white hover:bg-gray-100 dark:hover:bg-brand-dark-elevated"
                >
                  Driver Hub
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-medium text-brand-navy dark:text-white hover:bg-gray-100 dark:hover:bg-brand-dark-elevated"
                >
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void handleLogout();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="pt-2 flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg text-sm font-semibold border border-surface-border dark:border-brand-dark-border text-brand-navy dark:text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg text-sm font-semibold bg-brand-orange text-white"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Mobile bottom navigation bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-surface-border dark:border-brand-dark-border bg-white/95 dark:bg-brand-dark-card/95 backdrop-blur-md">
        <div className="grid grid-cols-5 h-16">
          <Link
            href={user ? '/home' : '/'}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium',
              pathname === '/' || pathname === '/home'
                ? 'text-brand-orange'
                : 'text-ink-secondary dark:text-ink-dark-muted'
            )}
          >
            <Home className="w-5 h-5" />
            Home
          </Link>
          <Link
            href="/pool"
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium',
              pathname?.startsWith('/pool')
                ? 'text-brand-orange'
                : 'text-ink-secondary dark:text-ink-dark-muted'
            )}
          >
            <Compass className="w-5 h-5" />
            Pool
          </Link>
          <Link
            href="/offer"
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium',
              pathname === '/offer'
                ? 'text-brand-orange'
                : 'text-ink-secondary dark:text-ink-dark-muted'
            )}
          >
            <PlusCircle className="w-5 h-5" />
            Offer
          </Link>
          <Link
            href="/book"
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium',
              pathname === '/book'
                ? 'text-brand-orange'
                : 'text-ink-secondary dark:text-ink-dark-muted'
            )}
          >
            <Car className="w-5 h-5" />
            Book
          </Link>
          <Link
            href="/connect-claude"
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium',
              pathname === '/connect-claude'
                ? 'text-brand-orange'
                : 'text-ink-secondary dark:text-ink-dark-muted'
            )}
          >
            <Plug className="w-5 h-5" />
            Claude
          </Link>
        </div>
      </nav>
    </>
  );
}
