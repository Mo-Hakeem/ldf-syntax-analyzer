# LinMap — LDF Syntax & Analyzer

![LinMap Preview](https://raw.githubusercontent.com/Mo-Hakeem/ldf-syntax-analyzer/main/screenshots/preview.png)

Syntax highlighting, outline symbols, hover docs, and an interactive **Read-Only / Editable LIN Network Analyzer** for **LIN Description Files** (`.ldf`, LIN 1.3–2.2A).

---

## Why LinMap?

LIN `.ldf` files pack node timings, frame bit offsets, schedule slots, and signal encodings into dense text. **LinMap** gives you an instant visual overview plus safe structured editing:

- **Read-Only by Default** — prevents accidental edits while browsing. Click **Enable Editing** when you want to add/edit/delete signals, frames, bit offsets, schedule tables, or encodings (with native `Ctrl+S` save and `Ctrl+Z` undo/redo, while preserving `Diagnostic_signals`, `Diagnostic_frames`, `Sporadic_frames`, `Event_triggered_frames`, and `Signal_groups`).

---

## Key Features

### Interactive LDF Analyzer & Editor *(Click the graph icon in the editor title bar)*
- **Network & Nodes** — protocol/language version, baud rate (`kbps`), Master timebase/jitter, Slave list, and `Node_attributes` (`configured_NAD`, `initial_NAD`, `product_id`, `response_error`, `P2_min`, `ST_min`).
- **Frames & 8-Byte Bit-Layout Grid** — frame ID, publisher, DLC, color-coded 8-byte bit-layout visualizer, mapped signals, and **Expand All / Collapse All**.
- **Signals** — bit size (`Size (bits)`), initial value, publisher, subscribers, and linked encoding.
- **Schedule Tables** — slot sequence, delays (`ms`), total cycle time, and **Expand All / Collapse All**.
- **Signal Encodings** — grouped one-row-per-encoding view with `physical` range/scale/offset/unit and `logical` enum chips (automatically collapsed into a multi-column grid for large enums with > 6 values).
- **Export & Copy** — **Export C Header (`.h`)** with frame IDs/DLCs/signal offsets, **Export CSV**, and **Click-to-Copy** on NADs and frame IDs.

### Text Editor Features
- **Syntax Highlighting**, **Outline (`Ctrl+Shift+O`)**, and **Smart Hover** on LDF keywords and hex values.

---

## EmbeddedMap Suite

Part of the **EmbeddedMap Pack** (`MohamedHakeem.embeddedmap-pack`):
- **HexMap** (`hexmap-viewer`) · **LinkMap** (`linkmap-ld`) · **MemMap** (`ldmap-syntax`) · **ElfMap** (`elfmap-viewer`) · **LinMap** (`ldf-syntax-analyzer`) · **CanMap** (`canmap-dbc`) · **StackMap** (`stackmap-su`) · **SvdMap** (`svdmap-svd`)

## License

MIT — see [LICENSE](LICENSE).
