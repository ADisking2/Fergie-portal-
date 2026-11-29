import { PageSkeleton } from "@/components/PageSkeleton";

// The filter chips, then posts.
export default function Loading() {
  return <PageSkeleton rows={5} />;
}
