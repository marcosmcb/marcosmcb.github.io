# Diary of a Software Engineer

A minimal static blog that deploys to GitHub Pages. Plain HTML, CSS, and vanilla JavaScript — no build tools, no dependencies to install.

## Running Locally

Since this is a static site, you just need a simple HTTP server. Pick one:

**Python** (pre-installed on macOS):
```
python3 -m http.server 8000
```
Then open `http://localhost:8000`.

**Node.js**:
```
npx serve .
```
Then open the URL it prints.

**VS Code**: Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension and click "Go Live".

## Running Tests

Tests ensure the core rendering logic works correctly and prevents XSS vulnerabilities.

```
npm install
npm test
```

Tests are powered by [Vitest](https://vitest.dev) with jsdom. They run automatically on every push and pull request via GitHub Actions (see `.github/workflows/test.yml`).

## Running GitHub Actions Locally

You can run the CI workflow locally using [`act`](https://github.com/nektos/act), which executes GitHub Actions workflows inside Docker containers.

**Prerequisites:**

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or equivalent) — must be running
- [`act`](https://github.com/nektos/act#installation) CLI

Install `act` on macOS:
```
brew install act
```

**Run the test workflow:**
```
act push -P ubuntu-latest=catthehacker/ubuntu:act-latest
```

This pulls a lightweight Ubuntu image and runs the same test job that GitHub Actions runs on push/PR. The `-P` flag specifies the runner image — without it, `act` will prompt you to choose one interactively.

## How to Add a New Post

1. Create a new `.yml` file in the `posts/` folder (e.g. `posts/my-new-post.yml`):

```yaml
title: "My New Post"
date: "2025-03-20"
slug: "my-new-post"
tags: [programming, life]
excerpt: "A brief summary of this post."
body: |
  # My New Post

  Write your post content here in **Markdown**.

  You can use headings, lists, code blocks, and all standard Markdown features.
```

2. Add the slug to `posts/index.json`:

```json
["my-first-post", "my-new-post"]
```

That's it. Commit and push — the blog will pick it up automatically.

## How to Enable Comments

Comments are powered by [Utterances](https://utteranc.es), which maps each post to a GitHub Issue.

**Install the Utterances app:**

1. Go to [https://github.com/apps/utterances](https://github.com/apps/utterances)
2. Click **Install**
3. Select **Only select repositories** and choose `marcosmcb/marcosmcb.github.io`
4. Confirm the installation

**Requirements:**

- The repository must be **public** (Utterances does not work on private repos)
- No further configuration needed — the `repo` attribute in `post.html` is already set.

Visitors can comment by logging in with their GitHub account. You manage comments directly through GitHub Issues on the repo.

> If you ever want to open comments to non-GitHub users, consider switching to [Giscus](https://giscus.app) (uses GitHub Discussions instead) — it's a near-identical drop-in alternative.

## How to Deploy to GitHub Pages

1. Push this repository to GitHub.
2. Go to **Settings > Pages** in your repo.
3. Under **Source**, select the branch you want to deploy from (e.g. `main`) and set the folder to `/ (root)`.
4. Save. GitHub Pages will publish your site at `https://<username>.github.io/<repo>/`.

If you're using a custom domain, add a `CNAME` file with your domain name.
