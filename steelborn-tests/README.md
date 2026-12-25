# STEELBORN 1.0 · KNIGHT

Serve the site over HTTP. Open /steelborn.html. Run the deterministic combat checks from the root with `node steelborn-tests/duel.mjs`. The last bot smoke test varies with its random choices.

## Provisional tuning

- One untimed round, 1000 HP, first knockout wins. Simultaneous basic clashes take priority. Other simultaneous lethal contacts resolve in player order.
- Coordinates use the same length unit horizontally and vertically. A unit is 40 internal pixels on a 480 × 270 canvas. Centers span 10.4 units. Bodies push apart to 0.56 units when they overlap vertically. A melee attack tests forward center distance and less than 0.94 units of vertical separation. A projectile tests its half-width against a body half-width of 0.24 units.
- Fixed steps at 600 Hz. Hitstop pauses simulation time including cooldowns and input timers. All animation phases use simulation time. Facing tracks the opponent until an attack or dash starts.
- Regular hitstun scales by max(0.25, 1 − 0.08 × (hits − 1)). Guard break and parry always use 0.5 s. A broken guard absorbs the launch but retains horizontal knockback. Push velocity falls linearly over 160 ms. Same-weight clashes lock both fighters for 150 ms.
- Damage and speed are sampled at attack start, including for spawned projectiles. Defense is sampled on contact. Internal damage retains fractions. HUD health rounds up. Cooldowns start on input acceptance and run through the half-second Awakening windup.
- Training restores HP after 1.5 s without damage. Charge fills P1's Ultimate. Reset clears cooldowns, recenters both characters and starts P1 fully charged. Guard holds a steady block, Spar uses predictable heavy attacks at close range and Duel uses the same AI as Play vs Bot.
- Keyboard defaults and alternate P2 keys live in controls.mjs. HUD styles are in style.css and app.mjs. New fighters supply data in data.mjs, a renderer and control mappings. The prototype UI currently presents only KNIGHT.

## Artwork and audio

KNIGHT artwork provided by BurgerBlox. The menu and game card use the original portrait. The fighting sprite combines the face from the reference with animated pixel armor, articulated limbs, cape and weapon. The bridge scene is procedural. Original game music and effects generated with OpenAI Sound. Cinzel distributed under the SIL Open Font License in steelborn/OFL.txt.
