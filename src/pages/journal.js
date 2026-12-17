(function (App) {
  'use strict';

  App.initJournalIndex = function initJournalIndex() {
    const root = document.getElementById('journal-root');
    if (!root) return;
    const journal = App.SITE.journal || { eyebrow: 'Journal', heading: 'Journal', lede: '' };
    const posts = Array.isArray(App.POSTS) ? App.POSTS : [];
    root.innerHTML = `
      <section class="page-hero">
        <p class="eyebrow">${journal.eyebrow}</p>
        <h1>${journal.heading}</h1>
        <p class="lede">${journal.lede}</p>
      </section>
      <section class="section" aria-label="Journal entries">
        <h2 class="sr-only">Journal entries</h2>
        <div class="journal-grid">${posts.map((post) => App.blogCard(post, true)).join('')}</div>
      </section>
    `;
  };

  App.initJournalPost = function initJournalPost(store) {
    const root = document.getElementById('post-root');
    if (!root) return;
    const posts = Array.isArray(App.POSTS) ? App.POSTS : [];
    const post = posts.find((entry) => entry.slug === document.body.dataset.post);
    if (!post) {
      root.innerHTML = `
        <header class="article-hero">
          <h1>Note not found</h1>
          <p class="lede"><a class="text-link" href="pages/journal.html">Back to journal</a></p>
        </header>
      `;
      return;
    }
    const related = store.getItem(post.related);
    const paragraphs = Array.isArray(post.body) ? post.body : [post.body];
    const quoteAfter = paragraphs[0];
    const rest = paragraphs.slice(1);

    root.innerHTML = `
      <header class="article-hero">
        <p class="article-meta">
          <span>${post.category}</span>
          <span>${post.date}</span>
          <span>${post.readTime}</span>
        </p>
        <h1>${post.title}</h1>
        <p class="lede">${post.excerpt}</p>
        ${
          related
            ? `<div class="article-media media-tile" style="--tint: ${related.tint}">
                <img src="${related.image}" alt="${related.name}" width="720" height="720" decoding="async" />
              </div>`
            : ''
        }
      </header>
      <div class="article-body">
        <div class="article-prose">
          <p>${quoteAfter}</p>
          <blockquote class="article-quote">${post.quote}</blockquote>
          ${rest.map((paragraph) => `<p>${paragraph}</p>`).join('')}
        </div>
        ${
          related
            ? `<aside class="article-aside" aria-label="Related item">
                <h2 class="article-aside__label">Mentioned in this note</h2>
                ${App.itemCard(related, store.getState())}
              </aside>`
            : ''
        }
      </div>
    `;
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
