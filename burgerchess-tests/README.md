Run with Node 22 or newer from the published site directory.

    node --experimental-default-type=module burgerchess-tests/rules.mjs
    node --experimental-default-type=module burgerchess-tests/bots.mjs

The rules suite exercises pinned pieces, castling, en passant, all promotions,
checkmate, stalemate, repetition, 50/75-move rules, dead material, a frozen
pawn wall, rating boundaries and analysis classification. The bot suite tests
legal move selection and complexity bounds. Browser smoke tests were also run
against desktop and touch-sized Chromium, including eight engine opponents,
all four clocks, local play, saved-game review and settings persistence.

## Exploratory strength benchmark

    node burgerchess-tests/strength.mjs

This runs the bundled engine on eight opening positions at shallow depth.
It samples the custom policies and tests the engine's strength limiter.
It is a smoke benchmark only. Its centipawn losses do not establish Elo,
and positions missing from the shallow reference search are omitted.
A larger, independent match study is needed for rating calibration.
