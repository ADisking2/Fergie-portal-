import { PageSkeleton } from "@/components/PageSkeleton";

// The filter chips, then rows with a date tile on phones.
export default function Loading() {
  return <PageSkeleton rows={5} tile />;
}
