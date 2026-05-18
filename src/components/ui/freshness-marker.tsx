'use client';

interface FreshnessMarkerProps {
  freshness: 'fresh' | 'stale' | 'unknown';
  observedAt: string | null;
  className?: string;
}

export function FreshnessMarker({ freshness, observedAt, className = '' }: FreshnessMarkerProps) {
  if (!observedAt) return null;

  const dotColor = freshness === 'fresh' ? 'bg-green-400'
    : freshness === 'stale' ? 'bg-orange-400'
    : 'bg-neutral-500';

  const label = freshness === 'fresh' ? 'Fresh'
    : freshness === 'stale' ? 'Stale'
    : 'Unknown';

  const timeAgo = formatTimeAgo(observedAt);

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs text-neutral-400 ${className}`}
      title={`Last observed: ${new Date(observedAt).toISOString()}`}
      aria-label={`Data freshness: ${label}. Last observed ${timeAgo}.`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
      {timeAgo}
    </span>
  );
}

function formatTimeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}
