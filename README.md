# 🏁 Hill Climb – Product Progress Workbench

Hill Climb blends three complementary signals into a single planning surface:

1. **Hill Charts** for expressing “figuring it out” vs “executing”.
2. **Time-to-Value milestones** that show when customers actually feel the impact.
3. **Qualitative ROI tiers** (High / Medium / Low) so you can see if the work riding up the hill is worth the climb.

The result is a motorsport-inspired dashboard that helps teams reason about momentum, customer value, and payoff in one glance.

---

## Quick start

```bash
npm install
npm run dev
```

Open the Vite dev-server URL to explore the experience.  
For a production bundle run `npm run build`.

---

## Core layout

| Area | Purpose |
| --- | --- |
| **Header** | Title + short narrative plus ROI mix summary (split into “Figuring it out” vs “Executing”). |
| **Hill chart** | SVG-based hill with draggable task markers that follow the drawn curve precisely. |
| **Tasks panel** | List of tracked tasks, ROI selector (High/Med/Low), delete affordance, and add-task form. |
| **Time-to-Value panel** | Ordered milestones, inline editing, global timeline bounds (start/end date), and a swimlane with drag handles that stay between their neighbors. |

Everything is responsive: on narrower screens the grid collapses into a single column and interactive cards stack vertically.

---

## Key interactions

- **Drag task markers** anywhere along the hill; the marker stays glued to the curve thanks to SVG coordinate mapping.
- **Click a task** to focus it; edit its qualitative ROI level (“Relative ROI” select).
- **Add / delete tasks** to keep the board relevant—counts, ROI mix, and highlighted milestones update automatically.
- **Edit timeline bounds** (start/end date) to re-baseline milestones; milestone dates are derived from their progress.
- **Drag milestones** inside the swimlane. Each marker is constrained between its immediate neighbors, so creation order is preserved. Keyboard arrows nudge placement in 2% increments (still respecting bounds).
- **Add new milestones** with label, summary, date hint, and slider-based placement. The upcoming milestone for the selected task is highlighted in both list and swimlane.

---

## Implementation notes

- **Framework**: React + Vite. StrictMode initialized in `src/main.jsx`.
- **Stateful modules**: `App.jsx` is the single stateful component. Key state buckets:
  - `tasks`: hill markers + ROI levels.
  - `touchpoints`: TTV milestones with derived dates.
  - `timelineBounds`: global start/end ISO dates.
- **SVG math**: `hillPoint`, `bellCurveHeight`, and `getHillPointFromSamples` generate consistent coordinates so dragging markers mirrors the rendered hill.
- **Accessibility**: Swimlane markers expose `role="slider"` semantics; keyboard handlers mirror pointer drag constraints.
- **Styling**: Pure CSS (no preprocessor). `App.css` organizes sections roughly top-to-bottom as they appear in the UI.

---

## Contributing guide

1. **Install + run** `npm run dev`.
2. **Follow existing patterns** in `App.jsx` (hooks near top, handler clusters, derived memoized values).
3. **Keep interactions accessible**: if you add new draggables, pair pointer logic with keyboard affordances.
4. **Update this README** whenever you introduce new conceptual pillars (e.g., new metrics, layers, or metaphors).

Feel free to open issues/PRs describing:
- Enhanced analytics (e.g., richer ROI visualisation).
- Additional metaphors/assets that fit the hill-climb theme.
- Performance or accessibility improvements to the SVG interactivity.

Enjoy the climb!
