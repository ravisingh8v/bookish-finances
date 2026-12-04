CREATE TABLE public.recurring_expense_checklist_series (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  amount numeric(12,2),
  notes text,
  sort_order integer NOT NULL DEFAULT 0,
  start_month date NOT NULL CHECK (start_month = date_trunc('month', start_month)::date),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.recurring_expense_checklist_series TO authenticated;
GRANT ALL ON public.recurring_expense_checklist_series TO service_role;

ALTER TABLE public.recurring_expense_checklist_series ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own recurring checklist series"
ON public.recurring_expense_checklist_series
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.recurring_expense_checklist_month_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  series_id uuid REFERENCES public.recurring_expense_checklist_series(id) ON DELETE SET NULL,
  month_start date NOT NULL CHECK (month_start = date_trunc('month', month_start)::date),
  title text NOT NULL,
  amount numeric(12,2),
  notes text,
  sort_order integer NOT NULL DEFAULT 0,
  completed_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (series_id, month_start)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.recurring_expense_checklist_month_entries TO authenticated;
GRANT ALL ON public.recurring_expense_checklist_month_entries TO service_role;

ALTER TABLE public.recurring_expense_checklist_month_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own recurring checklist month entries"
ON public.recurring_expense_checklist_month_entries
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE INDEX recurring_checklist_series_user_start_idx
ON public.recurring_expense_checklist_series (user_id, start_month, sort_order);

CREATE INDEX recurring_checklist_month_entries_user_month_idx
ON public.recurring_expense_checklist_month_entries (user_id, month_start, sort_order);

INSERT INTO public.recurring_expense_checklist_series (
  id, user_id, title, amount, notes, sort_order, start_month, created_at
)
SELECT
  item.id,
  item.user_id,
  item.title,
  item.amount,
  item.notes,
  item.sort_order,
  date_trunc('month', item.created_at)::date,
  item.created_at
FROM public.recurring_expense_checklist_items AS item;

INSERT INTO public.recurring_expense_checklist_month_entries (
  id, user_id, series_id, month_start, title, amount, notes, sort_order, completed_at, created_at
)
SELECT
  CASE
    WHEN generated.month_start::date = date_trunc('month', item.created_at)::date THEN item.id
    ELSE gen_random_uuid()
  END,
  item.user_id,
  item.id,
  generated.month_start::date,
  item.title,
  item.amount,
  item.notes,
  item.sort_order,
  completion.completed_at,
  CASE
    WHEN generated.month_start::date = date_trunc('month', item.created_at)::date THEN item.created_at
    ELSE now()
  END
FROM public.recurring_expense_checklist_items AS item
CROSS JOIN LATERAL generate_series(
  date_trunc('month', item.created_at),
  GREATEST(date_trunc('month', now()), date_trunc('month', item.created_at)),
  interval '1 month'
) AS generated(month_start)
LEFT JOIN public.recurring_expense_checklist_completions AS completion
  ON completion.item_id = item.id
  AND completion.month_start = generated.month_start::date;

COMMENT ON TABLE public.recurring_expense_checklist_items IS 'DEPRECATED: legacy reusable definitions were copied into recurring_expense_checklist_series and recurring_expense_checklist_month_entries.';
COMMENT ON TABLE public.recurring_expense_checklist_completions IS 'DEPRECATED: monthly completion state now lives on recurring_expense_checklist_month_entries.completed_at.';

NOTIFY pgrst, 'reload schema';