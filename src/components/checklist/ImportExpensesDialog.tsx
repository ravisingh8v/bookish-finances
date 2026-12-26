import { PickRow } from "@/components/checklist/PickRow";
import { RepeatSwitch } from "@/components/checklist/RepeatSwitch";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBooks } from "@/hooks/useBooks";
import { useBookPayments, type ChecklistDraft, type ChecklistItem, type ChecklistSourceExpense } from "@/hooks/useRecurringExpenseChecklist";
import { checklistTitleKey, sumChecklistAmounts } from "@/lib/recurringChecklist";
import { formatINR } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

export function ImportExpensesDialog({ monthLabel, items, onClose, onImport }: {
  monthLabel: string;
  items: ChecklistItem[];
  onClose: () => void;
  onImport: (drafts: ChecklistDraft[], repeat: boolean) => Promise<unknown>;
}) {
  const { allBooks } = useBooks();
  const [bookId, setBookId] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [repeat, setRepeat] = useState(false);
  const [importing, setImporting] = useState(false);
  // Keep whole expenses: searching or refreshing must not drop a selection.
  const [selected, setSelected] = useState<Map<string, ChecklistSourceExpense>>(new Map());

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchText.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  const payments = useBookPayments(bookId, search);
  const expenses = payments.data?.pages.flat() ?? [];
  const existingTitles = new Set(items.map((item) => checklistTitleKey(item.title)));
  const picked = [...selected.values()];

  const toggle = (expense: ChecklistSourceExpense, checked: boolean) =>
    setSelected((old) => {
      const next = new Map(old);
      if (checked) next.set(expense.id, expense);
      else next.delete(expense.id);
      return next;
    });

  const importSelected = async () => {
    setImporting(true);
    try {
      await onImport(
        picked.map(({ title, amount, notes }) => ({ title, amount: Number(amount) || null, notes })),
        repeat,
      );
      onClose();
    } catch {
      setImporting(false); // The mutation already reported the error.
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <div className="space-y-4">
          <DialogHeader>
            <DialogTitle>Copy from a Book</DialogTitle>
            <DialogDescription>Adds to {monthLabel}. The Book's own expenses are not changed.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="source-book">Book</Label>
            <Select value={bookId} onValueChange={(value) => { setBookId(value); setSelected(new Map()); setSearchText(""); setSearch(""); }}>
              <SelectTrigger id="source-book"><SelectValue placeholder="Select a Book" /></SelectTrigger>
              <SelectContent>
                {allBooks.map((book) => <SelectItem value={book.id} key={book.id}>{book.name}{book.archived ? " · Archived" : ""}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {bookId && <Input type="search" aria-label="Search expenses" placeholder="Search this Book" value={searchText} onChange={(event) => setSearchText(event.target.value)} />}
          {payments.isLoading && <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin" aria-label="Loading expenses" /></div>}
          {payments.isError && (
            <div className="space-y-2 text-center text-sm">
              <p className="text-destructive">Couldn't load this Book's expenses.</p>
              <Button variant="outline" size="sm" onClick={() => void payments.refetch()}>Try again</Button>
            </div>
          )}
          {payments.isSuccess && expenses.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">{search ? `No expenses match “${search}”.` : "No expenses in this Book yet."}</p>
          )}
          {expenses.length > 0 && (
            <div className="max-h-72 divide-y overflow-y-auto rounded-lg border">
              {expenses.map((expense) => (
                <PickRow
                  key={expense.id}
                  title={expense.title}
                  detail={`${new Date(expense.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}${existingTitles.has(checklistTitleKey(expense.title)) ? " · Already in this month's list" : ""}`}
                  amount={Number(expense.amount) || 0}
                  checked={selected.has(expense.id)}
                  onCheckedChange={(checked) => toggle(expense, checked)}
                />
              ))}
              {payments.hasNextPage && (
                <Button variant="ghost" className="w-full" loading={payments.isFetchingNextPage} onClick={() => void payments.fetchNextPage()}>Load more</Button>
              )}
            </div>
          )}
          {bookId && <RepeatSwitch checked={repeat} onCheckedChange={setRepeat} label="Repeat these every month" description="You'll be asked to add them when you set up later months." />}
          <DialogFooter className="-mb-4 px-0 sm:-mb-6 sm:px-0">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button loading={importing} disabled={picked.length === 0} onClick={() => void importSelected()}>
              {picked.length === 0 ? "Add" : `Add ${picked.length} · ₹${formatINR(sumChecklistAmounts(picked))}`}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
