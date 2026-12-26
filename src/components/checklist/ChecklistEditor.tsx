import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RepeatSwitch } from "@/components/checklist/RepeatSwitch";
import type { ChecklistDraft, ChecklistItem } from "@/hooks/useRecurringExpenseChecklist";
import { FormEvent, useState } from "react";

/** Mount only while open, so each opening starts from the item's saved values. */
export function ChecklistEditor({ item, monthLabel, onClose, onSave }: {
  item: ChecklistItem | null;
  monthLabel: string;
  onClose: () => void;
  onSave: (draft: ChecklistDraft, forward: boolean) => Promise<unknown>;
}) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [amount, setAmount] = useState(item?.amount == null ? "" : String(item.amount));
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [forward, setForward] = useState(false);
  const [saving, setSaving] = useState(false);
  const isRepeating = !!item?.series_id;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          amount: amount.trim() ? Number(amount) : null,
          notes: notes.trim() || null,
        },
        forward,
      );
      onClose();
    } catch {
      setSaving(false); // The mutation already reported the error.
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={save} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{item ? "Edit expense" : "Add expense"}</DialogTitle>
            <DialogDescription>
              {item ? `Changes ${monthLabel} only, unless you choose otherwise below.` : `Adds to ${monthLabel}. Earlier months never change.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="checklist-title">Expense name</Label>
              <Input id="checklist-title" autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Rent" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="checklist-amount">Amount (optional)</Label>
              <Input id="checklist-amount" type="number" min="0" max="9999999999" step="0.01" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="checklist-notes">Notes (optional)</Label>
              <Textarea id="checklist-notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add a reminder or details" />
            </div>
            <RepeatSwitch
              checked={forward}
              onCheckedChange={setForward}
              label={isRepeating ? "Use for future months too" : undefined}
              description={isRepeating ? "Months you have already set up stay as they are." : undefined}
            />
          </div>
          <DialogFooter className="-mb-4 px-0 sm:-mb-6 sm:px-0">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving} disabled={!title.trim()}>{item ? "Save changes" : "Add expense"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
