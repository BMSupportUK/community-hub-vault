import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { FixturePicture } from "@/lib/premier-league-fixture-cards";

export function PostponeFixtureDialog({
  fixture,
  open,
  pending,
  onOpenChange,
  onConfirm,
}: {
  fixture: FixturePicture | null;
  open: boolean;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!pending) onOpenChange(next); }}>
      <AlertDialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Postpone this fixture?</AlertDialogTitle>
          <AlertDialogDescription>
            {fixture ? (
              <>
                Mark <span className="font-semibold text-foreground">{fixture.title}</span> as postponed?
                Everyone viewing this guide will see a red POSTPONED banner and the fixture card will be dimmed.
              </>
            ) : "Choose a fixture first."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {fixture ? (
          <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
            {fixture.date} · {fixture.time}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending || !fixture}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={(event) => { event.preventDefault(); onConfirm(); }}
          >
            {pending ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" /> : null}
            {pending ? "Saving…" : "Yes, postpone fixture"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
