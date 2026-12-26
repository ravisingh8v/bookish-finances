import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function RepeatSwitch({
  checked,
  onCheckedChange,
  label = "Repeat every month",
  description = "You'll be asked to add it when you set up later months.",
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
      <Label htmlFor="checklist-repeat" className="space-y-1 leading-snug">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs font-normal text-muted-foreground">{description}</span>
      </Label>
      <Switch id="checklist-repeat" checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
