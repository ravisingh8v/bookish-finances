import * as React from "react";

import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const MAX_DRAG_VIEWPORT_SHARE = 0.7;

/**
 * Multi-line text box that grows with its text and has a grab handle for making it taller.
 * The handle is our own because iOS Safari has no native textarea resizer.
 */
const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, value, disabled, ...props }, ref) => {
    const boxRef = React.useRef<HTMLDivElement>(null);
    const dragRef = React.useRef<{ y: number; height: number } | null>(null);
    const [draggedHeight, setDraggedHeight] = React.useState<number>();

    const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || !event.isPrimary || event.button !== 0 || !boxRef.current) return;
      // Keeps the cursor (and the phone keyboard) in the text box.
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = { y: event.clientY, height: boxRef.current.offsetHeight };
    };

    const drag = (event: React.PointerEvent<HTMLDivElement>) => {
      const start = dragRef.current;
      if (!start || !event.isPrimary) return;
      const tallest = Math.max(start.height, window.innerHeight * MAX_DRAG_VIEWPORT_SHARE);
      setDraggedHeight(Math.min(tallest, Math.max(0, start.height + event.clientY - start.y)));
    };

    const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
      if (!dragRef.current || !event.isPrimary) return;
      dragRef.current = null;
      event.currentTarget.scrollIntoView({ block: "nearest" });
    };

    return (
      <div
        className={cn(
          "w-full min-w-0 rounded-md border border-input bg-background ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
          disabled && "cursor-not-allowed bg-muted opacity-50",
        )}
      >
        <div ref={boxRef} className="grid grid-cols-[minmax(0,1fr)]">
          {/* Hidden copy of the text: it sets the height, so nothing has to be measured while typing.
              Its side padding is slightly wider because iOS insets textarea text by 3px. */}
          <div
            aria-hidden
            className="pointer-events-none invisible col-start-1 row-start-1 max-h-[40vh] overflow-hidden whitespace-pre-wrap px-[15px] py-2 text-base [overflow-wrap:anywhere]"
            style={{ minHeight: draggedHeight }}
          >
            {value}
            {"\u200b"}
          </div>
          <textarea
            className={cn(
              "col-start-1 row-start-1 block h-full min-h-[64px] w-full resize-none overflow-y-auto rounded-md bg-transparent px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:text-muted-foreground",
              className,
            )}
            ref={ref}
            value={value}
            disabled={disabled}
            {...props}
          />
        </div>
        {!disabled && (
          <div
            aria-hidden
            data-resize-handle
            title="Drag to resize"
            // The ::after area makes the touch target taller than the visible strip.
            className="relative mx-auto flex h-5 w-28 cursor-ns-resize touch-none select-none items-center justify-center [-webkit-touch-callout:none] after:absolute after:inset-x-0 after:-bottom-3 after:-top-1 after:content-['']"
            onPointerDown={startDrag}
            onPointerMove={drag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <span className="h-1.5 w-10 rounded-full bg-muted-foreground/40" />
          </div>
        )}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
