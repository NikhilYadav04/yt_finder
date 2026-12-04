"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** The site's host name, for the card footer. Empty during SSR. */
export function useHost(): string {
  return useSyncExternalStore(
    noop,
    () => window.location.host.replace(/^www\./, ""),
    () => "",
  );
}

export function useOrigin(): string {
  return useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => "",
  );
}
