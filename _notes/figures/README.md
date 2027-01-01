# Figure guide for Slow Learner

The plots on the blog use the colours of [amore](https://github.com/subhodeeps/amore.mplstyle), my matplotlib style for papers, but the font and the background are those of the site. The settings are in [essay.py](essay.py) in this folder. It imports the `amore` package, which `uv` installs from GitHub with the command under [Use](#use).

![The colours](palettes.png)

## Differences from amore

| | amore, for papers | essay, for the blog |
|---|---|---|
| Palettes, four tones each | 8 palettes | the same, unchanged |
| Colour maps | `cmap`, `diverging`, `fakeparulapastel`, `afmhot10us` | the same |
| Pairs of colours | teal and amber, red and green | blue and amber, red and green |
| Markers | `main` inside, `ink` edge | the same tones, but translucent circles |
| Ticks | inside, four sides, minor ticks | none, unless the text uses the numbers |
| Text | Computer Modern through LaTeX | EB Garamond, without LaTeX |
| Frame | 1.5pt, closed | none |
| Grid | dotted | none |
| Background | white | the page, `#F6F7F9`, or `#2E3440` for the dark page |
| Labels | symbols and units | plain words |
| Output | PDF and PNG | two PNGs at 200 dpi, light and dark |

In a paper the frame and the ticks are needed because readers take numbers off the axes. Readers of an essay rarely do, so I leave them out. For a figure from which numbers should be read, use `amore` itself.

## Axes

Following Edward Tufte, leave out every line that tells the reader nothing. Most figures in an essay show the shape of a curve, and for these a word with an arrow is enough in place of an axis.

| Case | What to draw |
|---|---|
| A quantity that grows in one direction, such as time | the word and a short arrow in an empty corner: `essay.toward(ax, "time", x, y)` |
| **A quantity with both signs**, such as the pitch of the modes and their mirror images | an arrow both ways from a marked zero, exactly below the zero of the data: `essay.about_zero(ax, "pitch", y, reach)`. A single arrow would suggest that the pitch is always positive |
| Two ends with a meaning | a word at each end with an arrow outwards: "← black hole", "Earth →". Use `essay.toward`, with `left=True` for the left end |
| Numbers that the text uses | a left and a bottom axis with a few ticks, a little away from the data, from the first tick to the last: `essay.axes(ax, x_ticks, y_ticks, "time, $t/M$", "wave")` |
| Zero line | none if the curve settles to zero, because its flat part shows where zero is |
| Box, grid, legend | none. The site and the PDF put a box around a photograph only |
| Magnified detail | a round lens with a dashed rim, a small circle on the curve and one line between them: `essay.lens` |
| Direction of a path, such as a light ray | an open head on the line itself: `essay.head`. If there are many parallel lines, put heads on every second one, all at the same place |

All arrows have an open head and a line of 1.6pt. `essay.toward` and `essay.about_zero` draw them this way, and `essay.arrow(ax, start, end)` draws any other. Thinner arrows look weak beside the curves.

Avoid parallel horizontal lines that are not data. Leave about 3% free at the edges, so that the curve is not cut off.

Sources: Tufte, *The Visual Display of Quantitative Information*; [range frames in matplotlib](https://github.com/ninivert/matplotlib_tufte); *Nature Methods* on [temporal data](https://doi.org/10.1038/nmeth.3262), where small plots of a trend need no axes; Wilke on [labels beside the lines](https://clauswilke.com/dataviz/time-series.html).

## Light and dark versions

The site has a light and a dark theme, and each figure is drawn for both. `essay.both(function)` calls the function twice and `essay.save(fig, "name")` writes `name.png` and `name-night.png`. The post names only `name.png`. If `name-night.png` lies beside it, the site shows that one on the dark page. Print and the PDF use the light one.

- Write each figure as a function without arguments, and create the figure inside it.
- Look colours up by name inside the function (`RED["main"]`, `PAGE["ink"]`). A hex code, or a colour that was stored beforehand, stays the same on both pages and will be wrong on one.
- A solid body such as a black hole is `PAGE["body"]`. With `PAGE["ink"]` it would turn white on the dark page.
- The two differ only in colour. Sizes, labels and data are the same, so that nothing moves when the reader switches the theme with the candle in the menu.
- The caption must be true of both. Name hues ("the red one"), not "dark" or "light".
- Do not invert a figure by a filter, or make its background transparent.
- Photographs have one version.

## Rules

1. Import `essay` before you make a figure. Do not set fonts, line widths or the background by hand.
2. Take each colour from `essay.palette(name)`, with `name` one of `red`, `amber`, `olive`, `green`, `teal`, `blue`, `plum`, `slate`, or from `essay.PAGE`. Never write a hex code in a script. The tones are
   - `main` for curves and the inside of markers
   - `ink` for the edge of a marker and for coloured words
   - `light` for a band or a region, never for the area under a curve
   - `shade` only on white, because it is hard to see on the page
3. Use red for the one thing that the text is about, in each panel. Nothing else is red.
4. Points are circles, never squares or triangles. Fill them with `main` at 45% and give them a thin edge in `ink` at 60%, so that points that overlap can still be told apart. Two families are blue and amber, and a third is plum. The one point that is the subject is solid red and larger. Do not use hollow points unless the caption says what they mean. Draw context, such as the rays that are not the subject, in blue and slate.
5. Arrows and most words are in `PAGE["ink"]`, and solid bodies in `PAGE["body"]`. Pure black and pure white are not used.
6. Name a direction in words: "time", "pitch", "dies faster". Before you draw the arrow, check the sign of the data on both sides of zero.
7. Write a label beside the thing that it names. Write it in the `ink` tone of that thing. Avoid legends.
8. Show one thing per figure, beside the text about it. Give a panel a title only if there are two or more. A title names what is plotted, in two or three words that the text also uses, such as "The ringdown" and "Its quasinormal modes". It is in italics, with a capital on the first word only. What the reader should notice goes in the caption.
9. The caption is in italics and full sentences. It says what one sees and explains the colours by name.
10. Draw the less important parts paler. Use `essay.mix(a, b, weight)` between `main` and `light` for lines, and a lower opacity for points. If the paleness means something, such as how fast a mode decays, say so in the caption.
11. Where the subject crosses other lines, draw it first in the colour of the page and about twice as wide, which leaves a small gap around it.
12. A picture of a thing, such as light around a black hole, has no axes and no frame, and its lines run off the edge. For a plot of data see the table above.
13. A script makes each figure from its data and is kept with the code that made the data. If a figure is a sketch, the caption says so.

## Colours

| Palette | ink | main | light | shade | Use on the blog |
|---|---|---|---|---|---|
| red | `#6B1D2A` | `#D2737F` | `#EFC0C4` | `#FBF3F4` | the subject |
| amber | `#6E4A12` | `#D39B3C` | `#EFD39A` | `#FBF6EC` | second family |
| olive | `#3D4318` | `#97A04C` | `#D2D6A2` | `#F7F8EE` | alone |
| green | `#1E4D3B` | `#6FA98A` | `#BCDCC6` | `#F2F7F3` | against red, in signed maps |
| teal | `#164B4F` | `#4E9E9F` | `#A8D3D1` | `#F0F7F7` | not used for curves and points, because it looks green |
| blue | `#2E1A6E` | `#5C9DC7` | `#B4D0E6` | `#F4F4FA` | first family, a curve that is not the subject, context |
| plum | `#4E2154` | `#9A6AA6` | `#D6BFDC` | `#F7F2F8` | third family |
| slate | `#28313D` | `#768594` | `#C2C9D1` | `#F4F5F7` | context, earlier results |

The table is for the light page. On the dark page `main` is the same, so that the colours named in the caption are still correct. The other three tones are different:

| Palette, dark page | ink | main | light | shade |
|---|---|---|---|---|
| red | `#EFC0C4` | `#D2737F` | `#78505C` | `#473D49` |
| amber | `#EFD39A` | `#D39B3C` | `#78623E` | `#47433F` |
| olive | `#D2D6A2` | `#97A04C` | `#5D6545` | `#3E4442` |
| green | `#BCDCC6` | `#6FA98A` | `#4B6961` | `#38464B` |
| teal | `#A8D3D1` | `#4E9E9F` | `#3C646B` | `#33444E` |
| blue | `#B4D0E6` | `#5C9DC7` | `#43637D` | `#354454` |
| plum | `#D6BFDC` | `#9A6AA6` | `#5F4C6E` | `#3E3C4F` |
| slate | `#C2C9D1` | `#768594` | `#4E5866` | `#39404D` |

`ink` becomes the `light` tone of the table above, as in the links of the site. `light` and `shade` are `main` at 45% and 15% over the dark page, so that they stay close to the background.

![The colours on the dark page](palettes-night.png)

| `essay.PAGE` | Light (Snow) | Dark (Night) | Use |
|---|---|---|---|
| stock | `#F6F7F9` | `#2E3440` | background |
| ink | `#2E3441` | `#D8DEE9` | arrows and words |
| muted | `#5A5F6A` | `#B3B9C4` | small notes, the rim of a lens |
| hairline | `#A6A9B0` | `#727884` | thin separating lines |
| body | `#2E3441` | `#14171D` | solid bodies, which are dark on both pages |

### Choosing among them

- One colour has one meaning in the whole essay.
- At most four hues in a figure, and three are usually enough.
- The `main` tones are about equally light, so colour alone does not separate two curves in a grey print or for a colour-blind reader. Add a label beside the curve, a dash or a thicker line, and for points a label.
- Draw the subject in red and the context in blue and slate, since warm colours stand out against cool ones.
- Coloured words are always in the `ink` tone. The `main` tone has too little contrast for words.

### Maps

| Data | Map |
|---|---|
| ordered values | `essay.cmap("blue")` |
| a wide range | `essay.fakeparulapastel()` |
| brightness, with zero dark | `essay.afmhot10us()` |
| signed, with zero in the middle | `essay.diverging("red", "green")` and `vmin = -vmax` |

## Sizes

| Figure | Inches | Lines | Text |
|---|---|---|---|
| one panel | 7.3 × 4.9 | context 1.0pt, subject 2.0pt | 20pt |
| one column | 6.4 × 3.7 | 2.2pt | 20pt |
| one column, tall | 6.4 × 6.4 | 2.2pt | 20pt |
| one column, two maps | 6.4 × 8.55 | contours 1.0pt | 20pt |
| two columns (`{.wide}`) | 10.0 × 2.77 | 2.0pt | 20pt |
| three columns (`{.full}`) | 15.2 × 4.21, or 3.7 high for a signal | context 1.0pt, subject 2.0 to 2.2pt | 20pt |
| two panels | 9.4 × 5.0 | 2.2pt, guides 0.7 to 0.9pt | 20pt, titles 23pt |

The PDF prints them at about half this size.

## Use

```python
import sys
sys.path.insert(0, "/Users/subhodeeps/Documents/blogposts/slow-learner/_notes/figures")
import essay

RED = essay.palette("red")


def name():
    fig, ax = essay.figure()
    ax.plot(t, wave, color=RED["main"])
    ax.axis("off")
    essay.toward(ax, "time", 80, -0.7)          # in an empty corner
    essay.save(fig, "name")


essay.both(name)          # slow-learner/images/name.png and name-night.png
```

```bash
uv run --with git+https://github.com/subhodeeps/amore.mplstyle script.py
```

In the post:

```markdown
![A description for people who cannot see it.](images/name.png)
*The caption.*
```

Write `{.wide}` directly after the closing bracket of the image to set it across two columns. Use it for long signals and for figures that are much wider than they are high. With `{.full}` the image takes all three columns, which is meant for one or two pictures in an essay.

`bh_ringdown/src/essay_figures.py` is a complete example.

## Decisions so far

These were made for the first essay with plots, "What Rings When a Black Hole Rings" (January 2027).

| Question | Decision |
|---|---|
| Look | minimalist, with no box, zero line or axis lines around a plot |
| Time | a small "time" with an arrow in an empty corner |
| Pitch of the modes | an arrow both ways from a marked 0, right under the middle of the plot, because the mirror images have negative pitch |
| Arrows | open head, 1.6pt, in all figures. Thin arrows and solid heads were tried |
| Light rays | the grey and blue rays are drawn above and below the black hole, and the red one only once. Arrow heads on every second ray, on the way in and on the way out |
| The flea | in a round lens. A box with two lines to its corners was tried |
| Ends of the potential | "black hole" and "Earth", not "to the horizon" and "to us" |
| Height of the plot of the modes | square, 6.4 × 6.4. At heights of 3.7 and 4.8 it looked squashed |
| Maps (pseudospectra) | blue only, from the page color to `main`, with the contour lines in `main`. The darkest part is the deepest. On the dark page it is the brightest |
| Points on a map | `ink` for the modes, red for the longest-lived one, purple for the algebraically special one, yellow for the branch cut |
| Two maps | one above the other on the same scale. Side by side, the string was mostly empty space. Draw contours over the whole map, and choose limits that do not cut off the last one |
| Echoes | across three columns. At two columns they were hard to see |
| Axes with numbers | tried, but not used. `essay.axes` is there for figures whose numbers the text mentions |
| Ringdown | a plain curve. No shading under it, no envelope, no logarithmic version |
| First figure | one thing only, the ringdown, without the modes beside it |
| Same physics, same data | the ringdown on page one and the echoes start from the same pulse, and both come from `bh_ringdown/src/echoes.csv`. Start from a published setup, and never adjust the initial data until the picture looks right |
| How the data were made | a footnote in the essay if it changes what one sees, not the caption. On the site a note adds a page at the end |
| Caption | short: "The ringdown of a black hole, much as Vishveshwara found it." |
| Points | translucent circles. No squares, no hollow points |
| Colours | blue for the barrier and the modes with l = 2, amber for l = 3, red for the subject. Teal was tried first and looked too green |
| Light rays | across all three columns, with `{.full}` |
| Long signals | across two columns, with `{.wide}` |
| Dark page | a version of its own for each plot, with the same curve colours |

## Checks

`essay.save` stops if a word runs off the figure or over another word. Everything else has to be checked by looking at both PNGs, at the page in both themes and on a phone, and at the PDF. Look for

- a word that touches a curve
- anything that vanishes on the dark page, or is brighter there than the subject
- a label too small to read on the phone
- more than one thing in red
- a colour that is not in the tables, or between two of them
- a light box on the dark page, which means that `name-night.png` is missing
- a line, tick or box that could go without loss
- an arrow that points one way although the data have both signs
- a caption that describes something that is no longer there
