# How it computes

The calculator works like a basic pocket calculator: it evaluates from left to right, so `2 + 3 × 4 =` gives `20`.

- An operator applies the previous one and shows the running total; two operators in a row keep the last one.
- `=` shows the result: an operator continues from it, a digit starts a new calculation.
- `=` pressed again repeats the last operator and operand on the result: `2 + 3 = =` gives `8`, then `11`.
- `%` after a pending `+` or `-` takes that share of the running total: `200 + 10 % =` gives `220`, and `100 - 20 % =` gives `80`. Otherwise it divides the number by 100: `50 × 10 % =` gives `5`, and `5 %` gives `0,05`.
- `C` clears the number being typed, then the key turns into `AC`, which resets everything.
- Results are rounded to 12 significant digits, and a division by zero shows `Erreur`, as does a result past the largest number the browser computes, about `1,8e+308`, even a share that `%` takes of a huge total. An integer is shown in full only while the engine knows it is exact (up to `2^53 - 1`); past that, or when its integer part fills the 12 digits, so that rounding drops its fraction, a result is shown in exponent notation, such as `1,52415787502e+16`, so a rounded value never looks exact.
- Each operation compares its result with the exact decimal result of its operands, read as they were typed, which [`decimal.ts`](../src/features/calculator/decimal.ts) computes with `bigint`. An exact result that is an integer is that integer, without the float noise: `1234567.1 × 100000 =` gives `123456710000`, not `1,2345671e+11`. So is an exact result with a fraction of at most 15 significant digits, computed from operands that are not rounded ([#188](https://github.com/AIssoufi/calculator/issues/188)): `0.1 × 3 =` gives `0,3`, not `0.30000000000000004`, so `0.1 × 3 = × 100000000 = × 10000 =` gives `300000000000`, not `3e+11`. A result the float rounded is known as such: one whose fraction the float lost, as `9539234.09 × 562942408 =`, exactly `5370039409100288,72`, a quotient that never ends, as `1 ÷ 3`, an exact fraction of more digits than the float keeps, as `1.23456789 × 1.2345678 =`, exactly `1,524157763907942`, and any result computed from them. From `10^11`, a rounded integer is shown in exponent notation, `5,3700394091e+15`. A number put back by « Réutiliser » or a shared link keeps the mark of a rounded number that the history and the link carry with its full value ([#182](https://github.com/AIssoufi/calculator/issues/182)), so that it computes as the keys typed in a row did. Without that mark, a row of the history or a link written before #182 is read from its writing, as it was then: a number in exponent notation is rounded when it is below `2^53` or when its mantissa keeps the 12 digits of the screen, as `1,52415787502e+16` (past `2^53`, `1e+21` stays exact), and so is a full value of more than 15 significant digits that a shared link carries.
- Exact fractions keep the float noise out of sums: `0.1 + 0.2 - 0.3 =` gives `0`, not `5.55111512313e-17`. Any other sum or difference of operands below `10^15`, such as one computed from a rounded operand, first keeps 15 significant digits of its larger operand, which drops the float noise left when close values cancel out. It never drops the whole fraction of a result whose integer part fills the 12 digits, which would then look exact.

The logic lives in a pure, framework-free engine, [`src/features/calculator/engine.ts`](../src/features/calculator/engine.ts): each key press is a function from one state to the next. Next to it, and outside it, [`expression.ts`](../src/features/calculator/expression.ts) follows the same key presses to write the expression shown above the result, and [`format.ts`](../src/features/calculator/format.ts) writes the numbers of the engine in French: a narrow no-break space between thousands, a decimal comma and the minus sign U+2212, as in `−1 250,75`. The Redux slice hands each key press to the engine and to `expression.ts`. [`operationOrder.ts`](../src/features/calculator/operationOrder.ts) computes that expression again, step by step, with the operations of the engine, and with × and ÷ first, for the [explanation of the order of the operations](features/explanation.md).

## Keyboard and screen readers

Every key is a button: Tab reaches it and outlines it, and Enter or Space presses it. The keyboard also works from anywhere on the page, except in a field, which keeps the keys typed in it, and while the sheet of the history is open:

| Keyboard            | Key                                                               |
| ------------------- | ----------------------------------------------------------------- |
| `0` to `9`          | the digit                                                         |
| `.` or `,`          | `,`                                                               |
| `+`, `-`, `*`, `/`  | the operator                                                      |
| `=` or Enter        | `=`, unless a button or link has the focus: Enter then presses it |
| Escape or Backspace | `C`, then `AC`                                                    |
| `%`                 | `%`                                                               |

A key held down on the keyboard shows pressed. A key combined with Ctrl, Cmd or Alt is left to the browser, such as Ctrl and `-` to zoom out. Screen readers announce each change of the result, but not the expression above it, and read the symbol keys by their names, such as "Multiplier". The four operators are toggle buttons: the one that waits for its right operand, lit in magenta on the screen and on its key, reads as pressed (`aria-pressed`) until that operand is typed.

The page has shortcuts of its own, listened to by [`PageShortcuts`](../src/features/shortcuts/PageShortcuts/PageShortcuts.tsx) and matched by `matchPageShortcut` in [`utils.ts`](../src/features/shortcuts/utils.ts), also ignored in a field and for a key held down:

| Keyboard                  | Action                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `H`                       | opens or closes the history, in its panel or its sheet, as the button « Historique » does |
| Ctrl C, or Cmd C on a Mac | copies the result, unless text is selected or a dialog is open: the browser copies then   |
| `?`                       | opens the Settings panel on the list of the shortcuts, unless a dialog is open            |

The result is also a button, « Copier le résultat », right after « Historique » in the order of Tab: a click or Enter on it copies the result. The copied text is the number as a spreadsheet reads it back, `2501,5` for « 2 501,5 », and the toast « Copié » confirms it, with a small cyan burst when the effects play. One listener writes every copy of the app, from the screen, the history or the Share dialog, to the clipboard.

## A double press on a button that closes or opens a screen

A second press never reaches what the screen that has just closed was covering, a key or the link to the repository (#442). [`guardRepeatPresses`](../src/app/App/hooks/useRepeatPressGuard/guardRepeatPresses.ts), which `App` starts once for every page with `useRepeatPressGuard`, ignores a press of the finger, the mouse or the pen when three things are true together: it comes less than 500 ms after the press before it, it falls 24 px from it at most, and the button, the link or the dialog that the press before touched is off the page or hidden.

Nor does a second press ever reach the sheet or the window that the first one has just opened (#459): its backdrop, which would close it at once, or a button that nobody has seen yet. The third condition is then that the press falls in a `<dialog>` that does not contain what the press before touched: an open dialog makes the rest of the page inert, so a press before it that is outside it opened it, or came before it opened. In a sheet already open, the quick presses all count. « Historique » only ever opens its sheet, which loads the first time: a second press that comes before the sheet shows still falls on the button, and must not close it.

The press is judged once, as it starts, since the browser moves the focus before the click, and the answer holds until its click (#446). An ignored press does nothing at all: no click, no focus, no selected text. The focus stays where the closing put it, on « Réglages » after « Fermer », so that a digit typed next goes to the calculation. The key under it does not look pressed either: during the press the root carries `data-press-ignored`, which the `:active` styles of the keys leave out. A finger can still scroll the page.

Nothing shows that a press was ignored, and it does not restart the delay. A key farther away answers at once, several quick presses on the same key all count, and neither the keyboard nor a screen reader is ever concerned. A new screen that closes, or a new `<dialog>`, has nothing to do: the rule lives in one place. Its code is a chunk of its own, loaded after the first render to spare the script budget: it imports nothing that the first page loads, or the build would add one more script to that page.
