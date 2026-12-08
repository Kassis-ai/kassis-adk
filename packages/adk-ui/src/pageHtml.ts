/** The local page shell. The script at /assets/page.js fills #root. */
export const PAGE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ADK · Kassis</title>
  <style>
    :root {
      --sans: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
      --mono: "IBM Plex Mono", ui-monospace, Consolas, monospace;
      --paper: #ffffff;
      --page: #eef1f5;
      --rule: #d5dce5;
      --rule-strong: #cbd3de;
      --wash: #f1f4f8;
      --ink: #10151c;
      --ink-2: #3d4756;
      --ink-3: #56616e;
      --navy: #1c6eab;
      --navy-wash: #eaf4fb;
      --good: #0f6e4f;
      --bad: #b3261e;
      --bad-bg: #fbeae8;
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--page); color: var(--ink); font-family: var(--sans); font-size: 14px; line-height: 1.45; }
    main.shell { max-width: 58rem; margin: 1.5rem auto 2.5rem; background: var(--paper); border: 1px solid var(--rule); border-radius: 16px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); overflow: hidden; }
    .brand { display: flex; align-items: center; gap: 1.25rem; margin: 0; padding: 1.25rem 1.5rem 1rem; }
    .workspace { display: flex; justify-content: space-between; gap: 1rem; align-items: center; flex-wrap: wrap; padding: 0.75rem 1.25rem; border-top: 1px solid var(--rule); background: var(--wash); }
    .workspace form { display: flex; gap: 0.5rem; align-items: center; margin: 0; }
    .workspace input { width: 12rem; }
    .who { display: flex; flex-direction: column; gap: 0.15rem; }
    .who strong { font-size: 0.95rem; }
    .who span { color: var(--ink-3); font-size: 0.75rem; }
    .pill { display: inline-flex; align-items: center; margin-left: 0.45rem; font-size: 11px; font-weight: 600; border-radius: 999px; padding: 0.15rem 0.55rem; vertical-align: middle; }
    .pill.draft { background: #e7edf4; color: #3d4756; }
    .pill.published { background: #e5f6ee; color: var(--good); }
    .pill.revoked { background: #fbf3d5; color: #8a5a00; }
    .addon-list { display: grid; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
    .addon-row { display: flex; align-items: center; gap: 0.75rem; background: var(--paper); border: 1px solid var(--rule); border-radius: 12px; padding: 0.7rem 0.8rem; }
    .row-name { flex: 1; min-width: 0; display: grid; gap: 0.1rem; text-align: left; background: transparent; color: var(--ink); box-shadow: none; height: auto; padding: 0; }
    button.row-name:hover:not(:disabled) { background: transparent; color: var(--navy); }
    .row-name span { color: var(--ink-3); font-size: 0.75rem; font-weight: 400; }
    .addon-row .pill { margin-left: 0; }
    .shade { position: fixed; inset: 0; background: rgba(16, 21, 28, 0.45); display: grid; place-items: center; z-index: 20; padding: 1rem; }
    .dialog { width: min(28rem, 100%); background: var(--paper); border: 1px solid var(--rule); border-radius: 12px; box-shadow: 0 16px 40px rgba(16, 21, 28, 0.18); padding: 1.25rem; display: grid; gap: 0.75rem; }
    .dialog h3 { margin: 0; display: flex; align-items: center; gap: 0.55rem; font-size: 1.05rem; }
    .dialog p { margin: 0; color: var(--ink-2); }
    .dialog .actions { justify-content: flex-end; }
    .warn { width: 1.35rem; height: 1.35rem; border-radius: 999px; display: grid; place-items: center; background: var(--bad-bg); color: var(--bad); font-weight: 700; }
    .sections, .workspace .actions button { height: 2rem; }
    .brand img { height: 72px; width: auto; }
    .brand p { margin: 0; max-width: 32rem; color: var(--ink-2); font-size: 0.95rem; }
    .steps { display: flex; gap: 0; overflow-x: auto; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); padding: 0.85rem 0.75rem 0.7rem; background: var(--paper); }
    button.step-tab { position: relative; flex: 1 0 5.4rem; display: flex; flex-direction: column; align-items: center; gap: 0.15rem; min-width: 5.4rem; height: auto; padding: 0.2rem 0.2rem 0.3rem; border-radius: 8px; background: transparent; color: var(--ink); box-shadow: none; }
    button.step-tab:hover:not(:disabled) { background: var(--wash); }
    button.step-tab:not(:last-child)::after { content: ""; position: absolute; top: 1.15rem; left: calc(50% + 1.15rem); right: calc(-50% + 1.15rem); height: 2px; background: var(--rule-strong); z-index: 0; }
    .dot { position: relative; z-index: 1; width: 2rem; height: 2rem; border-radius: 999px; display: grid; place-items: center; border: 1px solid var(--rule-strong); background: var(--paper); color: var(--ink-3); font-size: 0.8125rem; font-weight: 600; }
    .dot.current { background: var(--navy); border-color: var(--navy); color: #fff; box-shadow: 0 0 0 3px var(--navy-wash); }
    .dot.complete { background: var(--good); border-color: var(--good); color: #fff; }
    .step-tab .name { font-size: 0.75rem; font-weight: 600; }
    .step-tab .status { font-size: 0.65rem; font-weight: 400; color: var(--ink-3); }
    .panel { background: var(--page); padding: 1.15rem 1.25rem 1.25rem; display: grid; gap: 0.8rem; }
    h2 { margin: 0; font-size: 1.35rem; font-weight: 600; letter-spacing: -0.02em; }
    .lead, .hint { margin: 0; color: var(--ink-2); font-size: 0.875rem; font-weight: 400; line-height: 1.45; }
    .lead { max-width: 42rem; }
    .inner { background: var(--paper); border: 1px solid var(--rule); border-radius: 12px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04); padding: 1rem; display: grid; gap: 0.75rem; }
    label { display: grid; gap: 0.3rem; font-size: 0.8125rem; font-weight: 600; }
    input, textarea, select { font: inherit; font-weight: 400; color: var(--ink); background: var(--paper); border: 1px solid var(--rule-strong); border-radius: 6px; padding: 0.45rem 0.65rem; width: 100%; }
    textarea { min-height: 6.5rem; resize: vertical; }
    input:focus, textarea:focus, select:focus, button.step-tab:focus-visible { outline: 2px solid var(--navy-wash); border-color: var(--navy); }
    button { font: inherit; font-weight: 500; background: var(--navy); color: #fff; border: 0; border-radius: 6px; height: 2.25rem; padding: 0 1rem; box-shadow: 0 1px 2px rgba(16, 21, 28, 0.12); }
    button:hover:not(:disabled) { background: #185f94; }
    button.ghost { background: var(--paper); color: var(--ink); border: 1px solid var(--rule-strong); box-shadow: none; height: 2rem; padding: 0 0.7rem; }
    button.ghost:hover:not(:disabled) { background: var(--wash); }
    button:disabled { background: #c5ced6; color: #5c6770; box-shadow: none; opacity: 1; cursor: not-allowed; }
    button.ghost:disabled { background: var(--paper); color: #8b95a1; }
    .actions, .doc, .answer-row { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
    .answer-row input { flex: 1; min-width: 12rem; }
    .thread { display: grid; gap: 0.75rem; }
    .bubble { display: grid; gap: 0.45rem; border: 1px solid var(--rule); border-radius: 12px; padding: 0.8rem 0.9rem; background: var(--paper); }
    .bubble p { margin: 0; }
    .bubble.follow { margin-left: 1.25rem; border-left: 3px solid var(--navy); }
    .reply { background: var(--navy-wash); border-radius: 12px; padding: 0.55rem 0.75rem; }
    .accepted { display: inline-flex; align-items: center; gap: 0.35rem; color: var(--good); font-weight: 600; }
    .mark { width: 1.15rem; height: 1.15rem; border-radius: 999px; background: var(--good); color: #fff; display: grid; place-items: center; font-size: 0.75rem; }
    .doc { justify-content: space-between; background: var(--wash); border-radius: 8px; padding: 0.35rem 0.55rem 0.35rem 0.35rem; }
    .doc .name { flex: 1; min-width: 0; }
    .doc.over { outline: 2px solid var(--navy); }
    button.handle, button.bin { background: transparent; color: var(--ink-3); border: 0; box-shadow: none; width: 2rem; height: 2rem; padding: 0; }
    button.handle { cursor: grab; }
    button.handle:hover:not(:disabled) { background: var(--paper); }
    button.bin { color: var(--bad); }
    button.bin:hover:not(:disabled) { background: var(--bad-bg); }
    button.danger { background: var(--paper); color: var(--bad); border: 1px solid var(--bad); box-shadow: none; }
    button.danger:hover:not(:disabled) { background: var(--bad-bg); }
    .role { font-size: 10px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--navy); background: var(--navy-wash); border-radius: 999px; padding: 0.15rem 0.5rem; }
    .drop { border: 1px dashed var(--rule-strong); border-radius: 12px; background: var(--wash); padding: 0.9rem; }
    .error { background: var(--bad-bg); color: var(--bad); border-radius: 8px; padding: 0.6rem 0.75rem; margin: 0; }
    .ok { color: var(--good); font-weight: 600; }
    .fail { color: var(--bad); font-weight: 600; }
    .note { background: var(--navy-wash); color: var(--ink-2); border-radius: 8px; padding: 0.6rem 0.75rem; margin: 0; }
    .footer { display: flex; justify-content: space-between; gap: 0.75rem; border-top: 1px solid var(--rule); padding: 0.75rem 1.25rem; background: var(--paper); }
    blockquote { margin: 0; padding: 0.55rem 0.75rem; border-left: 3px solid var(--navy); background: var(--navy-wash); border-radius: 0 8px 8px 0; color: var(--ink-2); }
    pre { white-space: pre-wrap; background: var(--wash); padding: 0.7rem; border-radius: 8px; font-family: var(--mono); font-size: 0.8rem; margin: 0; }
    code { font-family: var(--mono); font-size: 0.85em; background: var(--wash); padding: 0.05rem 0.3rem; border-radius: 4px; }
    ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 0.45rem; }
    .md-name { margin: 0 0 0.35rem; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-3); }
    .md-doc + .md-doc { border-top: 1px solid var(--rule); margin-top: 0.4rem; padding-top: 0.9rem; }
    .md { color: var(--ink); font-size: 0.95rem; line-height: 1.55; overflow-x: auto; }
    .md h1, .md h2, .md h3 { font-weight: 600; letter-spacing: -0.02em; line-height: 1.25; }
    .md h1 { margin: 0 0 0.7rem; font-size: 1.55rem; }
    .md h2 { margin: 1.15rem 0 0.45rem; font-size: 1.25rem; }
    .md h3 { margin: 0.9rem 0 0.35rem; font-size: 1.05rem; }
    .md p { margin: 0.45rem 0; }
    .md ul, .md ol { margin: 0.35rem 0 0.7rem; padding-left: 1.35rem; display: block; }
    .md ul { list-style: disc; }
    .md ol { list-style: decimal; }
    .md li { margin: 0.15rem 0; }
    .md table { width: 100%; border-collapse: collapse; margin: 0.7rem 0 0.9rem; font-size: 0.84rem; }
    .md th, .md td { border: 1px solid var(--rule); padding: 0.4rem 0.55rem; text-align: left; vertical-align: top; }
    .md th { background: var(--wash); font-weight: 600; }
    .md hr { border: 0; border-top: 1px solid var(--rule); margin: 0.9rem 0; }
    .md a { color: var(--navy); }
  </style>
</head>
<body>
  <div id="root">Loading…</div>
  <script src="/assets/page.js"></script>
</body>
</html>
`;
