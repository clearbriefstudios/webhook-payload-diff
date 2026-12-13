# Webhook Payload Diff

Paste two JSON webhook payloads (for example a working event and a failing one) and see a structural diff: which fields were added, which were removed, and which changed type. Paths are shown in JSON-path notation such as `data.items[0].qty`.

A toggle ignores volatile keys (timestamps, IDs, request IDs, nonces, signatures) so noise does not drown out real shape changes. The ignore list is encoded in the URL hash, so a team can share the same comparison rules by sharing the link.

## What it does

- Parses two JSON payloads locally in the browser.
- Reports **added** paths, **removed** paths, and **type-changed** paths (with `from` and `to` types).
- Ignores volatile keys at any depth when the toggle is on.
- Optional case-insensitive key matching.
- Stores the ignore list in the URL hash (`#ignore=id,timestamp,...`) so rules can be shared.
- Runs fully offline from the file system; no network calls, no build step.

## How to run

Open `index.html` directly in a browser (double-click it, or use `file://`). No server or install step is required.

## How to test

```
node tests/logic.test.js
```

Actual output:

```
ok - typeOf distinguishes null, array, object, primitives
ok - diff detects added and removed keys
ok - diff detects type changes with from/to
ok - diff reports nested paths in sorted order
ok - diff ignores volatile keys at any depth
ok - diff supports case-insensitive key matching
ok - diff reports array length differences as added/removed indices
ok - parseJson rejects empty and invalid input
ok - encode/decode ignore list round-trips
ok - 9 checks passed
```

## Limits

- Reports **structural** differences only. Two values of the same type (for example `1000` vs `2000`) are not reported as a change.
- Arrays are compared by index. Reordered arrays will show up as many changes; there is no key-based array matching.
- Ignore keys match by key name at any depth, not by full path. Use distinct key names if you need finer control.
- The URL hash stores only the ignore list, not the payloads themselves.
- Very large payloads are limited by the browser's textarea and JSON parser, not by this tool.
