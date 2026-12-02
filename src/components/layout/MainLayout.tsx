"use client";

import React from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";

/** Navbar + Footer chrome for the public pages. Lifted from the old `App.tsx`. */
const MainLayout: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`vx-app-layout ${className}`}>
    <Navbar />
    <main className="vx-main">{children}</main>
    <Footer />
  </div>
);

export default MainLayout;
