import * as assert from "node:assert";
import * as vscode from "vscode";
import {
    createLineNumberDecorations,
    getConfigurationTarget,
    getLineIndexesInRanges,
    type LineNumberSettings,
} from "../extension";

const allLineNumbersVisible: LineNumberSettings = {
    enabled: true,
    showAbsoluteLineNumbers: true,
    showRelativeLineNumbers: true,
    showLineNumbersOnEmptyLine: true,
    separator: "  ",
    opacity: 0.7,
};

suite("Extension Test Suite", () => {
    test("creates one-based end-of-line decorations for every document line", async () => {
        const document = await vscode.workspace.openTextDocument({
            content: "first\nsecond\nthird",
        });
        const decorations = createLineNumberDecorations(
            document,
            1,
            allLineNumbersVisible,
        );

        assert.strictEqual(decorations.length, 3);

        for (const [lineIndex, decoration] of decorations.entries()) {
            const endOfLine = document.lineAt(lineIndex).range.end;

            assert.ok(decoration.range.start.isEqual(endOfLine));
            assert.ok(decoration.range.end.isEqual(endOfLine));
            assert.strictEqual(
                decoration.renderOptions?.after?.contentText,
                ["1  -1", "2  0", "3  +1"][lineIndex],
            );
        }
    });

    test("creates a decoration for an empty document line", async () => {
        const document = await vscode.workspace.openTextDocument({
            content: "",
        });
        const decorations = createLineNumberDecorations(
            document,
            0,
            allLineNumbersVisible,
        );

        assert.strictEqual(decorations.length, 1);
        assert.strictEqual(
            decorations[0].renderOptions?.after?.contentText,
            "1  0",
        );
    });

    test("omits disabled number formats", async () => {
        const document = await vscode.workspace.openTextDocument({
            content: "first\nsecond",
        });

        const decorations = createLineNumberDecorations(document, 0, {
            ...allLineNumbersVisible,
            showAbsoluteLineNumbers: false,
        });

        assert.strictEqual(
            decorations[0].renderOptions?.after?.contentText,
            "0",
        );
        assert.strictEqual(
            decorations[1].renderOptions?.after?.contentText,
            "+1",
        );
    });

    test("omits empty lines when configured", async () => {
        const document = await vscode.workspace.openTextDocument({
            content: "first\n\nthird",
        });

        const decorations = createLineNumberDecorations(document, 0, {
            ...allLineNumbersVisible,
            showLineNumbersOnEmptyLine: false,
        });

        assert.strictEqual(decorations.length, 2);
        assert.strictEqual(
            decorations[1].renderOptions?.after?.contentText,
            "3  +2",
        );
    });

    test("creates no decorations when both number formats are off", async () => {
        const document = await vscode.workspace.openTextDocument({
            content: "first\nsecond",
        });

        const decorations = createLineNumberDecorations(document, 0, {
            ...allLineNumbersVisible,
            showAbsoluteLineNumbers: false,
            showRelativeLineNumbers: false,
        });

        assert.deepStrictEqual(decorations, []);
    });

    test("joins the numbers with the configured separator", async () => {
        const document = await vscode.workspace.openTextDocument({
            content: "first\nsecond",
        });

        const decorations = createLineNumberDecorations(document, 0, {
            ...allLineNumbersVisible,
            separator: " | ",
        });

        assert.strictEqual(
            decorations[1].renderOptions?.after?.contentText,
            "2 | +1",
        );
    });

    test("decorates only the given lines", async () => {
        const document = await vscode.workspace.openTextDocument({
            content: "a\nb\nc\nd\ne",
        });

        const decorations = createLineNumberDecorations(
            document,
            0,
            allLineNumbersVisible,
            [1, 3],
        );

        assert.deepStrictEqual(
            decorations.map(
                (decoration) => decoration.renderOptions?.after?.contentText,
            ),
            ["2  +1", "4  +3"],
        );
    });

    test("widens visible ranges by the overscan and clamps to the document", () => {
        assert.deepStrictEqual(
            getLineIndexesInRanges(10, [new vscode.Range(1, 0, 2, 0)], 2),
            [0, 1, 2, 3, 4],
        );
        assert.deepStrictEqual(
            getLineIndexesInRanges(10, [new vscode.Range(8, 0, 9, 0)], 5),
            [3, 4, 5, 6, 7, 8, 9],
        );
    });

    test("merges overlapping visible ranges in order", () => {
        assert.deepStrictEqual(
            getLineIndexesInRanges(20, [
                new vscode.Range(10, 0, 11, 0),
                new vscode.Range(2, 0, 3, 0),
                new vscode.Range(3, 0, 4, 0),
            ]),
            [2, 3, 4, 10, 11],
        );
    });

    test("writes settings where they take effect", () => {
        assert.strictEqual(
            getConfigurationTarget({}),
            vscode.ConfigurationTarget.Global,
        );
        assert.strictEqual(
            getConfigurationTarget(undefined),
            vscode.ConfigurationTarget.Global,
        );
        assert.strictEqual(
            getConfigurationTarget({ workspaceValue: false }),
            vscode.ConfigurationTarget.Workspace,
        );
    });
});
