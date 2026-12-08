import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import jsyaml from 'js-yaml';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');

globalThis.jsyaml = jsyaml;
globalThis.marked = marked;
globalThis.DOMPurify = DOMPurify(dom.window);

const blogCorePath = path.resolve(__dirname, '../blog-core.js');
const blogCoreSrc = fs.readFileSync(blogCorePath, 'utf-8');

beforeAll(() => {
  const fn = new Function(blogCoreSrc);
  fn.call(globalThis);
});

describe('Blog.escapeHtml', () => {
  it('escapes angle brackets', () => {
    expect(globalThis.Blog.escapeHtml('<div>')).toBe('&lt;div&gt;');
  });

  it('escapes ampersands', () => {
    expect(globalThis.Blog.escapeHtml('rock & roll')).toBe('rock &amp; roll');
  });

  it('escapes double quotes', () => {
    expect(globalThis.Blog.escapeHtml('say "hello"')).toBe('say &quot;hello&quot;');
  });

  it('escapes single quotes', () => {
    expect(globalThis.Blog.escapeHtml("it's")).toBe('it&#039;s');
  });

  it('escapes script tags', () => {
    expect(globalThis.Blog.escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('passes plain text through unchanged', () => {
    expect(globalThis.Blog.escapeHtml('Hello world')).toBe('Hello world');
  });

  it('handles non-string input', () => {
    expect(globalThis.Blog.escapeHtml(null)).toBe('');
    expect(globalThis.Blog.escapeHtml(undefined)).toBe('');
    expect(globalThis.Blog.escapeHtml(42)).toBe('');
  });
});

describe('Blog.parsePost', () => {
  it('parses valid YAML into an object', () => {
    const yaml = `
title: "Test Post"
date: "2025-01-01"
slug: "test-post"
tags: [tech]
excerpt: "Summary"
body: |
  Hello world
`;
    const post = globalThis.Blog.parsePost(yaml);
    expect(post.title).toBe('Test Post');
    expect(post.date).toBe('2025-01-01');
    expect(post.slug).toBe('test-post');
    expect(post.tags).toEqual(['tech']);
    expect(post.excerpt).toBe('Summary');
    expect(post.body).toContain('Hello world');
  });
});

describe('Blog.sortPostsByDate', () => {
  it('sorts posts newest-first', () => {
    const posts = [
      { title: 'A', date: '2025-01-01' },
      { title: 'B', date: '2025-03-01' },
      { title: 'C', date: '2025-02-01' },
    ];
    const sorted = globalThis.Blog.sortPostsByDate(posts);
    expect(sorted[0].title).toBe('B');
    expect(sorted[1].title).toBe('C');
    expect(sorted[2].title).toBe('A');
  });

  it('does not mutate the original array', () => {
    const posts = [
      { title: 'A', date: '2025-01-01' },
      { title: 'B', date: '2025-03-01' },
    ];
    globalThis.Blog.sortPostsByDate(posts);
    expect(posts[0].title).toBe('A');
    expect(posts[1].title).toBe('B');
  });
});

describe('Blog.renderPostListHTML', () => {
  it('returns a loading message for empty list', () => {
    const html = globalThis.Blog.renderPostListHTML([]);
    expect(html).toContain('No posts yet');
  });

  it('renders a single post with date, title, excerpt, and link', () => {
    const posts = [
      { title: 'Hello', date: '2025-01-15', slug: 'hello', excerpt: 'A summary' },
    ];
    const html = globalThis.Blog.renderPostListHTML(posts);
    expect(html).toContain('2025-01-15');
    expect(html).toContain('Hello');
    expect(html).toContain('A summary');
    expect(html).toContain('post.html?slug=hello');
  });

  it('escapes XSS in title', () => {
    const posts = [
      { title: '<script>alert(1)</script>', date: '2025-01-01', slug: 'xss', excerpt: 'bad' },
    ];
    const html = globalThis.Blog.renderPostListHTML(posts);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('renders multiple posts sorted newest-first', () => {
    const posts = [
      { title: 'Old', date: '2025-01-01', slug: 'old', excerpt: 'old post' },
      { title: 'New', date: '2025-06-01', slug: 'new', excerpt: 'new post' },
    ];
    const html = globalThis.Blog.renderPostListHTML(posts);
    const newIndex = html.indexOf('New');
    const oldIndex = html.indexOf('Old');
    expect(newIndex).toBeLessThan(oldIndex);
  });
});

describe('Blog.renderPostHeaderHTML', () => {
  it('renders title, date, and tags', () => {
    const post = { title: 'My Post', date: '2025-03-20', tags: ['tech', 'life'] };
    const html = globalThis.Blog.renderPostHeaderHTML(post);
    expect(html).toContain('My Post');
    expect(html).toContain('2025-03-20');
    expect(html).toContain('tech');
    expect(html).toContain('life');
  });

  it('renders without tags when none provided', () => {
    const post = { title: 'Solo', date: '2025-01-01' };
    const html = globalThis.Blog.renderPostHeaderHTML(post);
    expect(html).toContain('Solo');
    expect(html).toContain('2025-01-01');
    expect(html).not.toContain('post-tag');
  });

  it('escapes XSS in title', () => {
    const post = { title: '<img onerror="alert(1)">', date: '2025-01-01', tags: ['<b>bold</b>'] };
    const html = globalThis.Blog.renderPostHeaderHTML(post);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;img');
    expect(html).toContain('&lt;b&gt;');
  });
});

describe('Blog.renderPostBodyHTML', () => {
  it('renders markdown to HTML', () => {
    const html = globalThis.Blog.renderPostBodyHTML('**bold** and *italic*');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
  });

  it('renders headings', () => {
    const html = globalThis.Blog.renderPostBodyHTML('# Hello');
    expect(html).toContain('<h1');
    expect(html).toContain('Hello');
  });

  it('renders code blocks', () => {
    const html = globalThis.Blog.renderPostBodyHTML('```\nconst x = 1;\n```');
    expect(html).toContain('<code');
  });

  it('strips script tags', () => {
    const html = globalThis.Blog.renderPostBodyHTML('<script>alert("xss")</script>\n\nHello');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('alert');
  });

  it('strips event handlers', () => {
    const html = globalThis.Blog.renderPostBodyHTML('<img src="x" onerror="alert(1)">');
    expect(html).not.toContain('onerror');
  });

  it('allows safe iframes for YouTube embeds', () => {
    const md = '<iframe src="https://www.youtube.com/embed/abc123" title="Test" frameborder="0" allowfullscreen></iframe>';
    const html = globalThis.Blog.renderPostBodyHTML(md);
    expect(html).toContain('<iframe');
    expect(html).toContain('youtube.com');
  });

  it('renders empty string for empty input', () => {
    const html = globalThis.Blog.renderPostBodyHTML('');
    expect(html).toBe('');
  });

  it('preserves mermaid blocks without markdown processing', () => {
    const md = 'Hello\n\n<div class="mermaid">\nflowchart TD\nA --> B\n</div>\n\nBye';
    const html = globalThis.Blog.renderPostBodyHTML(md);
    const container = document.createElement('div');
    container.innerHTML = html;
    expect(html).toContain('<div class="mermaid">');
    expect(container.querySelector('.mermaid').textContent).toBe('flowchart TD\nA --> B');
    expect(html).not.toContain('%%MERMAID');
  });

  it('handles multiple mermaid blocks', () => {
    const md = '<div class="mermaid">\nflowchart TD\nA --> B\n</div>\n\ntext\n\n<div class="mermaid">\nsequenceDiagram\nX->>Y: hello\n</div>';
    const html = globalThis.Blog.renderPostBodyHTML(md);
    const container = document.createElement('div');
    container.innerHTML = html;
    expect(Array.from(container.querySelectorAll('.mermaid'), (block) => block.textContent)).toEqual([
      'flowchart TD\nA --> B',
      'sequenceDiagram\nX->>Y: hello',
    ]);
  });

  it('preserves mermaid content with arrows and special characters', () => {
    const md = '\n<div class="mermaid">\nsequenceDiagram\nReader->>Browser: Opens page\nBrowser-->>Reader: Shows content\n</div>\n';
    const html = globalThis.Blog.renderPostBodyHTML(md);
    const container = document.createElement('div');
    container.innerHTML = html;
    expect(container.querySelector('.mermaid').textContent).toBe(
      'sequenceDiagram\nReader->>Browser: Opens page\nBrowser-->>Reader: Shows content',
    );
    expect(html).not.toContain('<p>');
  });

  it('keeps HTML in mermaid blocks as text rather than active elements', () => {
    const source = 'flowchart TD\nA["<img src=x onerror=alert(1)>"] --> B';
    const html = globalThis.Blog.renderPostBodyHTML('<div class="mermaid">\n' + source + '\n</div>');
    const container = document.createElement('div');
    container.innerHTML = html;
    const block = container.querySelector('.mermaid');
    expect(block.textContent).toBe(source);
    expect(block.children).toHaveLength(0);
    expect(container.querySelector('[onerror]')).toBeNull();
  });

  it('preserves literal replacement tokens and HTML characters in diagram text', () => {
    const source = 'flowchart TD\nA["$& <value> & price"] --> B';
    const html = globalThis.Blog.renderPostBodyHTML('<div class="mermaid">\n' + source + '\n</div>');
    const container = document.createElement('div');
    container.innerHTML = html;
    expect(container.querySelector('.mermaid').textContent).toBe(source);
    expect(html).not.toContain('%%MERMAID');
  });
});

describe('BlogTheme.isDarkMode', () => {
  let originalTheme;
  let originalMatchMedia;

  beforeEach(() => {
    originalTheme = document.documentElement.getAttribute('data-theme');
    originalMatchMedia = globalThis.matchMedia;
    globalThis.localStorage = {
      store: new Map(),
      getItem(key) { return this.store.get(key) ?? null; },
      setItem(key, val) { this.store.set(key, String(val)); },
      removeItem(key) { this.store.delete(key); },
      clear() { this.store.clear(); },
    };
  });

  afterEach(() => {
    if (originalTheme === null) {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', originalTheme);
    }
    globalThis.matchMedia = originalMatchMedia;
  });

  it('returns true when data-theme is dark', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    expect(globalThis.BlogTheme.isDarkMode()).toBe(true);
  });

  it('returns false when data-theme is light', () => {
    document.documentElement.setAttribute('data-theme', 'light');
    expect(globalThis.BlogTheme.isDarkMode()).toBe(false);
  });

  it('falls back to prefers-color-scheme when no explicit theme', () => {
    document.documentElement.removeAttribute('data-theme');
    globalThis.matchMedia = (query) => ({
      matches: query.includes('dark'),
    });
    expect(globalThis.BlogTheme.isDarkMode()).toBe(true);
  });

  it('returns false for light system preference', () => {
    document.documentElement.removeAttribute('data-theme');
    globalThis.matchMedia = () => ({ matches: false });
    expect(globalThis.BlogTheme.isDarkMode()).toBe(false);
  });
});

describe('BlogTheme.initTheme', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
    globalThis.localStorage = {
      store: new Map(),
      getItem(key) { return this.store.get(key) ?? null; },
      setItem(key, val) { this.store.set(key, String(val)); },
      removeItem(key) { this.store.delete(key); },
      clear() { this.store.clear(); },
    };
  });

  it('applies saved theme from localStorage', () => {
    globalThis.localStorage.setItem('theme', 'dark');
    globalThis.BlogTheme.initTheme();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('does not set data-theme when no saved preference', () => {
    globalThis.BlogTheme.initTheme();
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });
});

describe('BlogTheme.toggleTheme', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
    globalThis.localStorage = {
      store: new Map(),
      getItem(key) { return this.store.get(key) ?? null; },
      setItem(key, val) { this.store.set(key, String(val)); },
      removeItem(key) { this.store.delete(key); },
      clear() { this.store.clear(); },
    };
  });

  it('switches from no theme to dark', () => {
    globalThis.BlogTheme.toggleTheme();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(globalThis.localStorage.getItem('theme')).toBe('dark');
  });

  it('switches from dark to light', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    globalThis.BlogTheme.toggleTheme();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(globalThis.localStorage.getItem('theme')).toBe('light');
  });

  it('switches from light to dark', () => {
    document.documentElement.setAttribute('data-theme', 'light');
    globalThis.BlogTheme.toggleTheme();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(globalThis.localStorage.getItem('theme')).toBe('dark');
  });
});

describe('BlogTheme.updateToggleIcon', () => {
  let btn;

  beforeEach(() => {
    btn = { innerHTML: '' };
    document.documentElement.removeAttribute('data-theme');
    globalThis.matchMedia = () => ({ matches: false });
  });

  it('shows moon icon in light mode', () => {
    document.documentElement.setAttribute('data-theme', 'light');
    globalThis.BlogTheme.updateToggleIcon(btn);
    expect(btn.innerHTML).toBe(globalThis.BlogTheme.MOON_SVG);
  });

  it('shows sun icon in dark mode', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    globalThis.BlogTheme.updateToggleIcon(btn);
    expect(btn.innerHTML).toBe(globalThis.BlogTheme.SUN_SVG);
  });
});
