'use client';

import Script from 'next/script';
import {useEffect, useRef, useState} from 'react';

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {sitekey: string; action?: string; theme?: 'light' | 'dark' | 'auto'}
  ) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/**
 * Cloudflare Turnstile bot check.
 *
 * Loads Cloudflare's script and draws the widget inside the surrounding
 * `<form>`; the widget adds a hidden `cf-turnstile-response` field there,
 * which the form sends to the server for verification.
 *
 * Rendered explicitly rather than by Cloudflare's page scan, so it also
 * appears after an in-app navigation, when the script is already loaded.
 * A token works once: change `resetKey` after a failed submit to get a
 * fresh one.
 */
export function Turnstile({
  siteKey,
  action,
  theme = 'auto',
  resetKey = 0
}: {
  siteKey: string;
  action: string;
  theme?: 'light' | 'dark' | 'auto';
  resetKey?: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const api = window.turnstile;
    if (!ready || !api || !container.current) return;
    const widgetId = api.render(container.current, {sitekey: siteKey, action, theme});
    return () => {
      try {
        api.remove(widgetId);
      } catch {
        // Already gone with the page.
      }
    };
  }, [ready, siteKey, action, theme, resetKey]);

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        // Runs once the script has loaded, and again on every later mount.
        onReady={() => setReady(true)}
      />
      <div ref={container} />
    </>
  );
}
