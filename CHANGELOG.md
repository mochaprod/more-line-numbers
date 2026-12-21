# Change Log

All notable changes to the "More Line Numbers" extension are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/).

## [0.1.0] - 2026-12-21

### Added

- End-of-line absolute and relative line numbers.
- Commands to enable, disable and toggle each kind of number.
- Settings for empty lines, the separator and opacity.
- The `moreLineNumbers.foreground` theme color.

### Fixed

- Only the visible lines are computed, instead of the whole file on every cursor move.
- Every visible editor, including split editors, now updates, not only the focused one.
- The enable, disable and toggle commands now work when the workspace overrides the user setting.
