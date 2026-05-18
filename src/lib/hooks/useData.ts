'use client';

import { useState, useEffect, useCallback } from 'react';
import type {
  StatusResponse,
  TimelineResponse,
  LanesResponse,
  MessagesResponse,
  ContinuityResponse,
  MatrixResponse,
} from '@/lib/contracts/types';

interface UseDataReturn {
  status: StatusResponse | null;
  timeline: TimelineResponse | null;
  lanes: LanesResponse | null;
  messages: MessagesResponse | null;
  continuity: ContinuityResponse | null;
  matrix: MatrixResponse | null;
  loading: boolean;
  refresh: () => void;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export function useData(
  opts?: {
    timelineHours?: number;
    timelineLane?: string;
    timelineType?: string;
  }
): UseDataReturn {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [lanes, setLanes] = useState<LanesResponse | null>(null);
  const [messages, setMessages] = useState<MessagesResponse | null>(null);
  const [continuity, setContinuity] = useState<ContinuityResponse | null>(null);
  const [matrix, setMatrix] = useState<MatrixResponse | null>(null);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;

    const hours = opts?.timelineHours ?? 48;
    const params = new URLSearchParams({ hours: String(hours) });
    if (opts?.timelineLane) params.set('lane', opts.timelineLane);
    if (opts?.timelineType) params.set('type', opts.timelineType);

    Promise.all([
      fetchJson<StatusResponse>('/api/status'),
      fetchJson<LanesResponse>('/api/lanes'),
      fetchJson<MessagesResponse>('/api/messages'),
      fetchJson<ContinuityResponse>('/api/continuity'),
      fetchJson<TimelineResponse>(`/api/timeline?${params.toString()}`),
      fetchJson<MatrixResponse>('/api/matrix'),
    ])
      .then(([s, l, m, c, t, mx]) => {
        if (cancelled) return;
        setStatus(s);
        setLanes(l);
        setMessages(m);
        setContinuity(c);
        setTimeline(t);
        setMatrix(mx);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('useData fetch error:', err);
      });

    return () => { cancelled = true; };
  }, [tick, opts?.timelineHours, opts?.timelineLane, opts?.timelineType]);

  const loading = !status || !timeline || !lanes || !messages || !continuity || !matrix;

  return { status, timeline, lanes, messages, continuity, matrix, loading, refresh };
}
