(function () {
  var CDN = [
    {
      src: 'https://cdn.jsdelivr.net/npm/js-yaml@4.1.0/dist/js-yaml.min.js',
      integrity: 'sha384-+pxiN6T7yvpryuJmE1gM9PX7yQit15auDb+ZwwvJOd/4be2Cie5/IuVXgQb/S9du',
    },
    {
      src: 'https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js',
      integrity: 'sha384-948ahk4ZmxYVYOc+rxN1H2gM1EJ2Duhp7uHtZ4WSLkV4Vtx5MUqnV+l7u9B+jFv+',
    },
    {
      src: 'https://cdn.jsdelivr.net/npm/dompurify@3.2.4/dist/purify.min.js',
      integrity: 'sha384-eEu5CTj3qGvu9PdJuS+YlkNi7d2XxQROAFYOr59zgObtlcux1ae1Il3u7jvdCSWu',
    },
  ];

  var MERMAID_CDN = {
    src: 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js',
    integrity: 'sha384-1CMXl090wj8Dd6YfnzSQUOgWbE6suWCaenYG7pox5AX7apTpY3PmJMeS2oPql4Gk',
  };

  function loadScript(entry, fallback) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = entry.src;
      if (entry.integrity) s.integrity = entry.integrity;
      s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = function () {
        if (entry.integrity && !fallback) {
          loadScript(entry, true).then(resolve).catch(reject);
        } else {
          reject(new Error('Failed to load ' + entry.src));
        }
      };
      document.head.appendChild(s);
    });
  }

  function loadDependencies() {
    var tasks = CDN.map(function (entry) {
      return loadScript(entry).catch(function (err) {
        console.warn('CDN integrity check failed, retrying without:', entry.src);
        return loadScript({ src: entry.src }, true);
      });
    });
    return Promise.all(tasks);
  }

  function fetchText(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error('Failed to load ' + url);
      return res.text();
    });
  }

  function renderPostList() {
    var container = document.getElementById('post-list');
    if (!container) return;

    fetchText('posts/index.json').then(function (indexText) {
      var slugs = JSON.parse(indexText);
      var posts = [];
      var pending = slugs.map(function (slug) {
        return fetchText('posts/' + slug + '.yml').then(function (text) {
          posts.push(Blog.parsePost(text));
        });
      });

      return Promise.all(pending).then(function () {
        container.innerHTML = Blog.renderPostListHTML(posts);
      });
    }).catch(function (err) {
      container.innerHTML = '<p class="error">Could not load posts.</p>';
      console.error(err);
    });
  }

  function renderSinglePost() {
    var container = document.getElementById('post-content');
    if (!container) return;

    var params = new URLSearchParams(window.location.search);
    var slug = params.get('slug');

    if (!slug) {
      container.innerHTML = '<p class="error">No post specified. <a href="index.html">Go home</a>.</p>';
      return;
    }

    fetchText('posts/' + slug + '.yml').then(function (text) {
      var post = Blog.parsePost(text);

      var html = Blog.renderPostHeaderHTML(post);
      html += '<div class="post-body">' + Blog.renderPostBodyHTML(post.body) + '</div>';
      container.innerHTML = html;

      loadMermaid();
      BlogTheme.loadUtterances(slug);
    }).catch(function (err) {
      container.innerHTML = '<p class="error">Post not found. <a href="index.html">Go home</a>.</p>';
      console.error(err);
    });
  }

  function loadMermaid() {
    var diagrams = document.querySelectorAll('.mermaid');
    if (diagrams.length === 0) return Promise.resolve();

    return loadScript(MERMAID_CDN).then(function () {
      mermaid.initialize({ startOnLoad: false, theme: BlogTheme.isDarkMode() ? 'dark' : 'neutral' });
      return mermaid.run();
    });
  }

  BlogTheme.initTheme();

  var toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', BlogTheme.toggleTheme);
  }

  loadDependencies().then(function () {
    if (document.getElementById('post-list')) {
      renderPostList();
    } else if (document.getElementById('post-content')) {
      renderSinglePost();
    }
  }).catch(function (err) {
    console.error('Failed to load dependencies:', err);
  });
})();
