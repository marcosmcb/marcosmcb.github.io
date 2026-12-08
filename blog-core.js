globalThis.Blog = (function () {
  function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function parsePost(yamlText) {
    return jsyaml.load(yamlText);
  }

  function sortPostsByDate(posts) {
    return posts.slice().sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });
  }

  function renderPostListHTML(posts) {
    if (!posts || posts.length === 0) {
      return '<p class="loading">No posts yet.</p>';
    }

    var sorted = sortPostsByDate(posts);
    var html = '<ul class="post-list">';
    sorted.forEach(function (post) {
      html += '<li class="post-list-item">';
      html += '<div class="post-list-date">' + escapeHtml(post.date) + '</div>';
      html += '<h2 class="post-list-title"><a href="post.html?slug=' + encodeURIComponent(post.slug) + '">' + escapeHtml(post.title) + '</a></h2>';
      if (post.excerpt) {
        html += '<p class="post-list-excerpt">' + escapeHtml(post.excerpt) + '</p>';
      }
      html += '</li>';
    });
    html += '</ul>';
    return html;
  }

  function renderPostHeaderHTML(post) {
    var html = '<div class="post-header">';
    html += '<h1 class="post-title">' + escapeHtml(post.title) + '</h1>';
    html += '<div class="post-date">' + escapeHtml(post.date) + '</div>';
    if (post.tags && post.tags.length) {
      html += '<div class="post-tags">';
      post.tags.forEach(function (tag) {
        html += '<span class="post-tag">' + escapeHtml(tag) + '</span>';
      });
      html += '</div>';
    }
    html += '</div>';
    return html;
  }

  function renderPostBodyHTML(markdown) {
    var mermaidBlocks = [];
    var placeholderIndex = 0;

    var processed = (markdown || '').replace(/(?:^|\n)\s*<div class="mermaid">\s*([\s\S]*?)<\/div>/gi, function (match, content) {
      var placeholder = '%%MERMAID_' + placeholderIndex + '%%';
      mermaidBlocks.push({ placeholder: placeholder, content: content.trim() });
      placeholderIndex++;
      return placeholder;
    });

    var rawHtml = marked.parse(processed);
    var sanitized = DOMPurify.sanitize(rawHtml, {
      ADD_TAGS: ['iframe'],
      ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling'],
    });

    mermaidBlocks.forEach(function (block) {
      var restoreBlock = function () {
        return '<div class="mermaid">' + escapeHtml(block.content) + '</div>';
      };
      sanitized = sanitized.replace('<p>' + block.placeholder + '</p>', restoreBlock);
      sanitized = sanitized.replace(block.placeholder, restoreBlock);
    });

    return sanitized;
  }

  return {
    escapeHtml: escapeHtml,
    parsePost: parsePost,
    sortPostsByDate: sortPostsByDate,
    renderPostListHTML: renderPostListHTML,
    renderPostHeaderHTML: renderPostHeaderHTML,
    renderPostBodyHTML: renderPostBodyHTML,
  };
})();

globalThis.BlogTheme = (function () {
  var SUN_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';

  var MOON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  function isDarkMode() {
    var theme = document.documentElement.getAttribute('data-theme');
    if (theme === 'dark') return true;
    if (theme === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function initTheme() {
    var saved = localStorage.getItem('theme');
    if (saved) {
      document.documentElement.setAttribute('data-theme', saved);
    }
    var btn = document.getElementById('theme-toggle');
    if (btn) updateToggleIcon(btn);
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute('data-theme');
    var next = (current === 'dark') ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    var btn = document.getElementById('theme-toggle');
    if (btn) updateToggleIcon(btn);
    var commentsDiv = document.getElementById('comments');
    if (commentsDiv) {
      var iframe = commentsDiv.querySelector('iframe');
      if (iframe) iframe.remove();
      var params = new URLSearchParams(window.location.search);
      var slug = params.get('slug');
      if (slug) loadUtterances(slug);
    }
  }

  function updateToggleIcon(btn) {
    btn.innerHTML = isDarkMode() ? SUN_SVG : MOON_SVG;
  }

  function loadUtterances(slug) {
    var commentsDiv = document.getElementById('comments');
    if (!commentsDiv) return;
    var iframe = commentsDiv.querySelector('iframe');
    if (iframe) iframe.remove();
    var script = document.createElement('script');
    script.src = 'https://utteranc.es/client.js';
    script.setAttribute('repo', 'marcosmcb/marcosmcb.github.io');
    script.setAttribute('issue-term', 'pathname');
    script.setAttribute('theme', isDarkMode() ? 'github-dark' : 'github-light');
    script.setAttribute('crossorigin', 'anonymous');
    script.async = true;
    commentsDiv.appendChild(script);
  }

  return {
    isDarkMode: isDarkMode,
    initTheme: initTheme,
    toggleTheme: toggleTheme,
    updateToggleIcon: updateToggleIcon,
    loadUtterances: loadUtterances,
    SUN_SVG: SUN_SVG,
    MOON_SVG: MOON_SVG,
  };
})();
