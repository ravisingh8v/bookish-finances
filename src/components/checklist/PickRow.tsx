import { Checkbox } from "@/components/ui/checkbox";
import { formatINR } from "@/lib/utils";

/** A selectable expense in the "load" and "copy from Book" dialogs. */
export function PickRow({ title, detail, amount, checked, onCheckedChange }: {
  title: string;
  detail?: string | null;
  amount: number | null;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
      <Checkbox checked={checked} onCheckedChange={(value) => onCheckedChange(value === true)} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium [overflow-wrap:anywhere]">{title}</span>
        {detail && <span className="block text-xs text-muted-foreground">{detail}</span>}
      </span>
      {amount != null && <span className="shrink-0 text-sm font-medium tabular-nums">₹{formatINR(amount)}</span>}
    </label>
  );
}
