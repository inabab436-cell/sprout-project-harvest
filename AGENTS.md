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

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## Project rules

- The browser never reads or writes chat data in the database: it only signs in (`src/lib/supabase-browser.ts`) and listens to its own private Realtime inbox. Chat reads and writes go through `src/lib/fanly-chat.functions.ts` behind `fanlyAuth`, and SQL functions take the verified user id and are executable by service_role only. Why: the owner requires that nothing in the database be callable from a browser.
- External Supabase clients live only in `src/integrations/supabase/client.server.ts`; read FANLY_APP_SB_* from process.env inside server calls, verify bearer sessions with auth.getUser, and authorize each resource before service-role access. Why: credentials and data access must stay on the server.
- Never execute `db/lock_public_access.sql` without explicit user approval. Why: it is a review-only script that can break existing direct clients.

- All app data (chosen artists, chats, messages) is read and written only through `src/lib/fanly-store.ts`; screens never touch storage directly. Why: the backend can change in one place.
- Pure business rules live in their own module under `src/lib/` with a test in `src/test/` (e.g. `selection.ts`). Why: rules stay testable without the UI.
- UI is phone-width (`Screen` in `src/components/Screen.tsx`); colors and fonts come from tokens in `src/styles.css`.
- Every visible string, artist names included, comes from `src/lib/i18n.ts` (`useT`), never hard-coded in a screen; layout uses logical or `rtl:`/`ltr:` classes. Why: the app runs in two languages with opposite directions.
- Artist portraits are image files committed under `src/assets/artists/` and imported directly in `src/lib/artist-photos.ts`, not CDN asset pointers. Why: the owner lost the portraits once when they lived outside the code.
- Visits are counted by `src/lib/visit-tracker.ts` through `visitFn`, the one server function open without a session: it only adds to the count, returns no data, and takes the place from the request, never an IP address. Why: visitors have no session until they search.
- The owner's panel (`/admin`) signs in with the owner email plus `FANLY_ADMIN_PASSWORD` in an encrypted cookie session; every read and action lives in `src/lib/fanly-admin.server.ts` and checks that session itself before calling the service-role-only `fanly_admin_*` SQL functions in `db/fanly_admin.sql`, `db/fanly_suggestions.sql` and `db/fanly_visits.sql`. Restrict/ban uses the auth service's ban. Why: the panel sees every chat, so it must be unreachable without the server-checked session.
