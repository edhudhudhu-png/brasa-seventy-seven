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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Brasa 77 landing page lives in src/routes/index.tsx with menu data inline; orders go through WhatsApp links (no cart backend) to mirror the original site.

- The shared catalog uses category/product tables and server functions; the homepage reads only Cloud data so deletions never resurrect inline seed items.
- Catalog writes and image analysis require a server-validated admin role; public readers can only read menu data and obtain expiring image links.
- Extract product photo rectangles from menu screenshots before uploading; never store an entire screenshot as a product image.
- Legacy browser data imports only after an administrator confirms, and remains untouched until the import succeeds.
- The public gallery resolves photos from the shared catalog query, not a separate static list, so catalog photo changes also update the gallery.
- Product detail pages use catalog IDs and the shared catalog query, so edits appear consistently and deleted products return not found without duplicate data.
- Validate customer data through the shared order schema before generating any WhatsApp order link; reuse customer fields across checkout entry points to avoid bypasses.
- Validate payment selection through the shared order schema and reuse PaymentField across checkout entry points so every WhatsApp order carries the selected method.
