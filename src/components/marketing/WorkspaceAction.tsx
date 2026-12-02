'use client';

import Link from 'next/link';
import { useUser } from '@/context/UserContext';
import { FEATURES } from '@/config/features';
import CreatorIcon from './CreatorIcon';

/** Continue to the relevant tool for existing creators; newcomers enter the signup flow. */
export default function WorkspaceAction({ destination, signedInLabel, className = 'mk-button' }: { destination: string; signedInLabel: string; className?: string }) {
  const { isAuthenticated } = useUser();
  return <Link className={className} href={isAuthenticated ? destination : '/signup'}>{isAuthenticated ? signedInLabel : FEATURES.waitlist ? 'Join the creator waitlist' : 'Get started with Voxlae'}<CreatorIcon name="arrow" /></Link>;
}
