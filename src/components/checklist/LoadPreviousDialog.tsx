import { PickRow } from "@/components/checklist/PickRow";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useChecklistHistory, type ChecklistItem, type ChecklistLoadSelection } from "@/hooks/useRecurringExpenseChecklist";
import { checklistMonthLabel, checklistTitleKey, sumChecklistAmounts, type ChecklistSeries } from "@/lib/recurringChecklist";
import { formatINR } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useState } from "react";

type Option = { id: string; title: string; amount: number | null; detail: string | null; suggested: boolean };

/**
 * Asks what to bring into a month. Repeats are ticked for the user; one-time
 * expenses are only ticked when they are all there is to start from.
 */
export function LoadPreviousDialog({ month, items, missingSeries, removedRepeats, onClose, onLoad }: {
  month: string;
  items: ChecklistItem[];
  missingSeries: ChecklistSeries[];
  removedRepeats: ChecklistItem[];
  onClose: () => void;
  onLoad: (selection: ChecklistLoadSelection, count: number) => Promise<unknown>;
}) {
  const history = useChecklistHistory(month, true);
  const [sourceMonth, setSourceMonth] = useState("");
  // Only what the user changed; everything else follows `suggested`.
  const [choices, setChoices] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);

  const groups = history.data ?? [];
  const source = groups.find((group) => group.month === sourceMonth) ?? groups[0];
  const existingTitles = new Set(items.map((item) => checklistTitleKey(item.title)));
  const isEmpty = items.length === 0;
  const hasRepeats = missingSeries.length + removedRepeats.length > 0;

  const repeats: Option[] = [
    ...missingSeries.map((item) => ({ ...item, detail: item.notes, suggested: true })),
    ...removedRepeats.map((item) => ({ ...item, detail: "Removed from this month earlier", suggested: isEmpty })),
  ];
  const oneTime: Option[] = (source?.items ?? []).map((item) => {
    const exists = existingTitles.has(checklistTitleKey(item.title));
    return { ...item, detail: exists ? "Already in this month's list" : item.notes, suggested: isEmpty && !hasRepeats };
  });

  const options = [...repeats, ...oneTime];
  const isPicked = (option: Option) => choices[option.id] ?? option.suggested;
  const picked = options.filter(isPicked);
  const pickedIds = new Set(picked.map((option) => option.id));
  const allPicked = options.length > 0 && picked.length === options.length;

  const load = async () => {
    setLoading(true);
    try {
      await onLoad(
        {
          series: missingSeries.filter((item) => pickedIds.has(item.id)),
          removedRepeats: removedRepeats.filter((item) => pickedIds.has(item.id)),
          copies: (source?.items ?? []).filter((item) => pickedIds.has(item.id)),
        },
        picked.length,
      );
      onClose();
    } catch {
      setLoading(false); // The mutation already reported the error.
    }
  };

  const renderOptions = (list: Option[]) => (
    <div className="divide-y rounded-lg border">
      {list.map((option) => (
        <PickRow
          key={option.id}
          title={option.title}
          detail={option.detail}
          amount={option.amount}
          checked={isPicked(option)}
          onCheckedChange={(checked) => setChoices((old) => ({ ...old, [option.id]: checked }))}
        />
      ))}
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <div className="space-y-5">
          <DialogHeader>
            <DialogTitle>Load into {checklistMonthLabel(month)}</DialogTitle>
            <DialogDescription>Choose what to add. Everything starts unpaid, and earlier months stay as they are.</DialogDescription>
          </DialogHeader>

          {options.length > 0 && (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">{picked.length} of {options.length} selected</span>
              <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setChoices((old) => ({ ...old, ...Object.fromEntries(options.map((option) => [option.id, !allPicked])) }))}>
                {allPicked ? "Clear selection" : "Select all"}
              </Button>
            </div>
          )}

          {repeats.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">Monthly repeats</h3>
              {renderOptions(repeats)}
            </section>
          )}

          {history.isLoading && <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin" aria-label="Loading previous months" /></div>}
          {history.isError && (
            <div className="space-y-2 text-center text-sm">
              <p className="text-destructive">Couldn't load previous months.</p>
              <Button variant="outline" size="sm" onClick={() => void history.refetch()}>Try again</Button>
            </div>
          )}

          {source && (
            <section className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">One-time expenses from</h3>
                <Select
                  value={source.month}
                  onValueChange={(value) => setSourceMonth(value)}
                >
                  <SelectTrigger className="h-9 w-44" aria-label="Previous month"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {groups.map((group) => <SelectItem key={group.month} value={group.month}>{checklistMonthLabel(group.month)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {renderOptions(oneTime)}
            </section>
          )}

          {history.isSuccess && options.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">There is nothing else to load from previous months.</p>
          )}

          <DialogFooter className="-mb-4 px-0 sm:-mb-6 sm:px-0">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button loading={loading} disabled={picked.length === 0} onClick={() => void load()}>
              {picked.length === 0 ? "Add" : `Add ${picked.length} · ₹${formatINR(sumChecklistAmounts(picked))}`}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
