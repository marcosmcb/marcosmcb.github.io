**Project: Minimal Static Blog for GitHub Pages**

Build a minimal static blog that deploys to GitHub Pages. The entire project must be as simple as possible — few build tools. Just files a browser can read directly.

---

**Stack**

- Plain HTML, CSS, and vanilla JavaScript only
- Few build step, bundler, dependencies
- Must work when served from GitHub Pages out of the box (`gh-pages` branch or `/docs` folder, your choice)

---

**Content Format**

Each post is a single `.yml` file inside a `posts/` folder. The YAML schema is:

```yaml
title: "My First Post"
date: "2025-01-15"
slug: "my-first-post"
tags: [thoughts, tech]
excerpt: "A short summary shown on the index page."
body: |
  # My First Post

  This is written in **Markdown**.

  You can use all standard Markdown here.
```

The JavaScript must parse these YAML files at runtime (load a single small YAML parser from CDN, e.g. `js-yaml` via jsDelivr) and render the `body` field as Markdown (load a single small Markdown parser from CDN, e.g. `marked`). No other dependencies.

A `posts/index.json` file must be maintained listing all post slugs so the JS knows what to fetch — the author updates this manually when adding a post (keep it simple, no magic).

---

**UI — Kindle-style reading experience**

- Off-white background (`#f4f1ea` or similar warm paper tone)
- Dark sepia text (`#2c2416` or similar), never pure black
- Single centered column, max-width `680px`, generous padding
- Serif body font — use `Georgia` or load `Lora` from Google Fonts (one font only)
- Font size `19px`, line height `1.8`, paragraph spacing that feels like a book
- No sidebar, no hero images, no animations
- Header: just the blog name as plain text, and a `Home` link
- Post index: date + title + excerpt, listed newest-first, no thumbnails
- Post page: title, date, tags as small plain labels, then body. Nothing else.
- Mobile-friendly via a single media query — same feel, just narrower

---

**Comments — via GitHub Issues (Utterances)**

Use **Utterances** (`https://utteranc.es`) for comments. It maps each post to a GitHub Issue using the post slug, requires no database, no backend, and no account other than GitHub. Visitors comment by logging in with GitHub.

Add this at the bottom of every post page:

```html
<script src="https://utteranc.es/client.js"
        repo="OWNER/REPO"
        issue-term="pathname"
        theme="github-light"
        crossorigin="anonymous"
        async>
</script>
```

Include a clear `<!-- TODO: set repo="your-github-username/your-repo-name" -->` comment so the owner knows what to fill in.

---

**File Structure**

```
/
├── index.html         # post list page
├── post.html          # single post page (reads ?slug= from URL)
├── style.css          # all styles
├── app.js             # all logic (parse YAML, render Markdown, routing)
├── posts/
│   ├── index.json     # ["my-first-post", "second-post"]
│   └── my-first-post.yml
└── README.md          # instructions for adding posts and deploying
```

---

**README must include**

1. How to add a new post (create `.yml`, add slug to `index.json`)
2. How to enable comments (set the `repo` attribute in `post.html`)
3. How to deploy to GitHub Pages (enable Pages in repo settings, point to `main` branch root or `/docs`)

---

A few notes on the Utterances choice: it's the simplest zero-backend comment system available — no account to create, no API keys, no moderation dashboard. Comments live as GitHub Issues on your repo, which you can manage directly there. The only catch is commenters need a GitHub account, which is a reasonable constraint for a dev-oriented blog. If you ever want to open it to non-GitHub users, **Giscus** (uses GitHub Discussions instead) is a near-identical drop-in alternative worth knowing about.