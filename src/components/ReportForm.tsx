import { reportAction } from "@/app/actions/board";
import { REPORT_REASONS } from "@/lib/boardRules";
import { ActionForm } from "./ActionForm";

export function ReportForm({ postId, targetKind, targetId }: { postId: string; targetKind: "post" | "reply"; targetId: string }) {
  return (
    <details className="group">
      <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-button px-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        Report
      </summary>
      <div className="mt-2 rounded-card border border-border bg-muted p-4">
        <ActionForm action={reportAction} submitLabel="Send report" tone="quiet">
          <input type="hidden" name="postId" value={postId} />
          <input type="hidden" name="targetKind" value={targetKind} />
          <input type="hidden" name="targetId" value={targetId} />
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-sm font-medium">What&apos;s the problem?</legend>
            {Object.entries(REPORT_REASONS).map(([k, label]) => (
              <label key={k} className="flex min-h-11 items-center gap-3 text-sm">
                <input type="radio" name="reason" value={k} required className="size-5 accent-plum" />
                {label}
              </label>
            ))}
          </fieldset>
        </ActionForm>
      </div>
    </details>
  );
}
