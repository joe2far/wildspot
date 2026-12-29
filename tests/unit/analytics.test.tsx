import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CF_BEACON_SRC, CloudflareWebAnalytics } from '@/components/analytics/CloudflareWebAnalytics';

describe('CloudflareWebAnalytics', () => {
  it.each([undefined, '', '   '])('renders nothing when the token is %j', (token) => {
    const { container } = render(<CloudflareWebAnalytics token={token} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders nothing for a token that is not a plain identifier', () => {
    const { container } = render(<CloudflareWebAnalytics token={'abc"}<script>'} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders the deferred beacon with the token as data-cf-beacon JSON', () => {
    const { container } = render(<CloudflareWebAnalytics token=" 0123abcdef " />);
    const script = container.querySelector('script');
    expect(script).not.toBeNull();
    expect(script!.getAttribute('src')).toBe(CF_BEACON_SRC);
    expect(script!.hasAttribute('defer')).toBe(true);
    expect(JSON.parse(script!.getAttribute('data-cf-beacon')!)).toEqual({ token: '0123abcdef' });
  });

  it('reads NEXT_PUBLIC_CF_BEACON_TOKEN by default (unset in tests)', () => {
    const { container } = render(<CloudflareWebAnalytics />);
    expect(container.querySelector('script')).toBeNull();
  });
});
