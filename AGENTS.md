<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Timer presets live in the browser-safe alarm module with deterministic IDs, so defaults can be tested without rendering routes and remain stable during hydration.
- Shared countdown initialization belongs to the browser-safe timer store and runs once per page session, so navigation cannot restart a stopped countdown.
- Optional panic startup and nightly audio settings use browser cookies; the shared timer initializer and audio scheduler enforce them so navigation preserves the user's choices.
- Quick notes use a browser cookie shared across routes; statistics reuse the existing browser history and split merged labels per name, keeping this device-only app independent of hosted services.
- Urinalysis counter logic and the cells/mL formula live in browser-safe src/lib/urinalise.ts so they are unit-tested apart from the route; counters and volumes persist in cookies like other settings.
- Original timer completion labels use the shared TimerEndTime component and the store deadline so they update on resume; minimized timers show only the remaining countdown to keep the header compact.
