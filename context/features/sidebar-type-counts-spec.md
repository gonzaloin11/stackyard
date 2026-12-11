# Sidebar Item Type Counts

## Overview

Show how many items of each type the user has, on the right of each type in the sidebar's Types list. Files and Images keep their `PRO` badge, which moves next to the label. Layout reference: @context/Screenshots/left-sidebar-alignment.png

## Requirements

- Each of the 7 system types shows its item count on the right of its row, `0` included
- Use `getItemCountsByType` from `src/lib/db/items.ts` (already used by `/profile`); no new query
- Count the same user as the rest of the sidebar and the dashboard (`getCurrentUserId()`), so the numbers match the dashboard's Items stat
- Load the counts with the types in `SidebarTypes`, inside its existing `<Suspense>`, so rows never render without a count
- Files and Images keep the `PRO` badge (same subtle outline shadcn `Badge`), moved from the right slot to just after the label
- The count uses the right slot (`SidebarMenuBadge`): muted text, tabular numbers
- Collapsed icon rail: count and `PRO` badge stay hidden, as `PRO` is today
- Keep the current type order (`SYSTEM_TYPE_SLUGS`)

## Out of scope

Other differences in the reference screenshot: "Navigation" header with collapse button, Links listed last, collapsible "Collections" header, yellow favorite stars, item counts on collections.

## Notes

- Counts cover system types only; custom types are left out, as in `getItemCountsByType`
- Counts are request-time data, like the rest of the sidebar; a new item shows after the next render (item CRUD will revalidate the layout)
