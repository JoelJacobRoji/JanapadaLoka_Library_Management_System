import React, { useCallback, useEffect, useState } from 'react';
import { Plus, X, RefreshCw } from 'lucide-react';
import { librarianService, generatePassword } from '../services/librarianService';
import { Notice, PrimaryButton, formatDate } from '../components/desk';

const ROLES = ['Librarian', 'Head Librarian'];

const inputCls =
  'h-11 w-full rounded-lg border border-rule bg-surface px-3.5 text-[0.9375rem] text-ink placeholder:text-faint transition-colors hover:border-faint focus:border-indigo focus:outline-none focus:ring-2 focus:ring-indigo/15 disabled:bg-paper disabled:text-muted';

function Field({ id, label, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[0.8125rem] text-muted">{hint}</p>}
    </div>
  );
}

function PasswordField({ id, label, value, onChange }) {
  return (
    <Field id={id} label={label} hint="At least 8 characters. Share it with the librarian in person.">
      <div className="flex gap-2">
        <input
          id={id}
          className={`${inputCls} font-mono`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="new-password"
          spellCheck={false}
        />
        <button
          type="button"
          onClick={() => onChange(generatePassword())}
          className="h-11 shrink-0 rounded-lg border border-rule bg-surface px-3.5 text-sm font-medium text-ink hover:border-faint"
        >
          Generate
        </button>
      </div>
    </Field>
  );
}

function Dialog({ title, description, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center animate-reveal" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-lg border border-rule bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-rule-soft px-6 pt-5 pb-4">
          <div>
            <h2 id="dialog-title" className="font-serif text-2xl font-medium text-ink">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 rounded-md p-2 text-muted hover:bg-paper hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* Add or edit a librarian */
function LibrarianForm({ librarian, onClose, onSaved }) {
  const editing = Boolean(librarian);
  const [form, setForm] = useState({
    full_name: librarian?.full_name || '',
    username: librarian?.username || '',
    email: librarian?.email || '',
    role: librarian?.role || 'Librarian',
    password: editing ? '' : generatePassword()
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await librarianService.update({ admin_id: librarian.admin_id, full_name: form.full_name, username: form.username, role: form.role });
        onSaved(`Saved changes to ${form.full_name}.`);
      } else {
        await librarianService.create(form);
        onSaved(`Added ${form.full_name}. They can sign in as “${form.username.trim().toLowerCase()}” with the password you set.`);
      }
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Dialog
      title={editing ? 'Edit librarian' : 'Add a librarian'}
      description={editing ? librarian.email : 'They’ll sign in to the desk with this username and password.'}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4 px-6 py-5" noValidate>
        <Field id="lib-name" label="Full name">
          <input id="lib-name" className={inputCls} value={form.full_name} onChange={(e) => set('full_name')(e.target.value)} autoFocus />
        </Field>
        <Field id="lib-username" label="Username" hint="Letters, numbers, dots, dashes or underscores.">
          <input
            id="lib-username"
            className={inputCls}
            value={form.username}
            onChange={(e) => set('username')(e.target.value)}
            autoCapitalize="none"
            spellCheck={false}
          />
        </Field>
        <Field id="lib-email" label="Email" hint={editing ? 'The email can’t be changed here.' : undefined}>
          <input
            id="lib-email"
            type="email"
            className={inputCls}
            value={form.email}
            onChange={(e) => set('email')(e.target.value)}
            disabled={editing}
            autoCapitalize="none"
            spellCheck={false}
          />
        </Field>
        <Field id="lib-role" label="Role" hint="Head librarians can manage accounts.">
          <select id="lib-role" className={inputCls} value={form.role} onChange={(e) => set('role')(e.target.value)}>
            {ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        {!editing && <PasswordField id="lib-password" label="Temporary password" value={form.password} onChange={set('password')} />}

        {error && <Notice title={editing ? 'Couldn’t save changes' : 'Couldn’t add the librarian'}>{error}</Notice>}

        <div className="pt-1">
          <PrimaryButton type="submit" loading={saving}>
            {editing ? 'Save changes' : 'Add librarian'}
          </PrimaryButton>
        </div>
      </form>
    </Dialog>
  );
}

function ResetPasswordForm({ librarian, onClose, onSaved }) {
  const [password, setPassword] = useState(generatePassword());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await librarianService.resetPassword(librarian.admin_id, password);
      onSaved(`Reset the password for ${librarian.full_name}.`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Dialog title="Reset password" description={`${librarian.full_name} (${librarian.username || librarian.email})`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4 px-6 py-5" noValidate>
        <PasswordField id="reset-password" label="New password" value={password} onChange={setPassword} />
        {error && <Notice title="Couldn’t reset the password">{error}</Notice>}
        <PrimaryButton type="submit" loading={saving}>
          Reset password
        </PrimaryButton>
      </form>
    </Dialog>
  );
}

function ConfirmActive({ librarian, onClose, onSaved }) {
  const deactivating = librarian.is_active;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    setSaving(true);
    setError('');
    try {
      await librarianService.setActive(librarian.admin_id, !deactivating);
      onSaved(deactivating ? `Deactivated ${librarian.full_name}.` : `Reactivated ${librarian.full_name}.`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Dialog title={deactivating ? 'Deactivate account' : 'Reactivate account'} onClose={onClose}>
      <div className="space-y-4 px-6 py-5">
        <p className="text-[0.9375rem] leading-relaxed text-body">
          {deactivating
            ? `${librarian.full_name} won’t be able to sign in to the desk. Loans they issued stay in the records. You can reactivate the account later.`
            : `${librarian.full_name} will be able to sign in again with their existing password.`}
        </p>
        {error && <Notice title="Couldn’t update the account">{error}</Notice>}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 flex-1 rounded-lg border border-rule bg-surface text-sm font-semibold text-ink hover:border-faint"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={saving}
            className={`h-11 flex-1 rounded-lg text-sm font-semibold text-white disabled:opacity-50 ${
              deactivating ? 'bg-kumkum hover:bg-kumkum/90' : 'bg-leaf hover:bg-leaf-deep'
            }`}
          >
            {saving ? 'Saving…' : deactivating ? 'Deactivate' : 'Reactivate'}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

function RoleTag({ role }) {
  const head = role === 'Head Librarian';
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[0.8125rem] font-medium ${head ? 'bg-indigo-wash text-indigo' : 'bg-paper text-muted'}`}>
      {role}
    </span>
  );
}

function RowActions({ librarian, onAction }) {
  const link = 'text-sm font-medium underline-offset-4 hover:underline';
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      <button type="button" className={`${link} text-indigo`} onClick={() => onAction('edit', librarian)}>
        Edit
      </button>
      <button type="button" className={`${link} text-indigo`} onClick={() => onAction('reset', librarian)}>
        {librarian.has_login ? 'Reset password' : 'Set password'}
      </button>
      {!librarian.is_you && (
        <button
          type="button"
          className={`${link} ${librarian.is_active ? 'text-kumkum' : 'text-leaf'}`}
          onClick={() => onAction('active', librarian)}
        >
          {librarian.is_active ? 'Deactivate' : 'Reactivate'}
        </button>
      )}
    </div>
  );
}

function Status({ librarian }) {
  if (!librarian.is_active) return <span className="text-kumkum">Deactivated</span>;
  if (!librarian.has_login) return <span className="text-turmeric">No password set</span>;
  return librarian.last_sign_in_at ? (
    <span className="text-body">Signed in {formatDate(librarian.last_sign_in_at)}</span>
  ) : (
    <span className="text-muted">Never signed in</span>
  );
}

export default function Librarians({ staff, onSelfChanged }) {
  const isHead = staff?.role === 'Head Librarian';
  const [librarians, setLibrarians] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [dialog, setDialog] = useState(null); // { kind, librarian }

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLibrarians(await librarianService.list());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isHead) load();
  }, [isHead, load]);

  const closeDialog = () => setDialog(null);
  const saved = (text) => {
    if (dialog?.librarian?.is_you) onSelfChanged?.();
    setDialog(null);
    setMessage(text);
    load();
  };
  const onAction = (kind, librarian) => {
    setMessage('');
    setDialog({ kind, librarian });
  };

  if (!isHead) {
    return (
      <div className="mx-auto max-w-6xl">
        <h1 className="font-serif text-[2.25rem] leading-[1.1] font-medium text-ink sm:text-[2.75rem]">Librarian accounts</h1>
        <div className="mt-8 max-w-xl">
          <Notice kind="info" title="Head librarians only">
            Ask the head librarian to add a colleague, change a role or reset a password.
          </Notice>
        </div>
      </div>
    );
  }

  const active = librarians?.filter((l) => l.is_active).length ?? 0;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-5 border-b border-rule pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[2.25rem] leading-[1.1] font-medium tracking-[-0.01em] text-ink sm:text-[2.75rem]">
            Librarian accounts
          </h1>
          <p className="mt-2 text-[0.9375rem] text-muted">
            {librarians
              ? `${active} active ${active === 1 ? 'account' : 'accounts'} can sign in to the circulation desk.`
              : 'Who can sign in to the circulation desk.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAction('add')}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-indigo px-4 text-sm font-semibold text-white hover:bg-indigo-deep"
        >
          <Plus className="h-4 w-4" />
          Add librarian
        </button>
      </div>

      <div className="mt-6 space-y-4">
        {message && (
          <Notice kind="info" title="Done">
            {message}
          </Notice>
        )}
        {error && (
          <Notice title="Couldn’t load librarian accounts">
            {error}{' '}
            <button type="button" onClick={load} className="font-semibold underline underline-offset-4">
              Try again
            </button>
          </Notice>
        )}
      </div>

      {loading && !librarians && (
        <p className="mt-10 flex items-center gap-2 text-sm text-muted">
          <RefreshCw className="h-4 w-4 animate-spin" /> Loading accounts…
        </p>
      )}

      {librarians && (
        <>
          {/* Wide screens: a table */}
          <table className="mt-6 hidden w-full text-left md:table">
            <thead>
              <tr className="border-b border-rule text-[0.8125rem] text-muted">
                <th scope="col" className="py-3 pr-4 font-medium">Name</th>
                <th scope="col" className="py-3 pr-4 font-medium">Email</th>
                <th scope="col" className="py-3 pr-4 font-medium">Role</th>
                <th scope="col" className="py-3 pr-4 font-medium">Sign-in</th>
                <th scope="col" className="py-3 font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule-soft">
              {librarians.map((l) => (
                <tr key={l.admin_id} className={l.is_active ? '' : 'opacity-60'}>
                  <td className="py-4 pr-4 align-top">
                    <p className="font-serif text-lg leading-snug text-ink">
                      {l.full_name}
                      {l.is_you && <span className="ml-2 font-sans text-[0.8125rem] text-muted">(you)</span>}
                    </p>
                    <p className="font-mono text-[0.8125rem] text-muted">{l.username || 'no username'}</p>
                  </td>
                  <td className="py-4 pr-4 align-top text-sm text-body">{l.email}</td>
                  <td className="py-4 pr-4 align-top"><RoleTag role={l.role} /></td>
                  <td className="py-4 pr-4 align-top text-sm"><Status librarian={l} /></td>
                  <td className="py-4 align-top"><RowActions librarian={l} onAction={onAction} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Phones: one entry per librarian */}
          <ul className="mt-4 divide-y divide-rule-soft md:hidden">
            {librarians.map((l) => (
              <li key={l.admin_id} className={`space-y-2 py-4 ${l.is_active ? '' : 'opacity-60'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-serif text-lg leading-snug text-ink">
                      {l.full_name}
                      {l.is_you && <span className="ml-2 font-sans text-[0.8125rem] text-muted">(you)</span>}
                    </p>
                    <p className="truncate text-sm text-muted">
                      <span className="font-mono">{l.username || 'no username'}</span>, {l.email}
                    </p>
                  </div>
                  <RoleTag role={l.role} />
                </div>
                <p className="text-sm"><Status librarian={l} /></p>
                <RowActions librarian={l} onAction={onAction} />
              </li>
            ))}
          </ul>
        </>
      )}

      {dialog?.kind === 'add' && <LibrarianForm onClose={closeDialog} onSaved={saved} />}
      {dialog?.kind === 'edit' && <LibrarianForm librarian={dialog.librarian} onClose={closeDialog} onSaved={saved} />}
      {dialog?.kind === 'reset' && <ResetPasswordForm librarian={dialog.librarian} onClose={closeDialog} onSaved={saved} />}
      {dialog?.kind === 'active' && <ConfirmActive librarian={dialog.librarian} onClose={closeDialog} onSaved={saved} />}
    </div>
  );
}
