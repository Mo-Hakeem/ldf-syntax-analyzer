# LinMap (`ldf-syntax-analyzer`) — Code & Feature Review (`v0.3.0`)

A technical review of **LinMap — LDF Syntax & Analyzer** (`ldf_syntax_ext` v0.3.0) covering **code/UX findings** and **recommended new features**.

---

## 1. Findings (Bugs, Edge Cases & Improvements)

### 1.1 Standard LIN 2.x `Diagnostic_frames` (`MasterReq` / `SlaveResp`) are dropped
- **Where:** `src/parser.ts` (`parseFrameBlock`, lines 183, 204); `sample.ldf` (lines 60–81)
- **What happens:** `parseFrameBlock('Diagnostic_frames', 'diagnostic')` requires `name: id, publisher, size`, whereas standard LIN 2.x diagnostic frames (`MasterReq: 0x3C { ... }`, `SlaveResp: 0x3D { ... }`) omit `, publisher, size`. As a result, `MasterReq` and `SlaveResp` are silently dropped (even from `sample.ldf`), and `Diagnostic_signals` is never parsed into `signals`.
- **Fix:** Allow `name: id` without `, publisher, size` for `Diagnostic_frames` (defaulting to `8` bytes and Master/Slave roles) and parse `Diagnostic_signals`.

### 1.2 Byte grid hides co-located bit-packed signals & C header lacks frame scoping
- **Where:** `src/webview.ts` (lines 177–199, 361–369, 402–409)
- **What happens:**
  - In the frame 8-byte grid, `byteSlots` only renders `names[0]`, hiding sub-byte flags/nibbles sharing the same byte outside hover tooltips, and never flagging bit overlaps or out-of-bounds signals (`offsetBits + sizeBits > sizeBytes * 8`).
  - `generateCHeader` emits global `LIN_SIG_<NAME>_OFFSET` / `LIN_SIG_<NAME>_BITS` without frame prefixes, bitmasks, or scaling helpers.
- **Fix:** Show all signals/bits per byte (or an 8×8 bit matrix) and scope C macros as `LIN_<FRAME>_<SIGNAL>_*` with bitmasks.

### 1.3 Parsed LDF blocks & attributes are unused or skipped
- **Where:** `src/parser.ts` (lines 35, 55, 226–232, 261–281, 300–305); `src/webview.ts` (lines 267–293)
- **What happens:**
  - `Sporadic_frames`, `Event_triggered_frames`, `Diagnostic_signals`, and `Signal_groups` go into `extraBlocks` and are never rendered.
  - `ascii_value` / `bcd_value` in `Signal_encoding_types` are skipped.
  - `attr.configurableFrames` is parsed but never shown in `renderOverview`, and `fault_state_signals`, `N_As_timeout`, `N_Cr_timeout` are not parsed.
- **Fix:** Render all LIN 2.x blocks and node attributes in the analyzer.

### 1.4 Comment/brace stripping, un-debounced keystroke sync & dead edit code
- **Where:** `src/parser.ts` (`stripComments`, `extractBlock`, `serializeLdf`); `src/extension.ts` (lines 125, 146–153); `src/webview.ts` (lines 576–722)
- **What happens:**
  - `stripComments` and brace counting don't ignore quoted strings.
  - `onDidChangeTextDocument` re-parses and posts the full `ParsedLdf` on every keystroke with no debounce.
  - `editable = false` leaves `serializeLdf` and ~145 lines of edit-mode UI unused.

### 1.5 Minimal hover & 1-line test suite
- **Where:** `src/extension.ts` (`LdfHoverProvider`, lines 97–111); `test/parser.test.js`
- **What happens:** Hover only documents 13 top-level keywords and `0x...` hex literals (not signal/frame/node definitions), and `test/parser.test.js` only checks array counts on `body.lin.ldf` (not `sample.ldf`).

---

## 2. Recommended New Features

1. **LIN Compliance & Consistency Validator (`DiagnosticCollection`)**: Validate frame ID ranges (`0x00..0x3B` unconditional, `0x3C/0x3D` diagnostic), duplicate IDs, bit overlaps / `DLC * 8` overflows, unmapped signals, missing `response_error` signals, duplicate `configured_NAD`s, and invalid `Schedule_tables` slot references.
2. **LIN Bus Timing, Bandwidth & Jitter Analyzer**: Compute frame transmission duration at `LIN_speed` (`(34 + 10 * (DLC + 1)) / baud` + LIN 2.x 40% header/response space budget) and compare against each `delay <ms>` in `Schedule_tables` to flag slot overruns and total bus load %.
3. **8×8 Bitfield Matrix & Raw Frame Decoder/Encoder**: Interactive 8-byte × 8-bit (`b0..b7`) grid per frame showing exact bit spans and conflicts, plus a "Test Frame Payload" hex encoder/decoder using `physical_value` and `logical_value`.
4. **Cross-Reference Hover & Go-to-Definition**: Hovering or Ctrl+Clicking a signal, frame, or node jumps to its declaration and displays bit offset, encoding, publisher, and subscribers.
5. **Full LIN 2.x Support**: Render `Diagnostic_frames`, `Sporadic_frames`, `Event_triggered_frames`, `Signal_groups`, `configurable_frames`, `fault_state_signals`, `N_As_timeout`/`N_Cr_timeout`, and `ascii_value`/`bcd_value`.
6. **Embedded C Driver & LDF Diff Export**: Collision-free pack/unpack C helpers, schedule-table arrays, and LDF revision comparison.

---

## 3. Suggested Priority Order

| Priority | Item | Effort | Impact |
| :--- | :--- | :--- | :--- |
| **P0** | Parse & render `Diagnostic_frames` (`MasterReq`/`SlaveResp`) & `Diagnostic_signals` | Small | Fixes standard LIN 2.x LDFs |
| **P0** | Scope C header macros (`LIN_<FRAME>_<SIG>_*`) & show co-located byte signals | Small | Prevents macro collisions & hidden bits |
| **P1** | Debounce `onDidChangeTextDocument` + add `sample.ldf` & unit tests | Small | Stability & regression coverage |
| **P1** | LIN Consistency Validator (`DiagnosticCollection`) & Schedule timing check | Medium | Catches real bus/timing bugs |
| **P2** | 8×8 Bitfield Matrix + Payload Encoder/Decoder + Cross-ref Hover/Goto | Medium | Major productivity boost |
| **P3** | Full LIN 2.x block rendering + LDF diff | Medium | Complete LIN 2.x coverage |
