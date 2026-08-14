import * as vscode from "vscode";

type LineNumberSettings = {
    enabled: boolean;
    showAbsoluteLineNumbers: boolean;
    showRelativeLineNumbers: boolean;
    showLineNumbersOnEmptyLine: boolean;
};

type ToggleableLineNumberSetting =
    | "showAbsoluteLineNumbers"
    | "showRelativeLineNumbers";

function getLineNumberSettings(): LineNumberSettings {
    const settings = vscode.workspace.getConfiguration("lineNumbersExtended");

    return {
        enabled: settings.get("enabled", true),
        showAbsoluteLineNumbers: settings.get("showAbsoluteLineNumbers", true),
        showRelativeLineNumbers: settings.get("showRelativeLineNumbers", true),
        showLineNumbersOnEmptyLine: settings.get(
            "showLineNumbersOnEmptyLine",
            true,
        ),
    };
}

function updateGlobalLineNumberSetting(
    setting: keyof LineNumberSettings,
    value: boolean,
) {
    return vscode.workspace
        .getConfiguration("lineNumbersExtended")
        .update(setting, value, vscode.ConfigurationTarget.Global);
}

function toggleGlobalLineNumberSetting(setting: ToggleableLineNumberSetting) {
    const configuration = vscode.workspace.getConfiguration(
        "lineNumbersExtended",
    );
    const globalValue =
        configuration.inspect<boolean>(setting)?.globalValue ?? true;

    return configuration.update(
        setting,
        !globalValue,
        vscode.ConfigurationTarget.Global,
    );
}

export function createLineNumberDecorations(
    document: vscode.TextDocument,
    activeLineNumber: number,
    settings: LineNumberSettings,
): vscode.DecorationOptions[] {
    return Array.from(
        { length: document.lineCount },
        (_, lineIndex) => lineIndex,
    )
        .filter((lineIndex) => {
            return (
                settings.showLineNumbersOnEmptyLine ||
                document.lineAt(lineIndex).text.length > 0
            );
        })
        .map((lineIndex) => {
            const line = document.lineAt(lineIndex);
            const endOfLine = line.range.end;
            const hasText = line.text.length > 0;
            const absoluteLineNumber = settings.showAbsoluteLineNumbers
                ? String(lineIndex + 1)
                : "";
            const relativeLineNumber = settings.showRelativeLineNumbers
                ? formatRelativeLineNumber(lineIndex - activeLineNumber)
                : "";

            return {
                range: new vscode.Range(endOfLine, endOfLine),
                renderOptions: {
                    after: {
                        contentText: [absoluteLineNumber, relativeLineNumber]
                            .filter(Boolean)
                            .join("  "),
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

export function activate(context: vscode.ExtensionContext) {
    const lineNumberDecorationType =
        vscode.window.createTextEditorDecorationType({
            opacity: "0.7",
            after: {
                color: new vscode.ThemeColor("editorCodeLens.foreground"),
                margin: "0 0 0 1ch",
            },
        });

    function refreshLineNumberDecorations(
        editor: vscode.TextEditor | undefined,
    ) {
        if (!editor) {
            return;
        }

        const settings = getLineNumberSettings();

        if (!settings.enabled) {
            editor.setDecorations(lineNumberDecorationType, []);
            return;
        }

        editor.setDecorations(
            lineNumberDecorationType,
            createLineNumberDecorations(
                editor.document,
                editor.selection.active.line,
                settings,
            ),
        );
    }

    function updateEnabledContext() {
        return vscode.commands.executeCommand(
            "setContext",
            "lineNumbersExtended.isEnabled",
            getLineNumberSettings().enabled,
        );
    }

    context.subscriptions.push(
        lineNumberDecorationType,
        vscode.commands.registerCommand("lineNumbersExtended.enable", () => {
            return updateGlobalLineNumberSetting("enabled", true);
        }),
        vscode.commands.registerCommand("lineNumbersExtended.disable", () => {
            return updateGlobalLineNumberSetting("enabled", false);
        }),
        vscode.commands.registerCommand(
            "lineNumbersExtended.toggleAbsoluteLineNumbers",
            () => toggleGlobalLineNumberSetting("showAbsoluteLineNumbers"),
        ),
        vscode.commands.registerCommand(
            "lineNumbersExtended.toggleRelativeLineNumbers",
            () => toggleGlobalLineNumberSetting("showRelativeLineNumbers"),
        ),
        vscode.window.onDidChangeActiveTextEditor(refreshLineNumberDecorations),
        vscode.workspace.onDidChangeTextDocument(({ document }) => {
            const activeEditor = vscode.window.activeTextEditor;

            if (activeEditor?.document === document) {
                refreshLineNumberDecorations(activeEditor);
            }
        }),
        vscode.window.onDidChangeTextEditorSelection(({ textEditor }) => {
            if (textEditor === vscode.window.activeTextEditor) {
                refreshLineNumberDecorations(textEditor);
            }
        }),
        vscode.workspace.onDidChangeConfiguration((event) => {
            if (event.affectsConfiguration("lineNumbersExtended")) {
                void updateEnabledContext();
                refreshLineNumberDecorations(vscode.window.activeTextEditor);
            }
        }),
    );

    void updateEnabledContext();
    refreshLineNumberDecorations(vscode.window.activeTextEditor);
}
