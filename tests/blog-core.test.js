import { describe, it, expect, beforeAll } from 'vitest';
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
});
