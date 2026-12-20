# More Line Numbers

Shows each line's number at the end of the line, next to the code, in faint text:

- its **absolute** line number, and
- its **relative** distance from the cursor (`-2`, `0`, `+3`), useful for jumps and motions that count lines.

```text
function greet(name) {       12  -1
    return `Hello ${name}`;  13  0
}                            14  +1
```

Annotations follow the cursor in every visible editor, including split editors, and only the lines on screen are computed, so large files stay fast.

## Commands

| Command | What it does |
| --- | --- |
| More Line Numbers: Enable | Turns the annotations on. |
| More Line Numbers: Disable | Turns the annotations off. |
| More Line Numbers: Toggle Absolute Line Numbers | Shows or hides absolute numbers. |
| More Line Numbers: Toggle Relative Line Numbers | Shows or hides relative numbers. |

The commands change your user settings, or your workspace settings when the workspace already sets that option, so they always take effect.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `moreLineNumbers.enabled` | `true` | Show end-of-line number annotations. |
| `moreLineNumbers.showAbsoluteLineNumbers` | `true` | Show each line's absolute number. |
| `moreLineNumbers.showRelativeLineNumbers` | `true` | Show each line's distance from the cursor. |
| `moreLineNumbers.showLineNumbersOnEmptyLine` | `true` | Show annotations on empty lines. |
| `moreLineNumbers.separator` | two spaces | Text between the absolute and relative numbers. |
| `moreLineNumbers.opacity` | `0.7` | Opacity of the annotations, from `0` to `1`. |

## Colors

The annotation color is the theme color `moreLineNumbers.foreground`, which defaults to the CodeLens color. To change it:

```jsonc
"workbench.colorCustomizations": {
    "moreLineNumbers.foreground": "#888888"
}
```

## Development

```sh
pnpm install
pnpm run compile   # type-check, lint, build
pnpm test          # runs the tests in a VS Code test host
```

Linting and formatting use [Biome](https://biomejs.dev): `pnpm run lint` and `pnpm run format`.
