# Slow Learner

This is the source of my blog, [Slow Learner](https://subhodeeps.github.io/slow-learner/), where I write essays. The site is built with [Jekyll](https://jekyllrb.com) from [Hitchens](https://github.com/patdryburgh/hitchens), a theme by [Pat Dryburgh](https://patdryburgh.com).

I have changed the theme so that an essay is set in three columns on numbered pages, following Matt Willey's redesign of *The New York Review of Books*. There is also a dark version of the site, which one can switch to with the candle in the menu. An essay can also have a PDF, which I typeset separately with LuaLaTeX from the same Markdown file.

## Running the site

You need Ruby and Bundler 2.

```bash
bundle install
bundle exec jekyll serve
```

The site is then at <http://localhost:4000/slow-learner/>. Add `--drafts` to see the essays in `_drafts/` too.

Every push to `main` publishes the site through the workflow in `.github/workflows/pages.yml`. The standard build of GitHub Pages does not work here, since it ignores the plugin in `_plugins/`.

## Writing an essay

An essay is a Markdown file in `_posts/` with a name such as `2026-12-29-title-of-the-essay.md`. The plugin `_plugins/essay.rb` turns it into the layout of the site, and expects the following:

- The title is the only level-one heading.
- The first image goes at the top of the essay. Its caption is the line below it, in italics.
- Later images are set in one column, or in two if `{.wide}` follows the image.
- If `images/` has both `name.png` and `name-night.png`, the second one is shown in the dark version.
- The list of sources comes last, under the heading `## References`.
- A PDF in `pdf/` with the same name as the essay, without the date, is linked from its page.

## Folders

| Folder | Contents |
|---|---|
| `_posts/` | the essays |
| `_layouts/`, `_includes/`, `_sass/` | templates and styles |
| `_plugins/` | the plugin that prepares the essays |
| `assets/` | fonts, icons and scripts |
| `images/`, `pdf/` | figures and PDFs of the essays |
| `_notes/` | a [guide for the figures](_notes/figures/README.md) with its Python style, and a list of websites that I like |

## Credits

Hitchens is by Pat Dryburgh and is available under the [MIT License](LICENSE.txt). Its design is based on the paperback of *Arguably* by Christopher Hitchens, to whose memory the theme is dedicated. The text is set in EB Garamond by Georg Duffner and Octavio Pardo, under the [SIL Open Font License](assets/fonts/OFL.txt).
