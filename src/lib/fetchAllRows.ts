const BATCH_SIZE = 1000;
const NIL_UUID = "00000000-0000-0000-0000-000000000000";

/**
 * Read every row of a Supabase query on a table with a uuid `id`.
 *
 * Supabase silently caps the rows returned by a single request (1000 by
 * default), so rows are read in id order until none remain. The callback must
 * apply `.gt("id", afterId).order("id").limit(limit)` and select `id` with
 * `{ count: "exact" }`. The count ignores the cap, so any server cap works.
 */
export async function fetchAllRows<Row extends { id: string }>(
  fetchBatch: (
    afterId: string,
    limit: number,
  ) => PromiseLike<{
    data: Row[] | null;
    error: Error | null;
    count: number | null;
  }>,
): Promise<Row[]> {
  const rows: Row[] = [];
  let afterId = NIL_UUID;
  for (;;) {
    const { data, error, count } = await fetchBatch(afterId, BATCH_SIZE);
    if (error) throw error;
    const batch = data ?? [];
    for (const row of batch) rows.push(row);
    if (batch.length === 0 || batch.length >= (count ?? 0)) return rows;
    afterId = batch[batch.length - 1].id;
  }
}
