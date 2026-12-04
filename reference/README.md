# Reference recordings and screenshots

A safety net for the code cleanup (December 2026): what the game sounds and looks like today, so any change to a sound or a screen is caught.

- `sounds/`: every sound the game makes, as an audio file, plus 30 seconds of the ambient music. Open any `.wav` to hear it. Rendered straight from the game's own sound code with fixed randomness, so each one comes out the same every time.
- `screens/`: 24 screenshots of every main screen and overlay (phone size, plus a few sideways and Larger text views), with a fixed date and fixed pieces.

`npm test` checks both (the `sounds` and `screens` suites). A sound fails if it changes at all; a screen fails if more than 0.1% of it changes. When a screen check fails, the new look is saved next to the reference as `<name>.now.png` to compare by eye.

When a sound or screen was changed on purpose, record the references again and commit them with the change:

    npm run refs:update

Only sounds (or only screens): `UPDATE=1 node tests/sounds.mjs` (or `tests/screens.mjs`). Some screens only: `ONLY=map,craft node tests/screens.mjs`.
