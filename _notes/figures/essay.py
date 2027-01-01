"""The look of the figures on Slow Learner: the colours of amore with the type and the page of the site.

    import essay
    RED = essay.palette("red")

    def name():
        fig, ax = essay.figure()
        ax.plot(x, y, color=RED["main"])
        essay.save(fig, "name")

    essay.both(name)          # writes name.png and name-night.png to slow-learner/images

The rules are in README.md. Run this file to draw palettes.png:

    uv run --with git+https://github.com/subhodeeps/amore.mplstyle _notes/figures/essay.py
"""
import subprocess
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib import font_manager
from matplotlib.colors import to_hex, to_rgb
from matplotlib.text import OffsetFrom, Text

import amore
from amore import afmhot10us, cmap, diverging, fakeparulapastel  # noqa: F401, for the scripts that import essay

IMAGES = Path(__file__).resolve().parents[2] / "images"
SNOW = {"stock": "#F6F7F9", "ink": "#2E3441", "muted": "#5A5F6A", "hairline": "#A6A9B0", "body": "#2E3441"}
NIGHT = {"stock": "#2E3440", "ink": "#D8DEE9", "muted": "#B3B9C4", "hairline": "#727884", "body": "#14171D"}
NAMES = "red", "amber", "olive", "green", "teal", "blue", "plum", "slate"
PAGE = dict(SNOW)  # the page that is being drawn on; SNOW and NIGHT are those of _sass/_variables.scss, with "body" added
_TONES = {name: dict(amore.palette(name)) for name in NAMES}
ONE, TWO = (7.3, 4.9), (9.4, 5.0)  # inches: one panel, two panels

for face in "Regular", "Italic":
    font_manager.fontManager.addfont(subprocess.check_output(["kpsewhich", f"EBGaramond-{face}.otf"], text=True).strip())
plt.rcParams.update({
    "font.family": "EB Garamond", "font.size": 20, "axes.titlesize": 23, "axes.titlepad": 10,
    "mathtext.fontset": "custom", "mathtext.rm": "EB Garamond", "mathtext.it": "EB Garamond:italic",
    "mathtext.cal": "EB Garamond:italic", "text.color": PAGE["ink"], "axes.labelcolor": PAGE["ink"],
    "axes.edgecolor": PAGE["ink"], "xtick.color": PAGE["ink"], "ytick.color": PAGE["ink"],
    "axes.linewidth": 0.7, "axes.spines.top": False, "axes.spines.right": False,
    "xtick.direction": "in", "ytick.direction": "in", "axes.facecolor": PAGE["stock"],
    "figure.facecolor": PAGE["stock"], "savefig.facecolor": PAGE["stock"], "legend.frameon": False,
    "lines.linewidth": 2.2})


def palette(name):
    """The four tones of a palette on the present page. The same dictionary is updated when the page changes."""
    return _TONES[name]


def turn(night):
    """Draw on the dark page from now on, or on the light one."""
    PAGE.update(NIGHT if night else SNOW)
    for name, tones in _TONES.items():
        day = amore.palette(name)
        tones.update(day if not night else {"ink": day["light"], "main": day["main"],
                                            "light": to_hex(mix(NIGHT["stock"], day["main"], 0.45)),
                                            "shade": to_hex(mix(NIGHT["stock"], day["main"], 0.15))})
    for key in "text.color", "axes.labelcolor", "axes.edgecolor", "xtick.color", "ytick.color":
        plt.rcParams[key] = PAGE["ink"]
    for key in "axes.facecolor", "figure.facecolor", "savefig.facecolor":
        plt.rcParams[key] = PAGE["stock"]


def both(*functions):
    """Call each function on the light page and again on the dark one."""
    for night in True, False:
        turn(night)
        for function in functions:
            function()
            plt.close("all")


def figure(rows=1, columns=1, size=None, **options):
    return plt.subplots(rows, columns, figsize=size or (ONE if columns == 1 else TWO), **options)


def title(ax, text):
    ax.set_title(text, style="italic")


def axes(ax, x, y, xlabel, ylabel):
    """A left and a bottom axis, a little away from the data, that run from the first tick to the last."""
    ax.set(xticks=x, yticks=y, xlabel=xlabel, ylabel=ylabel)
    ax.tick_params(direction="out", length=5, width=0.9, pad=4, labelsize=17)
    for side, ticks in ("bottom", x), ("left", y):
        ax.spines[side].set(position=("outward", 7), bounds=(min(ticks), max(ticks)), linewidth=0.9)


def arrow(ax, start, end, both=False, **options):
    """The arrow of all figures: an open head and a line of 1.6pt, in data coordinates unless `options` say otherwise."""
    head = "head_length=.45,head_width=.25"
    ax.annotate("", end, start, annotation_clip=False, **options,
                arrowprops=dict(arrowstyle=f"{'<->' if both else '->'},{head}", mutation_scale=18, lw=1.6,
                                color=PAGE["ink"], shrinkA=0, shrinkB=0))


def toward(ax, word, x, y, left=False, **options):
    """A word and a short arrow to the right of it, or to the left: the direction in which something grows or lies."""
    text = ax.text(x, y, word, va="center", **options)
    side = OffsetFrom(text, (0 if left else 1, 0.45), "points")
    sign = -1 if left else 1
    arrow(ax, (7 * sign, 0), (40 * sign, 0), xycoords=side, textcoords=side)


def about_zero(ax, word, y, reach):
    """A word and an arrow both ways from x = 0: a quantity with either sign. The zero is marked."""
    arrow(ax, (-reach, y), (reach, y), both=True)
    ax.plot(0, y, "|", color=PAGE["ink"], ms=10, mew=1.6, clip_on=False)
    ax.annotate("0", (0, y), (0, -7), textcoords="offset points", ha="center", va="top", fontsize=17,
                annotation_clip=False)
    ax.annotate(word, (-reach, y), (-7, 1), textcoords="offset points", ha="right", va="center", annotation_clip=False)


def head(ax, x, y, where, color, lw, last=False, along=None):
    """An arrow head on the curve x, y where it first passes x = `where`, or where it does so for the last time.

    With `along`, an array as long as x, it is the place where that quantity passes `where`, such as a distance.
    """
    along = x if along is None else along
    passes = np.flatnonzero(np.diff(np.sign(along - where)))
    i = passes[-1 if last else 0]
    step = (where - along[i]) / (along[i + 1] - along[i])
    tip = x[i] + step * (x[i + 1] - x[i]), y[i] + step * (y[i + 1] - y[i])
    tail = tip[0] - 0.1 * (x[i + 1] - x[i]), tip[1] - 0.1 * (y[i + 1] - y[i])
    size = ".34,head_width=.18" if lw < 1.5 else ".5,head_width=.27"
    ax.annotate("", tip, tail, zorder=6,
                arrowprops=dict(arrowstyle=f"->,head_length={size}", mutation_scale=18, lw=lw, color=color,
                                shrinkA=0, shrinkB=0))


def lens(ax, point, center, radius, xlim, ylim, spot=0.1):
    """A round magnified view with a dashed rim. `point` is its place in the data; `center`, `radius` and `spot` are in inches.

    Returns the axes inside the lens and a function that cuts a curve off at its rim.
    """
    fig = ax.figure
    (w, h), inches = fig.get_size_inches(), fig.dpi_scale_trans
    small = np.array(inches.inverted().transform(ax.transData.transform(point)))
    center = np.array(center)
    way = (center - small) / np.hypot(*(center - small))
    line = np.array([small + spot * way, center - radius * way]).T
    rim = dict(transform=inches, facecolor="none", edgecolor=PAGE["muted"], lw=1.4)
    fig.add_artist(plt.Line2D(*line, transform=inches, color=PAGE["muted"], lw=1.4))
    fig.add_artist(plt.Circle(small, spot, **rim))
    inside = fig.add_axes([(center[0] - radius) / w, (center[1] - radius) / h, 2 * radius / w, 2 * radius / h],
                          xlim=xlim, ylim=ylim)
    inside.axis("off")
    fig.add_artist(plt.Circle(center, radius, **rim, ls=(0, (5, 3.5))))
    edge = plt.Circle(center, radius, transform=inches)
    return inside, lambda artist: artist.set_clip_path(edge)


def mix(a, b, weight):
    """The colour between `a` and `b`, with this weight of `b`."""
    return tuple((1 - weight) * x + weight * y for x, y in zip(to_rgb(a), to_rgb(b)))


def check(fig, name):
    """Stop if a word runs off the figure or over another word. Words over curves have to be looked for by eye."""
    fig.canvas.draw()
    words = [(t.get_text(), t.get_window_extent()) for t in fig.findobj(Text) if t.get_visible() and t.get_text().strip()
             and (t.axes is None or t.axes.axison or t in t.axes.texts)]
    for i, (word, box) in enumerate(words):
        if box.x0 < 0 or box.y0 < 0 or box.x1 > fig.bbox.x1 or box.y1 > fig.bbox.y1:
            raise ValueError(f"{name}: '{word}' runs off the figure")
        for other, its in words[:i]:
            if box.overlaps(its):
                raise ValueError(f"{name}: '{word}' overlaps '{other}'")


def save(fig, name, folder=IMAGES):
    """Write name.png, or name-night.png on the dark page, after a look for words that are cut off or overlap."""
    check(fig, name)
    name += "-night" if PAGE["stock"] == NIGHT["stock"] else ""
    fig.savefig(Path(folder) / f"{name}.png", dpi=200)


def chart():
    """The colours of the page and the palettes of amore, with hex codes and lightness."""
    rows = [("page", {k: v for k, v in PAGE.items() if k != "body"})] + [(name, palette(name)) for name in NAMES]
    fig, ax = figure(size=(9.4, 9.0))
    ax.set_position([0.01, 0.01, 0.98, 0.98])
    for j, (name, tones) in enumerate(rows):
        y = -j - (0.35 if j else 0)
        ax.text(-0.12, y + 0.4, name, style="italic", ha="right", va="center")
        for i, (tone, color) in enumerate(tones.items()):
            ax.add_patch(plt.Rectangle((i, y), 0.95, 0.8, facecolor=color, edgecolor=PAGE["hairline"], lw=0.5))
            light = amore.lab(color)[0]
            ax.text(i + 0.06, y + 0.4, f"{tone}\n{color.upper()}  L* {light:.0f}", va="center", fontsize=13,
                    color=SNOW["ink"] if light > 50 else SNOW["stock"])
    ax.set(xlim=(-0.75, 4), ylim=(-len(rows) + 0.5, 1))
    ax.axis("off")
    save(fig, "palettes", Path(__file__).parent)


if __name__ == "__main__":
    both(chart)
