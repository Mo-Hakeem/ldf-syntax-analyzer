import * as path from 'path';
import * as vscode from 'vscode';
import { diffLdf, parseLdf } from './parser';
import { getLdfWebviewContent } from './webview';

const LDF_KEYWORD_DOCS: Record<string, string> = {
  LIN_protocol_version: 'LIN protocol specification version (e.g. `"2.1"`, `"2.2"`).',
  LIN_language_version: 'LDF syntax language version (e.g. `"2.1"`).',
  LIN_speed: 'LIN bus baud rate in kbps (typically `19.2 kbps` or `9.6 kbps`).',
  Nodes: 'Defines the `Master` node (timebase and jitter) and `Slaves` list.',
  Signals: 'Defines LIN signals: `<name>: <size_bits>, <init_value>, <publisher>, <subscribers>;`.',
  Frames: 'Maps signals with bit offsets into unconditional LIN frames (`<name>: <id>, <publisher>, <size_bytes>`).',
  Node_attributes: 'Slave node configuration: `LIN_protocol`, `configured_NAD`, `initial_NAD`, `product_id`, `P2_min`, `ST_min`.',
  Schedule_tables: 'Defines deterministic frame/command scheduling slots and `delay <ms>` intervals.',
  Signal_encoding_types: 'Defines `physical_value` (min, max, scale, offset, unit) and `logical_value` enums.',
  Signal_representation: 'Links `Signal_encoding_types` definitions to signal names.',
  configured_NAD: 'Configured Node Address for diagnostics (0x01..0x7F).',
  P2_min: 'Minimum time between master request and slave response.',
  ST_min: 'Minimum separation time between consecutive diagnostic frames.',
};

const TOP_SECTIONS = new Set([
  'Nodes',
  'Signals',
  'Diagnostic_signals',
  'Frames',
  'Sporadic_frames',
  'Event_triggered_frames',
  'Diagnostic_frames',
  'Node_attributes',
  'Schedule_tables',
  'Signal_encoding_types',
  'Signal_representation',
  'Signal_groups',
]);

class LdfSymbolProvider implements vscode.DocumentSymbolProvider {
  public provideDocumentSymbols(document: vscode.TextDocument): vscode.DocumentSymbol[] {
    const symbols: vscode.DocumentSymbol[] = [];
    let currentTop: vscode.DocumentSymbol | null = null;
    let braceDepth = 0;
    let inComment = false;

    for (let i = 0; i < document.lineCount; i++) {
      let line = document.lineAt(i).text;
      // Strip block & line comments
      let out = '';
      let idx = 0;
      while (idx < line.length) {
        if (inComment) {
          const end = line.indexOf('*/', idx);
          if (end === -1) { idx = line.length; break; }
          inComment = false;
          idx = end + 2;
        } else if (line[idx] === '/' && line[idx + 1] === '*') {
          inComment = true;
          idx += 2;
        } else if (line[idx] === '/' && line[idx + 1] === '/') {
          break;
        } else {
          out += line[idx++];
        }
      }
      const trimmed = out.trim();
      if (!trimmed) continue;

      const openB = (trimmed.match(/\{/g) || []).length;
      const closeB = (trimmed.match(/\}/g) || []).length;

      if (braceDepth === 0) {
        const nameM = /^([A-Za-z_][A-Za-z0-9_]*)/.exec(trimmed);
        if (nameM && TOP_SECTIONS.has(nameM[1])) {
          const range = document.lineAt(i).range;
          currentTop = new vscode.DocumentSymbol(nameM[1], 'section', vscode.SymbolKind.Namespace, range, range);
          symbols.push(currentTop);
        }
      } else if (braceDepth === 1 && currentTop) {
        const subM = /^([A-Za-z_][A-Za-z0-9_]*)\s*(?::|\{)/.exec(trimmed);
        if (subM && subM[1] !== 'Master' && subM[1] !== 'Slaves') {
          const range = document.lineAt(i).range;
          currentTop.children.push(
            new vscode.DocumentSymbol(subM[1], '', vscode.SymbolKind.Field, range, range)
          );
        }
      }

      braceDepth = Math.max(0, braceDepth + openB - closeB);
      if (closeB > 0 && braceDepth === 0 && currentTop) {
        currentTop.range = new vscode.Range(currentTop.range.start, document.lineAt(i).range.end);
        currentTop = null;
      }
    }
    return symbols;
  }
}

class LdfHoverProvider implements vscode.HoverProvider {
  public provideHover(document: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
    const wordRange = document.getWordRangeAtPosition(position, /0x[0-9a-fA-F]+|[A-Za-z_][A-Za-z0-9_]*/);
    if (!wordRange) return undefined;
    const word = document.getText(wordRange);
    if (LDF_KEYWORD_DOCS[word]) {
      return new vscode.Hover(new vscode.MarkdownString(`**${word}** — ${LDF_KEYWORD_DOCS[word]}`), wordRange);
    }
    if (/^0x[0-9a-fA-F]+$/.test(word)) {
      const val = parseInt(word, 16);
      return new vscode.Hover(new vscode.MarkdownString(`**${word}** = \`${val}\``), wordRange);
    }
    return undefined;
  }
}

class LdfViewProvider implements vscode.CustomTextEditorProvider {
  public static readonly viewType = 'ldf.ldfView';

  constructor(private context: vscode.ExtensionContext) {}

  private async computeBaselineDiff(parsed: ReturnType<typeof parseLdf>) {
    const bp = this.context.workspaceState.get<string>('ldf.baseline');
    if (!bp) return undefined;
    try {
      const raw = await vscode.workspace.fs.readFile(vscode.Uri.file(bp));
      return diffLdf(parsed, parseLdf(Buffer.from(raw).toString('utf8')));
    } catch {
      return undefined;
    }
  }

  public async resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): Promise<void> {
    webviewPanel.webview.options = { enableScripts: true };
    const baseName = path.basename(document.uri.fsPath) || document.uri.fsPath;

    const initialParsed = parseLdf(document.getText());
    const initialDiff = await this.computeBaselineDiff(initialParsed);
    webviewPanel.webview.html = getLdfWebviewContent(initialParsed, baseName, false, initialDiff);

    const msgSub = webviewPanel.webview.onDidReceiveMessage(async (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'openRaw') {
        await vscode.commands.executeCommand('vscode.openWith', document.uri, 'default');
      } else if (msg.type === 'copy' && typeof msg.text === 'string') {
        await vscode.env.clipboard.writeText(msg.text);
      } else if (msg.type === 'exportFile' && typeof msg.content === 'string') {
        const ext = msg.ext === 'h' ? 'h' : 'csv';
        const target = await vscode.window.showSaveDialog({
          defaultUri: vscode.Uri.file(document.uri.fsPath + '.' + ext),
          filters: { [ext.toUpperCase()]: [ext] },
        });
        if (target) {
          await vscode.workspace.fs.writeFile(target, Buffer.from(msg.content, 'utf8'));
          void vscode.window.showInformationMessage(`Exported ${target.fsPath}`);
        }
      }
    });

    let changeTimer: ReturnType<typeof setTimeout> | undefined;
    const changeSub = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() !== document.uri.toString()) return;
      if (changeTimer) clearTimeout(changeTimer);
      changeTimer = setTimeout(() => {
        changeTimer = undefined;
        try {
          const parsed = parseLdf(document.getText());
          void this.computeBaselineDiff(parsed).then((baselineDiff) => {
            void webviewPanel.webview.postMessage({
              type: 'update',
              payload: { fileName: baseName, ...parsed, baselineDiff },
            });
          });
        } catch {
          // Keep the last good payload when the in-progress text does not parse.
        }
      }, 250);
    });

    webviewPanel.onDidDispose(() => {
      if (changeTimer) clearTimeout(changeTimer);
      changeSub.dispose();
      msgSub.dispose();
    });
  }
}

const SCHEDULE_COMMANDS = new Set([
  'MasterReq', 'SlaveResp', 'StopDiag', 'StartDiag', 'GoToSleep', 'Wakeup',
  'AssignNAD', 'Conditional', 'Unconditional', 'EventTriggered', 'Diagnostic', 'Normal',
]);

function computeLdfDiagnostics(text: string): vscode.Diagnostic[] {
  const diags: vscode.Diagnostic[] = [];
  const lines = text.split(/\r?\n/);
  const lineOf = (needle: string): number => {
    for (let i = 0; i < lines.length; i++) if (lines[i].includes(needle)) return i;
    return 0;
  };
  const range = (line: number) => new vscode.Range(line, 0, line, lines[line] ? lines[line].length : 0);
  const d = parseLdf(text);
  const sigByName = new Map(d.signals.map(s => [s.name, s]));

  const seenIds = new Map<number, string>();
  for (const f of d.frames) {
    const prev = seenIds.get(f.id);
    if (prev !== undefined) {
      diags.push(new vscode.Diagnostic(range(lineOf(f.name)), `Duplicate frame ID 0x${f.id.toString(16).toUpperCase()} shared by '${prev}' and '${f.name}'`, vscode.DiagnosticSeverity.Warning));
    } else seenIds.set(f.id, f.name);
    for (const fs of f.signals) {
      const sig = sigByName.get(fs.name);
      if (!sig) {
        diags.push(new vscode.Diagnostic(range(lineOf(fs.name)), `Frame '${f.name}' references undefined signal '${fs.name}'`, vscode.DiagnosticSeverity.Warning));
      } else if (fs.offsetBits + sig.sizeBits > f.sizeBytes * 8) {
        diags.push(new vscode.Diagnostic(range(lineOf(fs.name)), `Signal '${fs.name}' in frame '${f.name}' exceeds ${f.sizeBytes}-byte payload`, vscode.DiagnosticSeverity.Warning));
      }
    }
  }

  const frameNames = new Set(d.frames.map(f => f.name));
  const seenSched = new Set<string>();
  for (const sc of d.schedules) {
    if (seenSched.has(sc.name)) {
      diags.push(new vscode.Diagnostic(range(lineOf(sc.name)), `Duplicate schedule table '${sc.name}'`, vscode.DiagnosticSeverity.Warning));
    } else seenSched.add(sc.name);
    if (!sc.entries.length) {
      diags.push(new vscode.Diagnostic(range(lineOf(sc.name)), `Schedule table '${sc.name}' has no entries`, vscode.DiagnosticSeverity.Information));
    }
    for (const e of sc.entries) {
      if (!frameNames.has(e.command) && !SCHEDULE_COMMANDS.has(e.command)) {
        diags.push(new vscode.Diagnostic(range(lineOf(e.command)), `Schedule '${sc.name}' references unknown frame/command '${e.command}'`, vscode.DiagnosticSeverity.Warning));
      }
    }
  }
  return diags;
}

export function activate(context: vscode.ExtensionContext): void {
  const selector: vscode.DocumentSelector = { language: 'ldf' };
  const ldfDiagnostics = vscode.languages.createDiagnosticCollection('linmap');
  const updateLdf = (doc: vscode.TextDocument) => {
    if (doc.languageId !== 'ldf') return;
    ldfDiagnostics.set(doc.uri, computeLdfDiagnostics(doc.getText()));
  };
  for (const doc of vscode.workspace.textDocuments) updateLdf(doc);
  context.subscriptions.push(
    ldfDiagnostics,
    vscode.workspace.onDidOpenTextDocument(updateLdf),
    vscode.workspace.onDidChangeTextDocument((e) => updateLdf(e.document)),
    vscode.workspace.onDidCloseTextDocument((d) => ldfDiagnostics.delete(d.uri)),
    vscode.languages.registerDocumentSymbolProvider(selector, new LdfSymbolProvider()),
    vscode.languages.registerHoverProvider(selector, new LdfHoverProvider()),
    vscode.window.registerCustomEditorProvider(LdfViewProvider.viewType, new LdfViewProvider(context), {
      webviewOptions: { retainContextWhenHidden: true },
    }),
    vscode.commands.registerCommand('ldf.openAnalyzer', async (uri?: vscode.Uri) => {
      const target = uri ?? vscode.window.activeTextEditor?.document.uri;
      if (target) {
        await vscode.commands.executeCommand('vscode.openWith', target, LdfViewProvider.viewType);
      }
    }),
    vscode.commands.registerCommand('ldf.setBaseline', async () => {
      const uris = await vscode.window.showOpenDialog({ canSelectMany: false, filters: { 'LDF files': ['ldf'] } });
      if (uris && uris[0]) {
        await context.workspaceState.update('ldf.baseline', uris[0].fsPath);
        vscode.window.showInformationMessage('LinMap baseline set: ' + uris[0].fsPath);
      }
    }),
    vscode.commands.registerCommand('ldf.clearBaseline', async () => {
      await context.workspaceState.update('ldf.baseline', undefined);
      vscode.window.showInformationMessage('LinMap baseline cleared.');
    })
  );
}

export function deactivate(): void {}
