import * as vscode from "vscode";

export type LineNumberSettings = {
    enabled: boolean;
    showAbsoluteLineNumbers: boolean;
    showRelativeLineNumbers: boolean;
    showLineNumbersOnEmptyLine: boolean;
    separator: string;
    opacity: number;
};

type BooleanLineNumberSetting = {
    [Key in keyof LineNumberSettings]: LineNumberSettings[Key] extends boolean
        ? Key
        : never;
}[keyof LineNumberSettings];

/**
 * Lines decorated above and below the visible area, so that scrolling does not
 * reveal undecorated lines before the next refresh lands.
 */
const OVERSCAN_LINE_COUNT = 50;

const DEFAULT_SETTINGS: LineNumberSettings = {
    enabled: true,
    showAbsoluteLineNumbers: true,
    showRelativeLineNumbers: true,
    showLineNumbersOnEmptyLine: true,
    separator: "  ",
    opacity: 0.7,
};

function getLineNumberSettings(): LineNumberSettings {
    const settings = vscode.workspace.getConfiguration("moreLineNumbers");

    return {
        enabled: settings.get("enabled", DEFAULT_SETTINGS.enabled),
        showAbsoluteLineNumbers: settings.get(
            "showAbsoluteLineNumbers",
            DEFAULT_SETTINGS.showAbsoluteLineNumbers,
        ),
        showRelativeLineNumbers: settings.get(
            "showRelativeLineNumbers",
            DEFAULT_SETTINGS.showRelativeLineNumbers,
        ),
        showLineNumbersOnEmptyLine: settings.get(
            "showLineNumbersOnEmptyLine",
            DEFAULT_SETTINGS.showLineNumbersOnEmptyLine,
        ),
        separator: settings.get("separator", DEFAULT_SETTINGS.separator),
        opacity: clampOpacity(
            settings.get("opacity", DEFAULT_SETTINGS.opacity),
        ),
    };
}

function clampOpacity(opacity: number) {
    return Number.isFinite(opacity)
        ? Math.min(1, Math.max(0, opacity))
        : DEFAULT_SETTINGS.opacity;
}

/**
 * Picks the settings scope a command should write to so that the change takes
 * effect: a workspace value overrides the user value, so writing the user
 * value while a workspace value exists would do nothing visible.
 */
export function getConfigurationTarget(
    inspection: { workspaceValue?: unknown } | undefined,
): vscode.ConfigurationTarget {
    return inspection?.workspaceValue === undefined
        ? vscode.ConfigurationTarget.Global
        : vscode.ConfigurationTarget.Workspace;
}

function updateLineNumberSetting(
    setting: BooleanLineNumberSetting,
    value: boolean,
) {
    const configuration = vscode.workspace.getConfiguration("moreLineNumbers");

    return configuration.update(
        setting,
        value,
        getConfigurationTarget(configuration.inspect(setting)),
    );
}

function toggleLineNumberSetting(setting: BooleanLineNumberSetting) {
    return updateLineNumberSetting(setting, !getLineNumberSettings()[setting]);
}

/**
 * Returns the indexes of the lines covered by `ranges`, widened by `overscan`
 * lines on each side, in ascending order and without duplicates.
 */
export function getLineIndexesInRanges(
    lineCount: number,
    ranges: readonly vscode.Range[],
    overscan = 0,
): number[] {
    const lineIndexes = new Set<number>();

    for (const range of ranges) {
        const first = Math.max(0, range.start.line - overscan);
        const last = Math.min(lineCount - 1, range.end.line + overscan);

        for (let lineIndex = first; lineIndex <= last; lineIndex++) {
            lineIndexes.add(lineIndex);
        }
    }

    return [...lineIndexes].sort((a, b) => a - b);
}

/**
 * Builds the end-of-line annotations for `document`. Pass `lineIndexes` to
 * limit the work to those lines (for example the editor's visible lines);
 * without it every line of the document is annotated.
 */
export function createLineNumberDecorations(
    document: vscode.TextDocument,
    activeLineNumber: number,
    settings: LineNumberSettings,
    lineIndexes: readonly number[] = Array.from(
        { length: document.lineCount },
        (_, index) => index,
    ),
): vscode.DecorationOptions[] {
    if (
        !settings.showAbsoluteLineNumbers &&
        !settings.showRelativeLineNumbers
    ) {
        return [];
    }

    return lineIndexes
        .map((lineIndex) => document.lineAt(lineIndex))
        .filter((line) => {
            return settings.showLineNumbersOnEmptyLine || line.text.length > 0;
        })
        .map((line) => {
            const endOfLine = line.range.end;
            const hasText = line.text.length > 0;
            const absoluteLineNumber = settings.showAbsoluteLineNumbers
                ? String(line.lineNumber + 1)
                : "";
            const relativeLineNumber = settings.showRelativeLineNumbers
                ? formatRelativeLineNumber(line.lineNumber - activeLineNumber)
                : "";

            return {
                range: new vscode.Range(endOfLine, endOfLine),
                renderOptions: {
                    after: {
                        contentText: [absoluteLineNumber, relativeLineNumber]
                            .filter(Boolean)
                            .join(settings.separator),
                        margin: hasText ? undefined : "0",
                    },
                },
            };
        });
}

function formatRelativeLineNumber(relativeLineNumber: number) {
    return relativeLineNumber > 0
        ? `+${relativeLineNumber}`
        : String(relativeLineNumber);
}

function createDecorationType(opacity: number) {
    return vscode.window.createTextEditorDecorationType({
        opacity: String(opacity),
        after: {
            color: new vscode.ThemeColor("moreLineNumbers.foreground"),
            margin: "0 0 0 1ch",
        },
    });
}

export function activate(context: vscode.ExtensionContext) {
    let decorationOpacity = getLineNumberSettings().opacity;
    let decorationType = createDecorationType(decorationOpacity);

    context.subscriptions.push({ dispose: () => decorationType.dispose() });

    function refreshEditor(editor: vscode.TextEditor) {
        const settings = getLineNumberSettings();

        if (!settings.enabled) {
            editor.setDecorations(decorationType, []);
            return;
        }

        editor.setDecorations(
            decorationType,
            createLineNumberDecorations(
                editor.document,
                editor.selection.active.line,
                settings,
                getLineIndexesInRanges(
                    editor.document.lineCount,
                    editor.visibleRanges,
                    OVERSCAN_LINE_COUNT,
                ),
            ),
        );
    }

    function refreshVisibleEditors() {
        for (const editor of vscode.window.visibleTextEditors) {
            refreshEditor(editor);
        }
    }

    function applyConfiguration() {
        const { enabled, opacity } = getLineNumberSettings();

        void vscode.commands.executeCommand(
            "setContext",
            "moreLineNumbers.isEnabled",
            enabled,
        );

        if (opacity !== decorationOpacity) {
            // Disposing the old type also clears its decorations everywhere.
            decorationType.dispose();
            decorationOpacity = opacity;
            decorationType = createDecorationType(opacity);
        }

        refreshVisibleEditors();
    }

    context.subscriptions.push(
        vscode.commands.registerCommand("moreLineNumbers.enable", () => {
            return updateLineNumberSetting("enabled", true);
        }),
        vscode.commands.registerCommand("moreLineNumbers.disable", () => {
            return updateLineNumberSetting("enabled", false);
        }),
        vscode.commands.registerCommand(
            "moreLineNumbers.toggleAbsoluteLineNumbers",
            () => toggleLineNumberSetting("showAbsoluteLineNumbers"),
        ),
        vscode.commands.registerCommand(
            "moreLineNumbers.toggleRelativeLineNumbers",
            () => toggleLineNumberSetting("showRelativeLineNumbers"),
        ),
        vscode.window.onDidChangeVisibleTextEditors(refreshVisibleEditors),
        vscode.window.onDidChangeTextEditorVisibleRanges(({ textEditor }) => {
            refreshEditor(textEditor);
        }),
        vscode.window.onDidChangeTextEditorSelection(({ textEditor }) => {
            refreshEditor(textEditor);
        }),
        vscode.workspace.onDidChangeTextDocument(({ document }) => {
            for (const editor of vscode.window.visibleTextEditors) {
                if (editor.document === document) {
                    refreshEditor(editor);
                }
            }
        }),
        vscode.workspace.onDidChangeConfiguration((event) => {
            if (event.affectsConfiguration("moreLineNumbers")) {
                applyConfiguration();
            }
        }),
    );

    applyConfiguration();
}
