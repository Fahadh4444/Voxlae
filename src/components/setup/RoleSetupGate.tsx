"use client";

import { useUser } from '@/context/UserContext';
import { RoleStatus } from '@/api/types';
import InfluencerSetupDialog from './InfluencerSetupDialog';

/** Everyone enters the same setup; completed profiles retain access. */
export default function RoleSetupGate() {
  const { isAuthenticated, activeRoleStatus } = useUser();
  if (!isAuthenticated || activeRoleStatus !== RoleStatus.INCOMPLETE) return null;
  return <InfluencerSetupDialog onDone={() => {}} />;
}
