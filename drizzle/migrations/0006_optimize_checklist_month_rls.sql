DROP POLICY "Users manage own recurring checklist series" ON public.recurring_expense_checklist_series;
CREATE POLICY "Users manage own recurring checklist series"
ON public.recurring_expense_checklist_series
FOR ALL
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY "Users manage own recurring checklist month entries" ON public.recurring_expense_checklist_month_entries;
CREATE POLICY "Users manage own recurring checklist month entries"
ON public.recurring_expense_checklist_month_entries
FOR ALL
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);