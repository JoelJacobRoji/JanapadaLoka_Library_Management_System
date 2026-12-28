import React, { useState } from 'react';
import ConnectionModal from '../components/ConnectionModal';
import { getSupabaseConfig } from '../services/supabaseClient';

export function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9" aria-hidden="true">
      <rect width="32" height="32" rx="6" fill="#f2f3ee" />
      <path d="M9 8h3v16H9zM14 8h3v16h-3zM19.2 8.6l2.9-.8 4 15.4-2.9.8z" fill="#1b2340" />
    </svg>
  );
}

export default function CirculationLayout({ children, staff, onSignOut }) {
  const [dbModalOpen, setDbModalOpen] = useState(false);
  const { isConfigured } = getSupabaseConfig();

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
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <p className="hidden text-sm text-white/70 md:block">{today}</p>
            <button
              type="button"
              onClick={() => setDbModalOpen(true)}
              aria-label={isConfigured ? 'Catalogue connected' : 'Connect catalogue'}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1.5 text-[0.8125rem] font-medium text-white/90 transition-colors hover:border-white/40 hover:bg-white/5"
            >
              <span
                className={`h-2 w-2 rounded-full ${isConfigured ? 'bg-[#7fd3a8]' : 'bg-[#f0c75e]'}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{isConfigured ? 'Catalogue connected' : 'Connect catalogue'}</span>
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
      </header>

      <main className="flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-10">{children}</main>

      <footer className="border-t border-rule px-4 py-5 sm:px-6">
        <p className="mx-auto max-w-6xl text-[0.8125rem] text-muted">
          Janapada Loka Library. Books are lent for 14 days.
        </p>
      </footer>

      <ConnectionModal isOpen={dbModalOpen} onClose={() => setDbModalOpen(false)} />
    </div>
  );
}
