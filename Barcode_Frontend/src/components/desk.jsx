import React from 'react';
import { Check, AlertCircle, AlertTriangle, Info, GraduationCap, Users, Loader2 } from 'lucide-react';

/* Tone maps keep borrow (indigo) and return (leaf) visually distinct. */
const TONES = {
  indigo: {
    node: 'bg-indigo text-white',
    ring: 'focus-within:border-indigo focus-within:ring-indigo/15',
    button: 'bg-indigo hover:bg-indigo-deep',
    text: 'text-indigo',
    wash: 'bg-indigo-wash',
    border: 'border-indigo'
  },
  leaf: {
    node: 'bg-leaf text-white',
    ring: 'focus-within:border-leaf focus-within:ring-leaf/15',
    button: 'bg-leaf hover:bg-leaf-deep',
    text: 'text-leaf',
    wash: 'bg-leaf-wash',
    border: 'border-leaf'
  }
};

export const tone = (t) => TONES[t] || TONES.indigo;

export const formatDate = (value, withTime = false) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  if (!withTime) return date;
  return `${date}, ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
};

/* A row in the vertical workflow timeline. */
export function Step({ n, title, description, done, accent = 'indigo', aside, last, children }) {
  const t = tone(accent);
  return (
    <section className="relative grid grid-cols-[2rem_1fr] gap-x-4 sm:gap-x-5 animate-reveal">
      <div className="flex flex-col items-center">
        <span
          className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
            done ? t.node : 'bg-surface text-ink border border-rule'
          }`}
          aria-hidden="true"
        >
          {done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : n}
        </span>
        {!last && <span className="mt-1 w-px flex-1 bg-rule" />}
      </div>

      <div className={last ? 'pb-2' : 'pb-9'}>
        <header className="flex min-h-8 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="font-serif text-[1.375rem] leading-8 font-medium text-ink">
            <span className="sr-only">Step {n}: </span>
            {title}
          </h2>
          {aside}
        </header>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        <div className="mt-4 space-y-4">{children}</div>
      </div>
    </section>
  );
}

export function Done({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-leaf">
      <Check className="h-4 w-4" strokeWidth={2.5} />
      {children}
    </span>
  );
}

/* Input built for barcode / RFID scanners: large, monospaced, submits on Enter. */
export function ScanField({
  id,
  label,
  icon: Icon,
  inputRef,
  value,
  onChange,
  onSubmit,
  placeholder,
  loading,
  loadingLabel = 'Looking up…',
  submitLabel = 'Look up',
  accent = 'indigo',
  hint
}) {
  const t = tone(accent);
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-body">
        {label}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div
          className={`flex flex-1 items-center gap-3 rounded-lg border border-rule bg-surface px-3.5 ring-4 ring-transparent transition-shadow ${t.ring}`}
        >
          {Icon && <Icon className="h-5 w-5 shrink-0 text-faint" aria-hidden="true" />}
          <input
            id={id}
            ref={inputRef}
            type="text"
            autoComplete="off"
            spellCheck="false"
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="h-12 w-full min-w-0 bg-transparent font-mono text-base tracking-wide text-ink placeholder:text-faint placeholder:font-sans placeholder:tracking-normal focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !value.trim()}
          className={`inline-flex h-12 items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${t.button}`}
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? loadingLabel : submitLabel}
        </button>
      </div>
      {hint && <div className="text-[0.8125rem] leading-relaxed text-muted">{hint}</div>}
    </form>
  );
}

/* Inline chip that fills a field with a sample ID (demo data). */
export function Sample({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded border border-rule bg-surface px-1.5 py-px font-mono text-[0.75rem] text-ink hover:border-faint"
    >
      {children}
    </button>
  );
}

export function Notice({ kind = 'error', title, children }) {
  const styles = {
    error: ['border-kumkum/30 bg-kumkum-wash text-kumkum', AlertCircle],
    warn: ['border-turmeric/30 bg-turmeric-wash text-turmeric', AlertTriangle],
    info: ['border-rule bg-surface text-muted', Info]
  };
  const [cls, Icon] = styles[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-lg border px-4 py-3 text-sm animate-reveal ${cls}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
    </div>
  );
}

/* A record (book or member) shown after a successful lookup. */
export function Record({ kicker, title, subtitle, badge, facts, serifTitle = false }) {
  return (
    <article className="rounded-lg border border-rule bg-surface animate-reveal">
      <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
        <div className="min-w-0">
          {kicker && <p className="text-[0.8125rem] text-muted">{kicker}</p>}
          <h3
            className={
              serifTitle
                ? 'font-serif text-xl leading-snug font-medium italic text-ink'
                : 'text-base font-semibold text-ink'
            }
          >
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {badge}
      </div>
      {facts && (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-rule-soft px-5 py-3.5 sm:grid-cols-4">
          {facts.map(([label, value, mono]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[0.75rem] text-muted">{label}</dt>
              <dd className={`truncate text-sm text-ink ${mono ? 'font-mono' : ''}`} title={String(value ?? '')}>
                {value || '—'}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

export function BorrowerPicker({ value, onChange, legend = 'Borrower type' }) {
  const options = [
    { id: 'student', label: 'Student', help: 'Scan the college RFID card', icon: GraduationCap },
    { id: 'external', label: 'External member', help: 'Enter the member ID, like USR001', icon: Users }
  ];
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map(({ id, label, help, icon: Icon }) => {
          const selected = value === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(id)}
              className={`flex items-center gap-3.5 rounded-lg border px-4 py-3.5 text-left transition-colors ${
                selected
                  ? 'border-ink bg-surface shadow-[inset_0_0_0_1px_var(--color-ink)]'
                  : 'border-rule bg-surface/60 hover:border-faint hover:bg-surface'
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  selected ? 'bg-ink text-white' : 'bg-paper text-ink'
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-[0.9375rem] font-semibold text-ink">{label}</span>
                <span className="block text-[0.8125rem] text-muted">{help}</span>
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* The issue / return slip: fills in as the librarian scans.           */
/* ------------------------------------------------------------------ */

function SlipLine({ label, children, empty = 'Not scanned yet' }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] items-baseline gap-3 py-2">
      <dt className="text-[0.8125rem] text-muted">{label}</dt>
      <dd className="min-w-0 text-sm text-ink">{children || <span className="italic text-faint">{empty}</span>}</dd>
    </div>
  );
}

export function Slip({ kind, book, borrower, dates, number, stamp, action, footnote }) {
  return (
    <aside aria-label={kind === 'return' ? 'Return slip' : 'Issue slip'} className="relative">
      <div className="relative overflow-hidden rounded-md border border-rule bg-surface shadow-[0_1px_0_var(--color-rule),0_12px_32px_-18px_rgba(27,35,64,0.35)]">
        <div className={`h-1.5 ${kind === 'return' ? 'bg-leaf' : 'bg-indigo'}`} />
        <div className="px-5 pt-4 pb-5">
          <div className="flex items-baseline justify-between gap-3 border-b border-ink/80 pb-3">
            <div>
              <p className="font-serif text-[0.9375rem] text-muted">Janapada Loka Library</p>
              <h2 className="font-serif text-2xl leading-tight font-medium text-ink">
                {kind === 'return' ? 'Return slip' : 'Issue slip'}
              </h2>
            </div>
            {number && <span className="font-mono text-sm text-muted">No. {number}</span>}
          </div>

          <div className="relative">
          <dl className="mt-1 divide-y divide-rule-soft">
            <SlipLine label="Book">
              {book && (
                <>
                  <span className="block font-serif text-[1.0625rem] leading-snug italic">{book.title}</span>
                  <span className="block text-[0.8125rem] text-muted">{book.author}</span>
                  <span className="block font-mono text-[0.8125rem] text-muted">{book.id}</span>
                </>
              )}
            </SlipLine>
            <SlipLine label="Borrower" empty={kind === 'return' ? 'Awaiting book scan' : 'Not identified yet'}>
              {borrower && (
                <>
                  <span className="block font-medium">{borrower.name}</span>
                  <span className="block text-[0.8125rem] text-muted">
                    {borrower.type}, <span className="font-mono">{borrower.id}</span>
                  </span>
                  {borrower.note && <span className="mt-0.5 block text-[0.8125rem] text-leaf">{borrower.note}</span>}
                </>
              )}
            </SlipLine>
            {dates.map(([label, value, strong]) => (
              <SlipLine key={label} label={label} empty="—">
                {value && <span className={strong ? 'font-semibold' : ''}>{value}</span>}
              </SlipLine>
            ))}
          </dl>
            {stamp && (
              <div className="pointer-events-none mt-4 mb-1 flex justify-end pr-3 animate-stamp" aria-hidden="true">
                <div
                  className={`rounded-md border-[3px] px-3 py-1.5 text-center font-serif leading-tight opacity-85 mix-blend-multiply ${
                    kind === 'return' ? 'border-leaf text-leaf' : 'border-kumkum text-kumkum'
                  }`}
                >
                  <span className="block text-lg font-semibold tracking-[0.12em] uppercase">{stamp.label}</span>
                  <span className="block text-[0.8125rem]">{stamp.detail}</span>
                </div>
              </div>
            )}
          </div>

          {action && <div className="mt-5">{action}</div>}
          {footnote && <p className="mt-3 text-[0.75rem] leading-relaxed text-muted">{footnote}</p>}
        </div>

      </div>
    </aside>
  );
}

export function PrimaryButton({ accent = 'indigo', loading, children, className = '', ...props }) {
  const t = tone(accent);
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg px-5 text-[0.9375rem] font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${t.button} ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function SecondaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-rule bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:border-faint ${className}`}
    >
      {children}
    </button>
  );
}
