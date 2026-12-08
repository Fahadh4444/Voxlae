"use client";

import EmailVerificationPage from "@/views/EmailVerificationPage";
import { Suspense } from 'react';
import VoxlaeLoader from '@/components/common/VoxlaeLoader';

export default function Page() {
  return (
    <Suspense fallback={<VoxlaeLoader variant="page" fullscreen label="Loading Voxlae" />}><EmailVerificationPage /></Suspense>
  );
}
