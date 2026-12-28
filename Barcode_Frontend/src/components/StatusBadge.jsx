import React from 'react';

const STYLES = {
  available: 'bg-leaf-wash text-leaf',
  active: 'bg-leaf-wash text-leaf',
  returned: 'bg-leaf-wash text-leaf',
  issued: 'bg-indigo-wash text-indigo',
  overdue: 'bg-kumkum-wash text-kumkum',
  suspended: 'bg-kumkum-wash text-kumkum',
  lost: 'bg-kumkum-wash text-kumkum',
  maintenance: 'bg-turmeric-wash text-turmeric',
  reserved: 'bg-turmeric-wash text-turmeric'
};

export default function StatusBadge({ status }) {
  const norm = (status || '').toLowerCase();
  const cls = STYLES[norm] || 'bg-paper text-muted';

  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-medium ${cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status || 'Unknown'}
    </span>
  );
}
