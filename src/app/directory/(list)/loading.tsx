import { PageSkeleton } from "@/components/PageSkeleton";

// The tabs and the category picker, then rows.
export default function Loading() {
  return <PageSkeleton controls={2} rows={5} />;
}
