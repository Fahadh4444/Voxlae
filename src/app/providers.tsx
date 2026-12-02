"use client";

import React, { Suspense } from "react";
import { ThemeProvider } from "@/context/ThemeContext";
import { UserProvider } from "@/context/UserContext";
import { UIProvider } from "@/context/UIContext";
import Modal from "@/components/common/Modal";
import ToastContainer from "@/components/common/Toast";
import ScrollToTop from "@/components/common/ScrollToTop";
import AuthTransitionOverlay from "@/components/layout/AuthTransitionOverlay";

/**
 * Everything the old `App.tsx` wrapped around `<Router>`, minus the router itself.
 *
 * Provider nesting order is load-bearing and unchanged: Theme → User → UI.
 *
 * The Suspense boundaries are required, not decorative. Next refuses to prerender a component
 * that calls `useSearchParams` outside one, and the router shim's `useLocation` is built on it —
 * so ScrollToTop, AuthTransitionOverlay and any page reading the location all need covering.
 *
 * Query-reading pages own their boundaries. Wrapping the entire route tree would stream a
 * 200 loading shell before a public Store could return a 404 or permanent redirect.
 */
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <UserProvider>
        <UIProvider>
          <Suspense fallback={null}>
            <ScrollToTop />
          </Suspense>
          {children}
          <Modal />
          <ToastContainer />
          <Suspense fallback={null}>
            <AuthTransitionOverlay />
          </Suspense>
        </UIProvider>
      </UserProvider>
    </ThemeProvider>
  );
}
