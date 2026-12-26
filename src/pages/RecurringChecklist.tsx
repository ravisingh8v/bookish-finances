import { ChecklistEditor } from "@/components/checklist/ChecklistEditor";
import { ImportExpensesDialog } from "@/components/checklist/ImportExpensesDialog";
import { LoadPreviousDialog } from "@/components/checklist/LoadPreviousDialog";
import { DashboardLayout } from "@/components/DashboardLayout";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useChecklistHistory, useRecurringExpenseChecklist, type ChecklistItem } from "@/hooks/useRecurringExpenseChecklist";
import { checklistMonthKey, checklistMonthLabel, shiftChecklistMonth, sumChecklistAmounts } from "@/lib/recurringChecklist";
import { formatINR } from "@/lib/utils";
import { BookOpen, ChevronLeft, ChevronRight, Download, History, MoreVertical, Pencil, Plus, Repeat, RotateCcw, Trash2, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type OpenDialog =
  | { type: "add" | "load" | "book" | "clear" | "reset" }
  | { type: "edit" | "remove"; item: ChecklistItem }
  | null;

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
// Mutations report their own errors; this keeps click handlers from rethrowing.
const ignoreReported = () => undefined;

function SetupOption({ Icon, title, detail, disabled, onClick }: {
  Icon: LucideIcon;
  title: string;
  detail: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-lg border bg-background p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 sm:enabled:hover:border-primary/50 sm:enabled:hover:bg-accent"
    >
      <Icon className="h-5 w-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{detail}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

function ChecklistRow({ item, disabled, onToggle, onEdit, onRemove }: {
  item: ChecklistItem;
  disabled: boolean;
  onToggle: (completed: boolean) => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const paid = item.completed_at !== null;
  return (
    <li className="flex items-center gap-1 pr-2">
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 pl-4">
        <Checkbox className="h-5 w-5" aria-label={`Mark ${item.title} ${paid ? "unpaid" : "paid"}`} checked={paid} disabled={disabled} onCheckedChange={(checked) => onToggle(checked === true)} />
        <span className={`min-w-0 flex-1 ${paid ? "text-muted-foreground" : ""}`}>
          <span className="flex items-center gap-1.5 text-sm font-medium">
            <span className={`[overflow-wrap:anywhere] ${paid ? "line-through" : ""}`}>{item.title}</span>
            {item.series_id && <Repeat className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-label="Repeats monthly" />}
          </span>
          {item.notes && <span className="mt-0.5 block text-xs text-muted-foreground [overflow-wrap:anywhere]">{item.notes}</span>}
        </span>
        {item.amount != null && <span className={`shrink-0 text-sm font-semibold tabular-nums ${paid ? "text-muted-foreground" : ""}`}>₹{formatINR(item.amount)}</span>}
      </label>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-muted-foreground" aria-label={`Options for ${item.title}`} disabled={disabled}><MoreVertical /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onEdit}><Pencil className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
          <DropdownMenuItem className="text-destructive" onSelect={onRemove}><Trash2 className="mr-2 h-4 w-4" />Remove</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

export default function RecurringChecklist() {
  const currentMonth = checklistMonthKey(new Date());
  const [month, setMonth] = useState(currentMonth);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const checklist = useRecurringExpenseChecklist(month);
  const { items, missingSeries, removedRepeats, isLoading, isError, isOnline } = checklist;

  const monthLabel = checklistMonthLabel(month);
  const isReady = !isLoading && !isError;
  const isEmpty = isReady && items.length === 0;
  const history = useChecklistHistory(month, isEmpty);
  const latest = history.data?.[0];
  const repeatCount = missingSeries.length + removedRepeats.length;

  const pending = items.filter((item) => item.completed_at === null);
  const paid = items.filter((item) => item.completed_at !== null);
  const total = sumChecklistAmounts(items);
  const paidTotal = sumChecklistAmounts(paid);
  const close = () => setDialog(null);

  const remove = (targets: ChecklistItem[], message: string) => {
    const ids = targets.map((item) => item.id);
    return checklist.removeItems(ids).then(() => {
      close();
      toast.success(message, { action: { label: "Undo", onClick: () => checklist.undoRemove(ids) } });
    }).catch(ignoreReported);
  };

  const loadDetail = [
    repeatCount > 0 && plural(repeatCount, "monthly repeat"),
    latest && `${plural(latest.items.length, "one-time expense")} from ${checklistMonthLabel(latest.month)}`,
  ].filter(Boolean).join(" · ");

  const renderSection = (title: string, list: ChecklistItem[]) => list.length > 0 && (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-muted-foreground">{title} ({list.length})</h2>
      <Card>
        <ul className="divide-y">
          {list.map((item) => (
            <ChecklistRow
              key={item.id}
              item={item}
              disabled={!isOnline}
              onToggle={(completed) => checklist.setCompleted({ item, completed })}
              onEdit={() => setDialog({ type: "edit", item })}
              onRemove={() => item.series_id ? setDialog({ type: "remove", item }) : void remove([item], `Removed “${item.title}”`)}
            />
          ))}
        </ul>
      </Card>
    </section>
  );

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold">Recurring Checklist</h1>
          <p className="mt-1 text-sm text-muted-foreground">Track regular payments month by month.</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setMonth(shiftChecklistMonth(month, -1))}><ChevronLeft /></Button>
            <p className="min-w-36 text-center font-display font-semibold" aria-live="polite">{monthLabel}</p>
            <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setMonth(shiftChecklistMonth(month, 1))}><ChevronRight /></Button>
            {month !== currentMonth && <Button variant="link" size="sm" onClick={() => setMonth(currentMonth)}>This month</Button>}
          </div>
          {isReady && !isEmpty && (
            <div className="flex items-center gap-2">
              <Button disabled={!isOnline} onClick={() => setDialog({ type: "add" })}><Plus />Add</Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="outline" disabled={!isOnline}><Download />Load</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setDialog({ type: "load" })}><History className="mr-2 h-4 w-4" />From previous months</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setDialog({ type: "book" })}><BookOpen className="mr-2 h-4 w-4" />From a Book</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Month options" disabled={!isOnline}><MoreVertical /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled={paid.length === 0} onSelect={() => setDialog({ type: "reset" })}><RotateCcw className="mr-2 h-4 w-4" />Mark all unpaid</DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive" onSelect={() => setDialog({ type: "clear" })}><Trash2 className="mr-2 h-4 w-4" />Clear month</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>

        {!isOnline && <p className="text-sm text-destructive">Connect to the internet to manage this checklist.</p>}

        {isLoading && <div className="space-y-3" aria-label="Loading checklist"><Skeleton className="h-28" /><Skeleton className="h-48" /></div>}

        {isError && (
          <Card><CardContent className="space-y-3 p-8 text-center">
            <p className="text-sm">Couldn't load {monthLabel}.</p>
            <Button variant="outline" onClick={() => void checklist.refetch()}>Try again</Button>
          </CardContent></Card>
        )}

        {isEmpty && isOnline && (
          <Card><CardContent className="space-y-4 p-4 sm:p-6">
            <div>
              <h2 className="text-lg font-semibold">Set up {monthLabel}</h2>
              <p className="mt-1 text-sm text-muted-foreground">Nothing is added until you choose it. Where do you want to start?</p>
            </div>
            <div className="space-y-2">
              <SetupOption
                Icon={History}
                title="Load from previous months"
                detail={loadDetail || (history.isLoading ? "Checking previous months…" : history.isError ? "Couldn't check previous months" : "No earlier expenses to load")}
                disabled={!loadDetail && !history.isError}
                onClick={() => setDialog({ type: "load" })}
              />
              <SetupOption Icon={BookOpen} title="Copy from a Book" detail="Pick expenses you have already recorded" onClick={() => setDialog({ type: "book" })} />
              <SetupOption Icon={Plus} title="Add an expense" detail="Enter it yourself" onClick={() => setDialog({ type: "add" })} />
            </div>
          </CardContent></Card>
        )}

        {isReady && !isEmpty && (
          <>
            <Card><CardContent className="space-y-4 p-4 sm:p-5">
              <dl className="grid grid-cols-3 gap-3">
                {[["Left to pay", total - paidTotal], ["Paid", paidTotal], ["Total", total]].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-display text-[clamp(0.875rem,4vw,1.25rem)] font-bold tabular-nums [overflow-wrap:anywhere]">₹{formatINR(value)}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex items-center gap-3">
                <Progress value={(paid.length / items.length) * 100} className="h-2 flex-1" aria-label="Expenses paid" />
                <span className="text-xs text-muted-foreground">{pending.length === 0 ? "All paid" : `${paid.length} of ${items.length} paid`}</span>
              </div>
            </CardContent></Card>

            {missingSeries.length > 0 && month >= currentMonth && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
                <p className="text-sm">{plural(missingSeries.length, "monthly repeat")} not added to {monthLabel} yet.</p>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" disabled={!isOnline} onClick={() => checklist.skipRepeats(missingSeries).catch(ignoreReported)}>Skip</Button>
                  <Button size="sm" disabled={!isOnline} onClick={() => setDialog({ type: "load" })}>Review</Button>
                </div>
              </div>
            )}

            {renderSection("To pay", pending)}
            {renderSection("Paid", paid)}
          </>
        )}
      </div>

      {(dialog?.type === "add" || dialog?.type === "edit") && (
        <ChecklistEditor
          item={dialog.type === "edit" ? dialog.item : null}
          monthLabel={monthLabel}
          onClose={close}
          onSave={(draft, forward) => dialog.type === "edit"
            ? checklist.updateItem({ item: dialog.item, draft, forward })
            : checklist.addItems({ drafts: [draft], repeat: forward })}
        />
      )}
      {dialog?.type === "load" && (
        <LoadPreviousDialog
          month={month}
          items={items}
          missingSeries={missingSeries}
          removedRepeats={removedRepeats}
          onClose={close}
          onLoad={(selection, count) => checklist.loadItems(selection).then(() => toast.success(`${plural(count, "expense")} added to ${monthLabel}`))}
        />
      )}
      {dialog?.type === "book" && (
        <ImportExpensesDialog
          monthLabel={monthLabel}
          items={items}
          onClose={close}
          onImport={(drafts, repeat) => checklist.addItems({ drafts, repeat }).then(() => toast.success(`${plural(drafts.length, "expense")} added to ${monthLabel}`))}
        />
      )}

      <AlertDialog open={dialog?.type === "remove" || dialog?.type === "clear" || dialog?.type === "reset"} onOpenChange={(open) => !open && close()}>
        <AlertDialogContent className="w-[calc(100%-1rem)] rounded-lg">
          {dialog?.type === "remove" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove “{dialog.item.title}”?</AlertDialogTitle>
                <AlertDialogDescription>This expense repeats monthly. Remove it from {monthLabel} only, or stop repeating it. Other months you have already set up won't change.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="gap-2 sm:gap-0">
                <AlertDialogCancel className="mt-0">Cancel</AlertDialogCancel>
                <Button variant="outline" onClick={() => remove([dialog.item], `Removed “${dialog.item.title}” from ${monthLabel}`)}>This month only</Button>
                <Button variant="destructive" onClick={() => checklist.stopRepeating(dialog.item).then(() => { close(); toast.success(`“${dialog.item.title}” no longer repeats`); }).catch(ignoreReported)}>Stop repeating</Button>
              </AlertDialogFooter>
            </>
          )}
          {dialog?.type === "clear" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear {monthLabel}?</AlertDialogTitle>
                <AlertDialogDescription>Removes {plural(items.length, "expense")} from this month's checklist. Other months, monthly repeats and Book expenses stay unchanged.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <Button variant="destructive" onClick={() => remove(items, `${monthLabel} cleared`)}>Clear month</Button>
              </AlertDialogFooter>
            </>
          )}
          {dialog?.type === "reset" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Mark all unpaid?</AlertDialogTitle>
                <AlertDialogDescription>All {monthLabel} expenses go back to unpaid. Other months and Book expenses stay unchanged.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <Button onClick={() => checklist.resetMonth().then(() => { close(); toast.success("All expenses marked unpaid"); }).catch(ignoreReported)}>Mark all unpaid</Button>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
