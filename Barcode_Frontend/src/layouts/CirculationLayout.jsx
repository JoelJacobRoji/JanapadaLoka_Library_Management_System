import React, { useCallback, useEffect, useState } from 'react';
import ConnectionModal from '../components/ConnectionModal';
import { getSupabaseConfig, getSupabaseClient } from '../services/supabaseClient';

const RECHECK_MS = 60_000;

const PILL = {
  checking: { dot: 'bg-white/40 animate-pulse', label: 'Checking catalogue…' },
  connected: { dot: 'bg-[#7fd3a8]', label: 'Catalogue connected' },
  unreachable: { dot: 'bg-[#f08a7e]', label: 'Can’t reach catalogue' },
  error: { dot: 'bg-[#f08a7e]', label: 'Catalogue error' },
  unconfigured: { dot: 'bg-[#f0c75e]', label: 'Connect catalogue' }
};

/* Ask the database for one row to learn whether it is really answering. */
async function probeCatalogue() {
  if (!getSupabaseConfig().isConfigured) return { status: 'unconfigured' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'unreachable', detail: 'This computer is offline.' };
  }
  try {
    const client = getSupabaseClient();
    if (!client) return { status: 'unconfigured' };
    const { error } = await client.from('book_copies').select('book_id').limit(1);
    if (!error) return { status: 'connected' };
    if (/failed to fetch|network|load failed/i.test(error.message)) {
      return { status: 'unreachable', detail: 'The database didn’t answer. The Supabase project may be paused.' };
    }
    return { status: 'error', detail: error.message };
  } catch (err) {
    return { status: 'unreachable', detail: err.message };
  }
}

function useCatalogueStatus() {
  const [state, setState] = useState({ status: 'checking' });

  const check = useCallback(async () => {
    setState((s) => (s.status === 'connected' ? s : { status: 'checking' }));
    setState(await probeCatalogue());
  }, []);

  useEffect(() => {
    check();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') check();
    }, RECHECK_MS);
    const onFocus = () => check();
    const onOffline = () => setState({ status: 'unreachable', detail: 'This computer is offline.' });
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    window.addEventListener('offline', onOffline);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      window.removeEventListener('offline', onOffline);
    };
  }, [check]);

  return [state, check];
}

export function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9" aria-hidden="true">
      <rect width="32" height="32" rx="6" fill="#f2f3ee" />
      <path d="M9 8h3v16H9zM14 8h3v16h-3zM19.2 8.6l2.9-.8 4 15.4-2.9.8z" fill="#1b2340" />
    </svg>
  );
}

function Nav({ page, className = '' }) {
  const links = [
    ['desk', '#/', 'Circulation'],
    ['librarians', '#/librarians', 'Librarians']
  ];
  return (
    <nav aria-label="Sections" className={`flex gap-6 ${className}`}>
      {links.map(([id, href, label]) => (
        <a
          key={id}
          href={href}
          aria-current={page === id ? 'page' : undefined}
          className={`border-b-2 py-1 text-sm font-medium transition-colors ${
            page === id ? 'border-white text-white' : 'border-transparent text-white/65 hover:text-white'
          }`}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}

export default function CirculationLayout({ children, staff, page = 'desk', onSignOut }) {
  const showNav = staff?.role === 'Head Librarian';
  const [dbModalOpen, setDbModalOpen] = useState(false);
  const [catalogue, recheck] = useCatalogueStatus();
  const pill = PILL[catalogue.status];

  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-ink px-4 text-white sm:px-6">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Mark />
            <div className="min-w-0 leading-tight">
              <p className="truncate font-serif text-lg font-medium">Janapada Loka Library</p>
              <p className="text-[0.8125rem] text-white/60">Circulation desk</p>
            </div>
            {showNav && <Nav page={page} className="ml-6 hidden border-l border-white/15 pl-6 lg:flex" />}
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <p className={`hidden text-sm text-white/70 ${showNav ? 'xl:block' : 'md:block'}`}>{today}</p>
            <button
              type="button"
              onClick={() => setDbModalOpen(true)}
              aria-label={`${pill.label}. Open database details`}
              title={catalogue.detail || pill.label}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1.5 text-[0.8125rem] font-medium text-white/90 transition-colors hover:border-white/40 hover:bg-white/5"
            >
              <span className={`h-2 w-2 rounded-full ${pill.dot}`} aria-hidden="true" />
              <span className="hidden sm:inline" aria-live="polite">{pill.label}</span>
            </button>
            {staff && (
              <div className="flex items-center gap-3 border-l border-white/15 pl-5">
                <p className="hidden text-right leading-tight sm:block">
                  <span className="block text-sm font-medium text-white">{staff.full_name}</span>
                  <span className="block text-[0.75rem] text-white/55">{staff.role}</span>
                </p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="rounded-md px-2 py-1.5 text-[0.8125rem] font-medium text-white/80 underline-offset-4 hover:text-white hover:underline"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
        {showNav && <Nav page={page} className="mx-auto max-w-6xl border-t border-white/10 pt-2 pb-2.5 lg:hidden" />}
      </header>

      <main className="flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-10">{children}</main>

      <footer className="border-t border-rule px-4 py-5 sm:px-6">
        <p className="mx-auto max-w-6xl text-[0.8125rem] text-muted">
          Janapada Loka Library. Books are lent for 14 days.
        </p>
      </footer>

      <ConnectionModal
        isOpen={dbModalOpen}
        status={catalogue}
        onClose={() => {
          setDbModalOpen(false);
          recheck();
        }}
      />
    </div>
  );
}
