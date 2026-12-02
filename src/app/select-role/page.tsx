import { redirect } from 'next/navigation';

/** Compatibility for old bookmarks: account type is now assigned automatically. */
export default function Page() {
  redirect('/influencer/dashboard');
}
