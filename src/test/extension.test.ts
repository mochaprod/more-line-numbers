import * as assert from "node:assert";
import * as vscode from "vscode";
import { createLineNumberDecorations } from "../extension";

const allLineNumbersVisible = {
    enabled: true,
    showAbsoluteLineNumbers: true,
    showRelativeLineNumbers: true,
    showLineNumbersOnEmptyLine: true,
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
            enabled: true,
            showAbsoluteLineNumbers: false,
            showRelativeLineNumbers: true,
            showLineNumbersOnEmptyLine: true,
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
});
