# Stackr design system

Stackr is styled with Tailwind CSS 4 and a small design system on top of it. The goal is that you can build any new screen with normal Tailwind classes plus a handful of named pieces, without writing CSS and without picking colours, sizes or shadows by hand. Everything here works the same in the light and the dark theme.

The styles live in `src/styles`, and `src/styles.css` only imports them in order.

| File | What it holds |
| --- | --- |
| `fonts.css` | Proxima Nova, loaded from `public/fonts` |
| `tokens.css` | Colours, type scale, radius, shadows and blur. Each one becomes a Tailwind class |
| `themes.css` | The light and dark values behind the theme colours |
| `base.css` | Page defaults such as the body colour and the focus ring |
| `components.css` | The named pieces: glass, card, panel, buttons, chips, tones, icon tiles, fields and choices |

## How to think about it

There are three layers. Tokens are the raw values, like the brand green or the card radius, and you use them through ordinary Tailwind classes such as `bg-brand`, `text-title` or `rounded-card`. Components are named utilities for the pieces we repeat, like `card` or `btn-primary`. Layout stays plain Tailwind, so spacing, flex, grid and breakpoints are written as usual next to the component classes.

A typical block reads like this.

```html
<section class="card flex flex-col gap-4">
  <span class="icon-tile icon-tile-lg tone-grape">...</span>
  <h2 class="text-heading">Estratega</h2>
  <p class="text-sm text-ink-muted">Para quem quer investir a longo prazo.</p>
  <button class="btn-primary self-start">Começar</button>
</section>
```

Modifiers such as `btn-sm` or `icon-tile-lg` work through CSS variables, so their order in the class list never matters.

## Colours

Never write a grey, white or black by hand. Use the theme colours, which switch on their own between light and dark.

| Class | Use it for |
| --- | --- |
| `bg-surface` | The page background |
| `bg-surface-muted` | A quiet filled area inside a card |
| `bg-glass`, `bg-glass-strong` | See-through fills, the strong one for hover |
| `text-ink` | Main text |
| `text-ink-muted` | Labels, details and secondary text |
| `text-ink-faint` | Hints and disabled text |
| `border-line`, `border-line-strong` | Dividers and outlines |
| `border-glass-border` | The bright rim of a glass surface |

The palette is the logo green plus three supporting colours. Use the plain colour for fills, like `bg-brand` or `bg-grape/15`, and the `-strong` version for text or icons on a tinted background, because it is darker in light mode and brighter in dark mode so it always stays readable.

| Colour | Fill | Text on a tint | Meaning |
| --- | --- | --- | --- |
| Green | `bg-brand` | `text-brand-strong` | Brand, main actions, selection, Foundation |
| Grape | `bg-grape` | `text-grape-strong` | XP, Strategist |
| Tangerine | `bg-tangerine` | `text-tangerine-strong` | Streaks, risk, errors, Arena |
| Sun | `bg-sun` | `text-sun-strong` | Stacks and rewards |
| Cherry | `bg-cherry` | `text-cherry-strong` | Something that needs attention, such as an unpaid bill or one paid above its plan |

Cherry is a warning colour, not part of the brand. Keep it for those warnings, never for decoration, icon tiles or tones.

`text-on-brand` is the near black used on top of a green fill. `layer-mid` and `layer-low` are the darker greens of the lower layers of Tostão, and `on-dark` is the light text of shared pictures. They stay the same in both themes.

## Tones

A tone is a soft tinted background with matching strong text, which is what icon tiles, chips and highlighted cards need. Use `tone-brand`, `tone-grape`, `tone-tangerine`, `tone-sun` or `tone-neutral`. When the tone comes from data, use the maps in `src/components/tones.ts`, `TONE_CLASSES` to turn a tone name into its class, `TRACK_TONES` to get the colour of a track and `BUDGET_GROUP_TONES` for the budget groups, needs in grape, wants in tangerine and savings in brand green. `paymentColours` gives the bar and text colour for how much of a bill is paid. It starts in cherry at 0%, reaches tangerine at 10%, blends gradually towards sun, turns green only from 95%, and goes back to cherry when more than the plan was paid. It blends the theme tokens with `color-mix`, so it works in both themes. Write the class out in full rather than building it from a string, because Tailwind only ships classes it can find in the source.

## Type

Each step of the type scale sets size, line height, letter spacing and weight together, so a heading is one class.

| Class | Size | Use it for |
| --- | --- | --- |
| `text-display` | 60px, extra bold | The main heading of a landing style page |
| `text-title` | 36px, extra bold | Page and section headings |
| `text-heading` | 24px, extra bold | Card headings and big values |
| `text-subheading` | 18px, bold | Small headings inside a card |
| `text-lead` | 18px | The intro paragraph under a heading |
| `text-label` | 14px | Form labels |

Big headings step down on phones, for example `text-title sm:text-display`. Body text uses the normal Tailwind sizes like `text-sm`. Numbers and money always add `tabular-nums` so digits line up, and amounts sit on the right in a list.

## Shapes and depth

Use `rounded-tile` for icon tiles, `rounded-field` for inputs and answers, `rounded-card` for cards and `rounded-panel` for large sections. Shadows are limited to `shadow-glass`, which already comes with every glass piece, and `shadow-glow`, the green glow under the main button. Do not add other shadows or gradients.

## Glass

The surface style is liquid glass. The `AppBackdrop` component paints soft blurred orbs of colour behind every page, and content floats above them on see-through surfaces that blur and saturate what is behind, with a thin bright rim and a light catching the top edge. Glass only reads as glass with colour behind it, so avoid solid full width blocks.

Colour themes come in three levels. Level 1 is the free default and level 2 themes recolour the orbs, and both stand still. Level 3 themes also make the orbs move: `AppBackdrop` sets `data-animated` when the theme in use is animated, and each orb then drifts along a slow loop with `animate-orb-drift` and fades into the colour of the next orb with `animate-orb-shift`, through `group-data-animated:motion-safe:`. A different negative delay per orb keeps them out of step, and both animations only move transform and opacity, so the blurred orbs are painted once. People who ask for less motion always get still orbs. The orbs take their colours from `bg-orb-1` to `bg-orb-4`, which point at `--orb-1` to `--orb-4` in `themes.css`. A colour theme bought in the shop puts `data-colour-theme` on `<html>` through `useColourTheme`, and its block in `themes.css` swaps the four orbs for other colours from the brand palette. Themes never bring in colours of their own and never touch the brand green, so buttons and selected states look the same in every theme, and the orb opacity keeps them right in light and dark. A new theme needs an entry in `COLOUR_THEMES` in `src/lib/shop.ts` with its level and a matching block in `themes.css`, which a test checks.

| Class | What it is |
| --- | --- |
| `glass` | Any floating glass surface, such as the navbar pill |
| `glass-tint` | Glass without its own fill, to pair with a `bg-*` tint |
| `card` | A rounded glass block with padding, the default container |
| `card-tint` | The same block with no fill, for example `card-tint bg-brand/12` or `card-tint tone-grape` |
| `panel` | A large rounded tinted section with generous padding, for example `panel bg-grape/15` |

## Buttons

| Class | Use it for |
| --- | --- |
| `btn-primary` | The one main action on a screen, green with dark text |
| `btn-secondary` | Any other action, an outlined glass pill |
| `btn-ghost` | Quiet text actions such as navigation links |
| `btn-danger` | The confirm button of a destructive action, inside the confirm dialog |
| `btn-sm` | The smaller size, added next to any of the above |
| `btn-icon` | A round button that only holds an icon, used with `btn-secondary` or `btn-primary`. It has no padding whatever size class comes with it |
| `btn-toggle` | Added to `btn-secondary` for an option that turns green while `aria-pressed` is true |

Buttons already handle hover, press and disabled states. To hide a button on small screens use `max-sm:hidden` instead of `hidden sm:inline-flex`, so the button keeps its own display value.

## Small pieces

`chip` is a pill label and always takes a tone, like `chip tone-brand`. `icon-tile` is the square that holds an icon and also takes a tone, with `icon-tile-sm`, `icon-tile-lg`, `icon-tile-xl` and `icon-tile-2xl` for other sizes. The largest one is for a profile picture next to a display heading, like the greeting on the dashboard, where `UserAvatar` takes `size="large"`. List rows use the `StatRow` component, which already combines an icon tile, a title, a muted detail and a right aligned value. A row that stands for a chart series fills its `leading` slot with the series colour instead of an icon, so the list and the chart read as one. Its `trailing` slot, after the value, holds a status chip or a small action that belongs to the row, such as a small remove button.

`LessonBadges` sits under the heading of every screen inside the app that puts lessons into practice, such as the budget and the simulator. It lists the badges of the lessons behind that screen from `LESSON_BADGES` in `src/lib/badges.ts`. A badge the user has earned shows its own icon in its tone from `BADGE_ICONS` and `BADGE_TONES`, and one still to earn shows a lock in `tone-neutral` with the lesson that earns it. The locked state lives in `data-locked` on the row, so the text mutes itself with `group-data-locked:`. To give a new screen its badges, add the screen to the badges it belongs to and render `<LessonBadges screen="..." />`.

`BadgeList` draws those badges, and the profile uses it on its own to show all of them.

Everything that asks questions uses `QuestionRunner`, which shows one question at a time and corrects it straight away. The quizzes, the practical cases and the final challenge only decide what happens with the answers. `RewardChips` shows the XP and Stacks that were earned, XP in grape and Stacks in sun, and draws nothing when both are zero. `NextStepCard` is always the first card on the dashboard and holds its only `btn-primary`. News such as a new badge goes through `ProgressNotices`, a `popover` at the top right that closes on its own.

The modules on the Learn page sit in a grid of `ModuleCard`s, three across on wide screens. A closed card only shows the module number, the name, a progress bar with the lessons done and, while locked, a `chip tone-neutral` with the price. Its title is a button whose `after:` layer stretches over the whole card, so the card is pressed anywhere. The open card takes `data-expanded`, spans the full row with `data-expanded:col-span-full`, and `grid-flow-row-dense` on the grid moves the other cards around it so no holes are left. The chevron turns through `group-aria-expanded/toggle:`. Only one card is open at a time, and where the browser supports it a view transition makes the card grow across the row instead of jumping.

The shop lists its colour themes in one grid, the free default first, then the static themes and the animated ones, and the profile pictures in a second grid below, in the same order of levels. Every item is a `ShopItemCard`, and an animated item passes a `tag`, which shows as a small `chip tone-grape` with the sparkle icon next to its name. Each card has a preview slot, which holds a strip of the theme's orb colours from `SWATCH_CLASSES` for a colour theme, or a `UserAvatar` showing that style on the user's own pattern for a profile picture. Next to the preview sits a chip for the item in use or the free default. Below come the name with its `tag` and a muted line, then `UnlockButton` with `verb="buy"` while the item is not owned and a `btn-secondary btn-sm` "Aplicar" once it is. The shop cards are narrow, so the buy button only says "Comprar · 80" and carries the full "Comprar por 80 Stacks" as its accessible name. The card's `action` slot sits beside that button, and colour themes put an eye there, a `btn-secondary btn-icon btn-sm` with `aria-haspopup="dialog"`, that opens a small `FormDialog` (`size="small"`) with the theme's name, its line and a large `ThemePreview`. That is a window sample with the theme's orbs glowing behind a tiny glass sidebar, card and green button, so the look can be seen before buying, with the animated tag on the left and, on the right, a close button next to the same action as the card: `UnlockButton` to buy, "Aplicar" when it is owned, or the in use chip. Buying from there closes the preview before the confirm question, so two dialogs never stack. The sample orbs use `orb orb-sm`, a softer blur through the `--orb-blur` variable, and an animated theme moves in the sample with `animate-orb-drift-sm`, the same drift scaled down. The item in use gets a `chip tone-brand` and a green ring through `data-in-use`. `UserAvatar` is the profile picture, an identicon like the default pictures on GitHub: a 5 by 5 grid of squares, mirrored left to right, drawn by `identicon` in `src/lib/identicon.ts` from the user's id, so the pattern is always theirs. It sits on a `bg-surface-muted` tile, and the style in use decides the colours from `SWATCH_CLASSES`. Level 1 is the free brand green, level 2 styles use other palette colours or mix two of them, and level 3 styles move: `animate-identicon-wave` runs a wave of light across the squares and `animate-identicon-cycle` takes every square through the four palette colours, with the squares on the same diagonal in step. Both only run under `motion-safe:`. `StacksBalance` is the `chip tone-sun` with the balance, in the header of every screen where Stacks are spent.

A set of optional cards, such as the extra lessons on the Learn page, sits in `HorizontalScroller`, one row that scrolls sideways instead of a grid that grows down the page. The row uses `scroller`, which snaps each card into place, gives every card the same width and hides the scrollbar. The component puts the section title in its `header` slot with round `btn-secondary btn-icon btn-sm` arrows next to it. The arrows only show when the cards do not all fit, and each one turns off at its end of the row. The row is a labelled region that can take focus, so the arrow keys scroll it too.

## Icons

Icons come from Lucide, through the `lucide-vue-next` package. Components never import Lucide directly. They use `AppIcon` with one of our own names, such as `<AppIcon name="flame" />`, and `ICONS` in `src/components/icons.ts` maps each name to its Lucide icon, so changing a picture is one line in one place. To add an icon, import it from `lucide-vue-next` in that file and give it a name that says what it means in the app, like `stacks` or `logout`, rather than what it looks like. Icons are 20 pixels with a 1.75 stroke by default, take the text colour, and are hidden from screen readers because the label next to them already says what they mean. The tracks have their icons in `TRACK_ICONS`. Browse the set at lucide.dev.

## Illustrations

The illustrations live in `public/illustrations` as SVG files and are one family, built on the stacked layers of the logo. Everything is drawn in the same isometric view, out of rounded slabs, coins and glass panels, with flat colours from the palette. Each solid has three flat shades, lightest on top, then the left side, then the right, with a thin light rim on the top edge. Money is always in euros. There are no gradients, no outlines and no people.

`growing-stacks` shows the three tracks in their own tones, `pass-mark` shows the 80% rule, `wallet` goes with saving and signing in, and `not-found` is for the 404. An SVG inside an `img` cannot see the theme, so every illustration has to read well on both a light and a dark panel. Use mid tones for thin parts such as poles, because near black disappears in the dark theme. The project page in `docs` keeps its own copies in `docs/assets/illustrations`, so update both.

## Navigation and layouts

The app has two layouts, picked by the `layout` field in a route's `meta` in `src/router.ts`. Public pages such as the landing, login, sign up, onboarding and 404 use the floating glass pill along the top, from `PublicNavbar`, with the footer below. Pages inside the app, such as the dashboard, the budget, the challenges and the profile, set `layout: "app"` and get `AppSidebar` instead, with no footer. A public page that needs the bottom of the screen for its own content sets `hideFooter: true` in its meta, which the onboarding does so each question can end with its explanation card.

The sidebar is a compact vertical glass pill centred on the left edge, with its items grouped together and a thin divider between the pages and the settings. It shows only icons and grows to show their labels while it is hovered or holds keyboard focus. On phones it turns into a bar of icons along the bottom of the screen with only the pages and a "Preferências" button, which opens a small glass menu above the bar holding the language, theme and logout options. Floating menus like that one use `popover`, a denser glass that stays readable on top of other content, and their rows use `menu-item`. Its pieces are utilities, `sidebar` for the container, `nav-item` for a row with an icon and a label, and `sidebar-label` for the text that fades in. The current page is marked by `aria-current="page"`, which RouterLink sets on its own, and `nav-item` turns green for it. To add a link, add a `SidebarItem` with a `to`, an `icon` and a translated `label`. Without `to` it becomes a button that emits `click`.

Dark mode in the sidebar and the phone menu is a switch, not a sentence. The row always reads "Modo escuro" and ends with `ThemeSwitch`, a small track whose knob slides across and turns from a sun into a moon while a few stars appear. The button carries `role="switch"` and `aria-checked`, and `ThemeSwitch` reads that state through the `group/switch` class on the button, so there is no extra state to keep in sync. Give a `SidebarItem` a `switch-state` of `on` or `off` to render it this way. The round icon button in the public navbar stays as it is.

Statistics on the dashboard use the `StatCard` component, a card with a toned icon tile, a label, a large value and a muted detail.

## Tostão

Tostão is the character of the app, three layers of the logo with a face. `MascotFigure` draws it from the shapes in `src/lib/mascot-drawing.ts` in one of four moods, calm, happy, thinking or worried, and colours it with `brand`, `layer-mid` and `layer-low`. It breathes and blinks slowly, and stands still for anyone who asked for less motion. On a screen use `MascotSays` with a moment from `src/lib/mascot.ts`, which picks the mood and the line. Pass `stacked` in a narrow card, so the bubble goes below the figure.

The user picks its voice in the profile: kind, cheeky or quiet, which takes it off the other screens. A new moment needs a line in both voices and both languages, short enough for two lines on a phone. Keep the humour dry and light. It may tease the quiz, itself or the money, but never the user for having little money, and the line must still say something useful. It shows up once on a screen at most, except in the savings goals, where each finished goal has its own.

## Pictures to share

`ShareButton` turns a badge or a certificate into a square picture through `src/lib/share-image.ts` and opens the share menu, or saves the file where there is none. A canvas cannot use Tailwind classes, so it reads the same colour tokens by name. The picture is always dark, whatever the theme, and never shows amounts of money.

## Forms

Inputs use `field`, which is what the `TextField` component renders. Selectable answers use `choice`, a label that wraps a hidden radio or checkbox and turns green on its own when the input is checked. Inside it, `choice-key` is the letter badge and `choice-mark` is the round mark at the end. No class binding is needed for the selected state. `QuestionRunner` with `blind` records answers without correcting them and adds a button to say "I don't know yet", for measuring what someone knows before learning it. After a quiz answer is checked, set `data-result="correct"` on the right answer and `data-result="wrong"` on a wrong one the user picked, and the choice turns green or orange.

An amount paid towards a known total, such as a bill, uses `PaymentProgress`: a large amount that can be tapped to type an exact value, above a `ProgressBar` whose colour moves from red through orange and yellow to green as the bill gets paid. An empty grid starts with a compact `glass` tile with an `icon-tile-sm` to add the first record. Once it has an item, that action moves to a `btn-primary btn-sm` on the right of the section title.

A few choices that should all stay in sight, such as the type of rate of a saving, use `OptionPills`, a row of `btn-secondary btn-toggle btn-sm` buttons. A choice from a longer list, such as the type of an expense, uses `SelectField`, a labelled `field` around a native select, with our own `dropdown` icon in place of the browser arrow so it keeps the same inner margin as the unit in `NumberField`. `TextField` fields are required unless they pass `optional`.

Screens that edit a plan saved on the user, such as the budget, the register and the simulator, save by themselves shortly after each valid change and put `AutoSaveStatus` in their header, a small chip saying it is saving or saved, with a retry button when a save fails. The loading, saving and the question before leaving with unsaved changes come from `useSavedPlan` in `src/lib/use-saved-plan.ts`, so every such screen behaves the same.

Records on the register use `RegisterEntryCard`, which shows the current value and only lets the user add to it through a round `btn-primary btn-icon`. They are created through `RegisterEntryDialog` and edited through `RegisterEditDialog`, where the user sets a nametag, which falls back to the real name when empty, and a picture from `IconPicker`. `SavingsTermsFields` holds the type of saving, of interest and of rate. The real rate and the start date of a saving live there too, and `accrueSavings` in `src/lib/interest-accrual.ts` turns them into the value on the card, shown as deposits plus interest. A holding with a ticker takes the amount and the units from the broker on every purchase, and its value is those units at the last known price in euros, with the time of that price on the card. Every record has a start date on its card and a `RecordLog`, a history that opens under the card with one `StatRow` for each purchase or deposit, newest first, and how the record began. `InvestmentStatsPanel` adds up what was invested, the value and the gain or loss. The simulator shows the same records with `SimulationEntryCard`, where the monthly deposit and the rate are only a what-if and never move the real value.

Numbers use `NumberField`, a `field` with a unit such as "€" or "%" shown inside it and read out to screen readers. An empty or half typed field gives `NaN` rather than zero, so the screen can say the value is missing instead of quietly using zero. A value with a few common choices, such as the period in the simulator, uses `DurationPicker`: `btn-secondary btn-toggle btn-sm` presets that turn green while pressed, above a range slider coloured with `accent-brand` for anything in between.

Below the answers, every question ends with `QuestionExplanation`, a card that holds a longer explanation of the topic. The text starts blurred behind a `chip tone-brand` that reads "Ver explicação", with a lightbulb in a `tone-sun` tile on the left. On hover the card lifts a little, the lightbulb tilts and the blur softens to tease the text. A press anywhere on the card reveals it, because its button stretches over the whole card through an `after:` layer, and a second press blurs it again. The open state lives in `data-revealed` on the card, so the children style themselves with `group-data-revealed:` rather than class bindings, and the button carries `aria-expanded` while the hidden text stays `aria-hidden` until it is shown.

## Charts

Charts are drawn as plain SVG in Vue, with no chart library. Their series take the `chart-1` to `chart-4` colours in that fixed order, as `stroke-chart-1`, `fill-chart-1` or `bg-chart-1`, through `SERIES` in `src/components/chart-colors.ts`. These four were run through a colour blind check against both surfaces, and the dark theme has its own deeper shades, so do not swap in the brand or tone colours. Never cycle them: a fifth series folds into "Outros" in `ink-faint`. Lines are 2 pixels with round ends, markers have a radius of 4 with a ring in the surface colour, and gridlines are 1 pixel `line` rules. Text on a chart always uses `ink` or `ink-muted`, never the series colour.

A chart with two or more series always has a legend, and every chart comes with a way to read the exact numbers, a tooltip on hover and on the arrow keys plus a table the user can open. `GrowthChart` is the line chart of a projection over the years, `AllocationBar` is the segmented bar for a part to whole split, used instead of a pie because bars are easier to compare, and `YearlyReturns` is the small column chart of gains above the line and losses below it. `FundsFlowChart` is the funds flow of the budget, with ribbons from the salary through each group to every bill and saving. Its layout comes from `layoutFundsFlow` in `src/lib/funds-flow.ts`, each group keeps one series colour, and a group with more than four destinations folds the rest into one. The budget switches it between the month and the calendar year, and its table marks each destination with the colour of its group. Money on an axis uses the `compactCurrency` number format, and money anywhere else uses `currency`, both defined once in `src/i18n/index.ts`.

## Confirming destructive actions

Destructive actions such as logging out never happen on the first click. They call `useConfirm().confirm()` with a title, a message, a confirm label and `destructive: true`, and wait for the answer, which is `true` only when the user presses the confirm button. The question appears in `ConfirmDialog`, mounted once in `App.vue`: a dense glass `popover` centred over a `scrim`, the dimmed and blurred layer behind it, with a warning icon in a `tone-tangerine` tile, Cancel as a `btn-secondary` and the action as a `btn-danger`. Focus starts on Cancel, Tab stays inside the dialog, and Escape or a click on the scrim cancels. Logout already wraps all of this in `useLogout`.

## Printing

Paper is white, so the dark theme only applies on screens and a printed page always uses the light colours. The backdrop, the sidebar and the notices carry `print:hidden`. Add it to buttons that make no sense on paper, as on the certificate.

## States through variants

Prefer Tailwind state variants over class bindings in the template. The language switcher, for example, styles the active option with `aria-pressed:bg-ink aria-pressed:text-surface`, and answer cards rely on `:has(:checked)` inside `choice`. This keeps the selected look in one place and keeps the markup honest about its state.

## Adding to the system

When the same group of classes shows up a third time, add a token or a component utility instead of copying it again. New colours, sizes or radii go in `tokens.css`, with light and dark values in `themes.css` when they change with the theme. New pieces go in `components.css` as an `@utility` with a short comment saying what it is for, and they should use the tokens rather than raw values. Then add a line about it to this file.
