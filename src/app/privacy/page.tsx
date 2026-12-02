import type { Metadata } from "next";
import PrivacyPolicyPage from "@/views/PrivacyPolicyPage";
import MainLayout from "@/components/layout/MainLayout";

export const metadata: Metadata = {
  title: { absolute: "Privacy Policy — Voxlae" },
  description: "How Voxlae collects, uses, shares, retains and protects your data, including data obtained through Instagram, YouTube and Google.",
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return (
    <MainLayout><PrivacyPolicyPage /></MainLayout>
  );
}
