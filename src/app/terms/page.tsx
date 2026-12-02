import type { Metadata } from "next";
import TermsOfServicePage from "@/views/TermsOfServicePage";
import MainLayout from "@/components/layout/MainLayout";

export const metadata: Metadata = {
  title: { absolute: "Terms of Service — Voxlae" },
  description: "The terms that govern your use of Voxlae, including connected social accounts, Instagram automations, acceptable use, and governing law.",
  alternates: { canonical: "/terms" },
};

export default function Page() {
  return (
    <MainLayout><TermsOfServicePage /></MainLayout>
  );
}
