# Fantastico Studio themes

Themes for the **Claude desktop app** (`claude/`) and **Google Antigravity** (`antigravity/`), drawn from the games of Fantastico Studio, an indie studio in Rome.

In Claude, each scene follows Claude's work: the mod counts tool calls and finished turns, and each game shows them its own way. In Antigravity, the plugin ships paired Dark and Light UI palettes, custom Prism syntax highlighting, custom Home wallpapers, and animated Chat backdrops.

## Install

### Claude Code

At the prompt of a Claude Code terminal session:

```
/plugin install fantastico-themes --marketplace FantasticoStudio/fantastico-themes
```

Answer `y` to add the marketplace, then press Enter for the user scope. The themes then load in every session you start, the desktop app's included.

From a shell:

```
claude plugin install fantastico-themes --marketplace FantasticoStudio/fantastico-themes
```

In the Claude desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `FantasticoStudio/fantastico-themes`, then Add plugin.

Then type `/fant` in a session of the desktop app and pick a theme from the command menu.

### Google Antigravity

Install the Antigravity theme plugin directly from the `antigravity/` subfolder via the Antigravity CLI:

```
agy plugin install https://github.com/FantasticoStudio/fantastico-themes/tree/main/antigravity
```

Or copy the `antigravity/` folder manually into your global plugins directory:

- **Windows:** `%USERPROFILE%\.gemini\config\plugins\fantastico-themes\`
- **macOS / Linux:** `~/.gemini/config/plugins/fantastico-themes/`

Then open **Settings > Appearance > Preset** (or the **Fantastico Studio Themes** card under **Customizations > Plugins**) and select **Black Paradox**, **What Da Font**, **Green Inferno**, or **Odd Rock Out** (all available in Dark and Light modes).

## What Da Font

The print shop from *What Da Font: Tidy Up the Print Shop*. Cream walls, a navy wainscot, an ochre type case with red compartments, posters printed in red and black. By day the sun comes in through the arched window; by night a lamp lights the shop.

- **Every tool call sets a lead sort** in the composing stick on top of the type case: the tool's initial, mirrored as on real type.
- **Every finished turn prints the stick** as a poster, which hangs on the line with a clothes peg. The line keeps the last four.
- **The XP badge** counts the work: 10 points a sort, 25 a printed poster.
- **Click the bare backdrop** to tidy a sort off the floor.

Your messages are the master's notes on yellow paper; Claude's replies sit on the cream panel of the game's interface.

**Also available for Google Antigravity** (paired Dark and Light modes): official sunlit parchment and lamp-lit walnut palettes with WCAG AA contrast, 1920s print-shop Home wallpapers, and animated typographic specimen Chat backdrops.

## Odd Rock Out

The garden from *Odd Rock Out*: you are locked out, and the spare key is in a fake pebble among five thousand real ones. A low-poly cottage with blue shutters, a heap of pebbles with a rake, rolling hills and a village on the hill. By day a golden afternoon with clouds and Grandma's drone; by night the porch light, stars, fireflies and a pair of eyes in the bush.

- **Every tool call checks a pebble**: it goes on the pile of silent ones, the record of the search. A chalk slate counts them.
- **Every finished turn turns something up** under a rock, and it goes on Grandpa's bench: a penny, a snail, a woodlouse, a fossil, and every fifth time the key.
- **Click the bare backdrop** to spot one of the five hidden gnomes.

Your messages are the kraft labels of Grandma's parcels; Claude's replies sit on the cottage's white wall by day and on the night sky by night.

**Also available for Google Antigravity** (paired Dark and Light modes): official starry porch-light night and golden-afternoon cottage garden palettes with WCAG AA contrast, low-poly garden & pebble-heap Home wallpapers, and animated firefly & key-pebble Chat backdrops.

## Green Inferno

The footage from *Green Inferno*, a horror deduction game about a doomed expedition told through an 80s videotape. The theme keeps the look of the tape (a dithered jungle clearing by a river, where the expedition left a crate and a jerry can by a fallen tree, scanlines and a slow tracking band) and the camcorder's viewfinder, and leaves out everything graphic. Dark only, as the game is.

- **Every tool call examines a point of interest**: a magnifier appears in the footage and the evidence counter goes up, fourteen to a case.
- **Every finished turn records a clip**, which joins the clips in the corner.
- **Click the bare backdrop** to find one of five clues hidden in the shot.

Claude's replies sit in the game's dialog box, with its red bar; your messages are the investigator's pale notes.

**Also available for Google Antigravity** (paired Dark and Light modes): official crimson-sky VHS and archival expedition-dossier palettes with WCAG AA contrast, pixel-art jungle canopy Home wallpapers, and animated 80s camcorder viewfinder Chat backdrops.

## Black Paradox

Space as *Black Paradox* draws it: pixel art over a violet nebula, a pale moon, a blue planet below and purple asteroids. The bounty hunter's gullwing car faces a wave of the Hellraisers' ships, under the game's HUD. Dark only, as space is.

- **While Claude works, the car keeps firing** at the next ship of the wave.
- **Every tool call downs a ship** and the score goes up; when the wave is cleared, the next one flies in.
- **Every finished turn catches one of the seven lieutenants**: their masks fill the bounty row.
- **Click the bare backdrop** to equip a chip from the garage: repair, parry, missile, vampire.

Claude's replies sit on a dark panel with the menu's neon edge; your messages are on the green screen of the garage's monitor.

**Also available for Google Antigravity** (paired Dark and Light modes): official game palette with WCAG AA contrast, pixel-art `PRDX88` Home wallpapers, and animated synthwave grid & starfield Chat backdrops.

## Scratcher Simulator

The back room of an Italian bar from *Scratcher Simulator*, a scratch-card roguelike: salmon panelling, a shelf of bottles, a chequered floor, the payphone and the Calcio '86 calendar, and through the bead curtain the green scratch-card machine. By day the bar is lit; by night it is dim and the machine glows. Fictional tickets and fictional money, as in the game.

- **Every tool call scratches a cell** of the ticket pinned to the wall: cherries, sevens, bells, clovers, stars, diamonds, lemons, coins. Each turn brings a new ticket from the game's families.
- **Every finished turn prints a line** on the machine's receipt, and its green screen moves on through rounds, phases and targets.
- **Click the bare backdrop** to add a lucky charm in its capsule to the shelf: clover, horseshoe, cornicello, dice, ladybug.

Claude's replies sit in the game's black description box; your messages are receipts.

## Two versions of each theme

- **Animated**, the default: the scene always moves, and follows Claude's work. It is drawn again at most once every 3 seconds, and its animations carry on from where they were.
- **Static**: the same scene at one good moment, with nothing that moves. It doesn't follow the work, and clicks do nothing. claude_2's gauge stays as it was when the version came on, with the time of its reading beside it; run the command again to bring it up to date.

The animated version has a cost: a CSS animation, however small, makes the desktop app redraw the whole window at every frame, for about 9% of an RTX 5070 and a CPU core as long as the scene is in view. The static one costs next to nothing, so it suits a laptop on battery.

## claude_2's usage limits

Where claude_2's runs left a reading, every theme shows its limits in its own way: a proof pinned under the lamp in What Da Font, a chalkboard staked by Grandpa's bench in Odd Rock Out, lines of the viewfinder in Green Inferno, the HUD in Black Paradox, an LED board over the back room's doorway in Scratcher Simulator.

- A segmented bar for the 5-hour window and one for the weekly window, with the share used and when each resets. The bars change color from half the window and again from 80%; a spent window's frame blinks in the animated version. A window past its reset shows as empty.
- The reading is the newest `rate_limit_event` that `claude2-run.ps1` (the claude2-monitor mod's script) logged in `%USERPROFILE%\.claude\claude2-runs`, checked every 30 seconds. "AS OF" says when it was taken: use of claude_2 by hand after that run is not in it.
- Without that folder nothing is drawn, and nothing is reported.

## Sound

Each theme has a quiet ambience and short cues for sending, tool calls and the end of a turn. Turn them on with the speaker in the session's title bar.

## Commands

- `/fantastico-what-da-font`, `/fantastico-odd-rock-out`, `/fantastico-green-inferno`, `/fantastico-black-paradox` and `/fantastico-scratcher` pick a theme: type `/fant` and the command menu lists them all. The choice is remembered.
- The same commands ending in `-static`, such as `/fantastico-black-paradox-static`, pick the static version.
- `/fantastico` followed by a word of the name works too, such as `/fantastico odd` or `/fantastico paradox static`; `/fantastico static` is the static version of the theme that is on.
- `/fantastico-off` turns the theme off; `/fantastico` alone lists the themes.
- The commands work while Claude is still answering.

## Where it draws

- **Claude (`claude/`):** Colors, scene, message style and sound draw in the Claude desktop app. The mobile app draws the scene without the style and sound; the terminal and editors draw none of it.
- **Antigravity (`antigravity/`):** Palettes, syntax highlighting, and Home/Chat wallpapers render in the Antigravity App (both Dark and Light modes, with `prefers-reduced-motion` support).
