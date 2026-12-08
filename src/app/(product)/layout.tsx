import DocumentLayout from "@/components/layout/DocumentLayout";
export { metadata, viewport } from "@/components/layout/DocumentLayout";

export default function ProductLayout({ children }: LayoutProps<"/">) {
  return <DocumentLayout>{children}</DocumentLayout>;
}
