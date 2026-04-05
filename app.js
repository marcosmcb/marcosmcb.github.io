(function () {
  var CDN = [
    {
      src: 'https://cdn.jsdelivr.net/npm/js-yaml@4.1.0/dist/js-yaml.min.js',
      integrity: 'sha384-+pxiN6T7yvpryuJmE1gM9PX7yQit15auDb+ZwwvJOd/4be2Cie5/IuVXgQb/S9du',
    },
    {
      src: 'https://cdn.jsdelivr.net/npm/marked@15.0.6/marked.min.js',
      integrity: 'sha384-b5hg04N6F0rvyz1a/GVoPPY0JcqGTARCmEuFCqwQKX3zq7LsxhV+n+6Ykh2pQOCH',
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

  function loadScript(entry) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = entry.src;
      s.integrity = entry.integrity;
      s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function loadDependencies() {
    return Promise.all(CDN.map(loadScript));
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
      loadUtterances(slug);
    }).catch(function (err) {
      container.innerHTML = '<p class="error">Post not found. <a href="index.html">Go home</a>.</p>';
      console.error(err);
    });
  }

  function loadMermaid() {
    var diagrams = document.querySelectorAll('.mermaid');
    if (diagrams.length === 0) return Promise.resolve();

    return loadScript(MERMAID_CDN).then(function () {
      mermaid.initialize({ startOnLoad: false, theme: 'neutral' });
      return mermaid.run();
    });
  }

  function loadUtterances(slug) {
    var commentsDiv = document.getElementById('comments');
    if (!commentsDiv) return;

    var script = document.createElement('script');
    script.src = 'https://utteranc.es/client.js';
    script.setAttribute('repo', 'marcosmcb/marcosmcb.github.io');
    script.setAttribute('issue-term', 'pathname');
    script.setAttribute('theme', 'github-light');
    script.setAttribute('crossorigin', 'anonymous');
    script.async = true;
    commentsDiv.appendChild(script);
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
