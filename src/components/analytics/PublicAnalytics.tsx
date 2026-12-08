'use client';

import { useEffect } from 'react';
import { CLARITY_PROJECT_ID } from '@/lib/env';
import { startPublicAnalytics } from '@/lib/public-analytics';

export default function PublicAnalytics() {
  useEffect(() => startPublicAnalytics(CLARITY_PROJECT_ID, process.env.NODE_ENV === 'production'), []);
  return null;
}
