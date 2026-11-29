import { PageSkeleton } from "@/components/PageSkeleton";

// Shown the moment Home is tapped, while the server builds it. Only the list pages
// have one: a page that can say "not found" must not stream, or it answers 200.
export default function Loading() {
  return <PageSkeleton rows={3} />;
}
