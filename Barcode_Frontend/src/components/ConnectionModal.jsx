import React, { useEffect, useState } from 'react';
import { X, RefreshCw } from 'lucide-react';
import { getSupabaseConfig, getSupabaseClient, clearSupabaseCredentials } from '../services/supabaseClient';
import { Notice } from './desk';

const TABLES = [
  ['books', 'Catalogue titles'],
  ['book_copies', 'Physical copies'],
  ['members', 'Members'],
  ['admins', 'Librarians'],
  ['borrowing_records', 'Loan records']
];

export default function ConnectionModal({ isOpen, onClose, status }) {
  const config = getSupabaseConfig();
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState('');
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setTesting(true);
    setError('');
    setCounts(null);
    try {
      const client = getSupabaseClient();
      if (!client) throw new Error('The database client could not start with the current credentials.');

      const results = await Promise.all(
        TABLES.map(([table]) => client.from(table).select('*', { count: 'exact', head: true }))
      );
      const errors = results
        .map((r, i) => (r.error ? `${TABLES[i][0]}: ${r.error.message}` : null))
        .filter(Boolean);
      if (errors.length) throw new Error(errors.join('. '));

      setCounts(results.map((r, i) => [TABLES[i][1], TABLES[i][0], r.count ?? 0]));
    } catch (err) {
      setError(err.message || 'The database could not be queried.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center animate-reveal"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="db-title"
        className="w-full max-w-md overflow-hidden rounded-lg border border-rule bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-rule-soft px-6 pt-5 pb-4">
          <div>
            <h2 id="db-title" className="font-serif text-2xl font-medium text-ink">
              Catalogue database
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              {!config.isConfigured
                ? 'No Supabase credentials found.'
                : status?.status === 'connected'
                  ? 'Supabase is answering.'
                  : status?.status === 'checking'
                    ? 'Checking the connection…'
                    : 'Supabase isn’t answering right now.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 rounded-md p-2 text-muted hover:bg-paper hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          {config.isConfigured ? (
            <div>
              <p className="text-[0.8125rem] text-muted">Project URL</p>
              <p className="truncate font-mono text-sm text-ink" title={config.url}>
                {config.url}
              </p>
            </div>
          ) : (
            <Notice kind="warn" title="Add your credentials">
              Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in <code className="font-mono">.env</code>, then
              restart the dev server.
            </Notice>
          )}

          {config.isConfigured && !error && !counts && (status?.status === 'unreachable' || status?.status === 'error') && (
            <Notice title={status.status === 'unreachable' ? 'Can’t reach the database' : 'The database returned an error'}>
              {status.detail} If the project was paused, restore it in the Supabase dashboard.
            </Notice>
          )}

          {error && <Notice title="The check failed">{error}</Notice>}

          {counts && (
            <table className="w-full text-sm">
              <caption className="pb-2 text-left text-[0.8125rem] text-leaf">All tables answered.</caption>
              <tbody className="divide-y divide-rule-soft border-y border-rule-soft">
                {counts.map(([label, table, n]) => (
                  <tr key={table}>
                    <th scope="row" className="py-2 text-left font-normal text-body">
                      {label} <span className="font-mono text-[0.75rem] text-faint">{table}</span>
                    </th>
                    <td className="py-2 text-right font-mono text-ink tabular-nums">{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule-soft bg-paper/60 px-6 py-4">
          <button
            type="button"
            onClick={clearSupabaseCredentials}
            className="text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            Reload from .env
          </button>
          <button
            type="button"
            onClick={handleTest}
            disabled={testing || !config.isConfigured}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-white hover:bg-indigo-deep disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
            {testing ? 'Checking tables…' : 'Check tables'}
          </button>
        </div>
      </div>
    </div>
  );
}
