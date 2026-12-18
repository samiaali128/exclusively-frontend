import { Panel } from "./admin-page-header";

/** Shown in the dashboard until the orders migration has been run in Supabase. */
export function OrdersSetupNotice() {
  return (
    <Panel title="Orders are not set up yet">
      <p className="text-sm leading-relaxed text-stone">
        The database tables for orders have not been created. In Supabase, open <strong>SQL Editor</strong>, paste the
        contents of <code className="rounded bg-parchment px-1">supabase/migrations/20261218000000_orders.sql</code> and
        click <strong>Run</strong>. Then reload this page.
      </p>
    </Panel>
  );
}
