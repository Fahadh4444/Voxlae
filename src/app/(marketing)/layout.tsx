import DocumentLayout from "@/components/layout/DocumentLayout";
import PublicAnalytics from "@/components/analytics/PublicAnalytics";
export { metadata, viewport } from "@/components/layout/DocumentLayout";

/** Separate roots force a full document load before any product/auth/Store page renders. */
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return <DocumentLayout analytics={<PublicAnalytics />}>{children}</DocumentLayout>;
}
