// Optional Google Analytics events. `window.gtag` only exists when a Google Analytics ID is set in
// data/site.ts (see components/ThirdPartyScripts.tsx), so with analytics off these calls do nothing.
// Never pass what the visitor typed: only slugs and fixed values.

declare global {
  interface Window {
    gtag?: (command: "event", name: string, params: Record<string, string>) => void;
  }
}

type AnalyticsEvent =
  | { name: "tool_finder_search"; params: { result: "task" | "tools" | "none"; task?: string } }
  | { name: "prompt_copied"; params: { template: string; language: string } };

export function trackEvent({ name, params }: AnalyticsEvent): void {
  try {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<string, string>;
    window.gtag?.("event", name, clean);
  } catch {
    // Analytics must never break the page.
  }
}
