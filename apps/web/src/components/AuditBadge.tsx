import type { AuditMetadata, ClientPlatform } from '@farm/types';
import { Globe, Smartphone } from 'lucide-react';

function PlatformIcon({ platform }: { platform: ClientPlatform }) {
  if (platform === 'IOS') {
    return (
      <span
        title="iOS"
        className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700"
      >
        <Smartphone className="h-3 w-3 text-slate-800" />
        iOS
      </span>
    );
  }
  if (platform === 'ANDROID') {
    return (
      <span
        title="Android"
        className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700"
      >
        <Smartphone className="h-3 w-3 text-emerald-600" />
        Android
      </span>
    );
  }
  return (
    <span
      title="Web"
      className="inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700"
    >
      <Globe className="h-3 w-3 text-sky-600" />
      WEB
    </span>
  );
}

export function AuditBadge({ item }: { item: AuditMetadata }) {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleString('uk-UA', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
      <span className="inline-flex items-center gap-1">
        Створено: {fmt(item.createdAt)} •{' '}
        <strong>{item.createdByName || item.recordedById}</strong>{' '}
        <PlatformIcon platform={item.createdPlatform} />
      </span>
      <span className="inline-flex items-center gap-1">
        Оновлено: {fmt(item.updatedAt)} •{' '}
        <strong>{item.updatedByName || item.createdByName || '—'}</strong>{' '}
        <PlatformIcon platform={item.updatedPlatform} />
      </span>
    </div>
  );
}
