import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthPage from "@/components/auth/AuthPage";
import { PublicOnlyRoute } from "@/components/guards";

/** /signup — the waitlist while Voxlae is invite-only, normal sign-up once it opens. */
export const metadata: Metadata = {
  title: "Join Voxlae",
  description: "Join Voxlae early access for influencers and content creators in India and worldwide.",
  robots: { index: false, follow: true },
};

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const params = await searchParams;
  // Clean up links saved before accounts shared one workspace.
  if (params.role !== undefined) {
    const invite = typeof params.invite === "string" ? params.invite : undefined;
    redirect(invite ? `/signup?${new URLSearchParams({ invite })}` : "/signup");
  }
  return (
    <PublicOnlyRoute>
      <Suspense>
        <AuthPage mode="signup" />
      </Suspense>
    </PublicOnlyRoute>
  );
}
