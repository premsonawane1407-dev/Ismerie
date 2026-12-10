import { after, clip, curtain, expr, house, move, par, put, reset, say, seq, settle, show, sound, spot, take, tidy, view, wait } from './script'

/**
 * "The Librarian Welcomes a Visitor": the example scene from the brief, played with the one puppet. The visitor is you, in the house.
 * The curtain rises, she notices you, waves, bows, walks to the reading table, shows you the oldest folio and sets it down again,
 * then takes her leave. The times below are not written anywhere: each move lasts as long as the move does, and `seq` / `par` add
 * them up.
 */
export const WELCOME = show(
  'welcome',
  'The Librarian Welcomes a Visitor',
  'The curtain rises. She notices you, waves, bows, and shows you the oldest book in the house.',
  seq(
    // the house is dark, the curtain is drawn, the books are on their tables, and she hangs at rest
    par(reset(), tidy(), curtain(1), house(0), spot(0), view(false), expr('gentleSmile')),
    wait(0.5),

    // 1. the stage introduction: a chime, the house lights come up a little, and then the curtain rises
    par(sound('chime'), say('The Librarian Welcomes a Visitor', 2.6), house(0.35, 2.2)),
    par(sound('swish'), curtain(0, 3), house(1, 3), spot(1, 3)),

    // 2. recognition: her head turns to the house
    par(expr('curious'), move({ headTurn: -0.35, headTilt: 0.06 }, 1), say('Oh! A visitor.', 2.2)),

    // 3. the greeting
    par(clip('wave'), after(0.5, expr('delight')), after(0.7, say('Welcome to the library.', 3.2))),
    par(settle(0.8), expr('gentleSmile')),
    par(clip('bow'), after(0.4, say('Please, make yourself at home.', 3))),
    settle(0.6),

    // 4. she walks to the reading table and takes the oldest folio
    par(clip('strollR'), say('Come. Let me show you something.', 2.8)),
    par(expr('focusedReading'), say('Our oldest folio.', 2), take(2.4)),

    // 5. she shows it to you
    par(sound('page'), move({ handR: 0.13 }, 1.6), say('Handle it gently. It has seen three centuries.', 3.4)),
    wait(0.5),
    // she lowers it back to where it came from, waits for it to be still, and sets it down
    move({ handR: -0.1, x: -0.16 }, 1.5),
    wait(0.5),
    par(put(), sound('thud'), expr('delight'), say('There. Safe again.', 2)),
    par(settle(0.8), expr('gentleSmile')),

    // 6. the leave-taking
    par(clip('bow'), after(0.3, say('Thank you for visiting.', 3))),
    par(clip('strollL'), say('Do come again.', 3)),

    // 7. the curtain call: the curtain falls, the lights sink, and then it all comes back up
    par(sound('swish'), curtain(1, 3), house(0.35, 3), spot(0.25, 3)),
    wait(1),
    par(sound('chime'), say('The End', 2.2)),
    par(sound('swish'), curtain(0, 3), house(1, 3), spot(1, 3)),
  ),
)
