Run with Node 22 or newer from the published site directory.

    node --experimental-default-type=module burgerchess-tests/rules.mjs
    node --experimental-default-type=module burgerchess-tests/bots.mjs

The rules suite exercises pinned pieces, castling, en passant, all promotions,
checkmate, stalemate, repetition, 50/75-move rules, dead material, a frozen
pawn wall, rating boundaries and analysis classification. The bot suite tests
legal move selection and complexity bounds. Browser smoke tests were also run
against desktop and touch-sized Chromium, including eight engine opponents,
all four clocks, local play, saved-game review and settings persistence.
