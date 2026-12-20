<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Login uses a username: map it to a synthetic email with `usernameToEmail` in `src/lib/booking.ts` for every auth call. Why: the owner wants username/password accounts, and auth requires an email.
- Pages read and write data with the browser client under row-level security; reads are `queryOptions` in `src/lib/queries.ts`. Why: every rule (own bookings, admin-only changes) is enforced in the database, so no server functions are needed.
- A booking stores its own copy of the service name, price and duration, filled by a database trigger. Why: deleting or repricing a service must not change booking history or revenue.
- Booking status rules (client may only cancel a "menunggu" booking, admin may set any status) live in the `bookings_before_update` trigger; mirror them in `src/lib/booking.ts` only for the UI.
