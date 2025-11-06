# Hill Chart SPA

This single-page React application recreates Basecamp’s Hill Chart experience: each tracked task is represented by an interactive dot that you drag along the hill to show whether the work is still being figured out or already on the downhill execution side. You can add new tasks and highlight one to update it, keeping the focus on the live layout.

## Getting started

```bash
npm install
npm run dev
```

The development server prints a local URL; open it in the browser to explore the hill chart.

To produce a production bundle:

```bash
npm run build
```

## Key interactions

- Drag a dot on the hill to update that task’s position; dots on the left are “Figuring it out”, dots on the right are “Executing”.
- Click a task name in the sidebar to focus it before dragging.
- Use “Add another task” to create a new tracked task; it shows up on the uphill side ready to be pulled along.
- Watch the counters update as you move dots from the uphill (figuring it out) side to the downhill (executing) side.

The layout is responsive, so it works comfortably on wide desktop layouts and narrower screens alike.
