// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ProvenanceBadge } from '@/components/ui/provenance-badge';

afterEach(cleanup);

describe('ProvenanceBadge', () => {
  it('renders LIVE badge with correct text', () => {
    render(<ProvenanceBadge label="LIVE" />);
    expect(screen.getByText('LIVE')).toBeTruthy();
  });

  it('renders MOCK badge with correct text', () => {
    render(<ProvenanceBadge label="MOCK" />);
    expect(screen.getByText('MOCK')).toBeTruthy();
  });

  it('renders PARTIAL badge when show=true', () => {
    render(<ProvenanceBadge label="PARTIAL" show={true} />);
    expect(screen.getByText('PARTIAL')).toBeTruthy();
  });

  it('hides badge when show=false', () => {
    render(<ProvenanceBadge label="MOCK" show={false} />);
    expect(screen.queryByText('MOCK')).toBeNull();
  });

  it('has accessible label', () => {
    render(<ProvenanceBadge label="LIVE" />);
    expect(screen.getByLabelText('Data provenance: LIVE')).toBeTruthy();
  });

  it('renders by default when show prop is not provided', () => {
    render(<ProvenanceBadge label="ERROR" />);
    expect(screen.getByText('ERROR')).toBeTruthy();
  });
});
