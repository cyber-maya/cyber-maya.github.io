# Writing a new post

Everything about the look of the site is handled by the layouts. A post is just a Markdown file.

## 1. Create the file

From the repository folder:

```sh
ruby bin/new-post "Why your router is the weakest link"
ruby bin/new-post "Security Advisory: ..." --research   # for the Research section
```

This creates `_posts/YYYY-MM-DD-Post N.md` with the next post number and the front matter filled in.
You can also copy any existing post and change the top section by hand.

## 2. The top section (front matter)

```yaml
---
title: "Post 49 | Why your router is the weakest link"
description: "One or two sentences. Used on cards, in search and in link previews."
image: "/assets/images/post-49.png"
categories: Blog            # Blog or Research
tags: [IoT Security, Home Network, Privacy]
---
```

- **title**: keep the `Post N | ` prefix. The site shows the number as a small label and the rest as the headline.
- **description**: optional but recommended. Without it the site uses the first lines of the post.
- **image**: optional cover image. Put the file in `assets/images/`. It is also the preview image when the link is shared.
- **tags**: reuse existing tag names where you can (see the Tags page), so posts group together.
- **toc: false**: add this if you don't want the "On this page" list.

You don't need to add `<title>` or `<meta>` tags in the post. The layout writes all of them, including the social preview tags.

## 3. Write

Normal Markdown works: `##` headings, **bold**, lists, links, images, tables, code blocks with a language (```` ```python ````) and footnotes.

Images inside a post:

```markdown
![What the image shows](/assets/images/post-49-diagram.png)
```

Callout boxes: write a quote, then put the style on the next line:

```markdown
> Always change the default admin password.
{: .tip }
```

Styles: `.tip` (green), `.note` (purple), `.warning` (amber), `.danger` (red).

## 4. Preview (optional)

```sh
bundle install        # first time only
bundle exec jekyll serve
```

Then open http://localhost:4000.

## 5. Publish

Commit and push to `main`. GitHub Actions builds and deploys the site in a couple of minutes.

## Where things live

| What | Where |
| --- | --- |
| Posts | `_posts/` |
| Images | `assets/images/` |
| About page | `about.md` |
| Header menu | `_data/nav.yml` |
| Site name, social links, analytics | `_config.yml` |
| Page templates | `_layouts/`, `_includes/` |
| Styles | `_sass/` (colours in `_sass/_tokens.scss`) |
| Script | `assets/js/site.js` |
| Home pagination, tag and category pages | `_plugins/cybermaya.rb` |
