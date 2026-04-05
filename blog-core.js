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
    var rawHtml = marked.parse(markdown || '');
    return DOMPurify.sanitize(rawHtml, {
      ADD_TAGS: ['iframe'],
      ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling'],
    });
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
