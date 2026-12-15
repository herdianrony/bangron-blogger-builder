import type { TemplateProject } from './bloggerEngine';

export const TEMPLATE_PRESETS: TemplateProject[] = [
  {
    id: 'minimal-journal',
    name: 'Minimal Journal',
    author: 'Bangron Toolkit',
    description: 'Clean single-column editorial Blogger layout with semantic Header, Blog, and Footer sections.',
    layoutsVersion: '3',
    headMarkup: `<link href='https://fonts.googleapis.com/css2?family=Newsreader:ital,wght@0,500;0,700;1,400&amp;display=swap' rel='stylesheet'/>`,
    variables: [
      {
        name: 'body.background',
        description: 'Page Background Color',
        type: 'color',
        defaultValue: '#ffffff',
        value: '#ffffff',
      },
      {
        name: 'body.text.color',
        description: 'Primary Ink Color',
        type: 'color',
        defaultValue: '#0f172a',
        value: '#0f172a',
      },
      {
        name: 'accent.color',
        description: 'Link and Accent Color',
        type: 'color',
        defaultValue: '#1d4ed8',
        value: '#1d4ed8',
      },
      {
        name: 'content.width',
        description: 'Reading Measure Width',
        type: 'length',
        defaultValue: '740px',
        value: '740px',
      },
    ],
    skinCss: `body {
  margin: 0;
  background: $(body.background);
  color: $(body.text.color);
  font-family: system-ui, -apple-system, sans-serif;
  line-height: 1.65;
}
.site-shell {
  max-width: $(content.width);
  margin: 0 auto;
  padding: 2.5rem 1.5rem;
}
a {
  color: $(accent.color);
  text-decoration: none;
}
a:hover {
  text-decoration: underline;
}
.post-card {
  padding: 2rem 0;
  border-bottom: 1px solid #e2e8f0;
}
.post-title {
  margin: 0 0 0.5rem;
  font-size: 1.75rem;
  line-height: 1.25;
}`,
    sections: [
      {
        id: 'header',
        className: 'header-section',
        showaddelement: 'no',
        maxwidgets: '1',
        widgets: [
          {
            id: 'Header1',
            type: 'Header',
            title: 'Site Header',
            locked: true,
            includables: [
              {
                id: 'main',
                content: `<header class='site-header'>
  <h1 class='site-title'>
    <a expr:href='data:blog.homepageUrl'><data:title/></a>
  </h1>
  <b:if cond='data:description'>
    <p class='site-tagline'><data:description/></p>
  </b:if>
</header>`,
              },
            ],
          },
        ],
      },
      {
        id: 'main',
        className: 'main-section',
        showaddelement: 'yes',
        widgets: [
          {
            id: 'Blog1',
            type: 'Blog',
            title: 'Blog Posts',
            locked: true,
            includables: [
              {
                id: 'main',
                content: `<main class='posts-feed'>
  <b:loop values='data:posts' var='post'>
    <b:include data='post' name='postCard'/>
  </b:loop>
</main>`,
              },
              {
                id: 'postCard',
                varName: 'post',
                content: `<article class='post-card'>
  <h2 class='post-title'>
    <a expr:href='data:post.url'><data:post.title/></a>
  </h2>
  <div class='post-meta'><data:post.timestamp/></div>
  <div class='post-body'><data:post.body/></div>
</article>`,
              },
            ],
          },
        ],
      },
      {
        id: 'footer',
        className: 'footer-section',
        showaddelement: 'yes',
        widgets: [
          {
            id: 'Attribution1',
            type: 'Attribution',
            title: 'Footer Attribution',
            locked: false,
            includables: [
              {
                id: 'main',
                content: `<footer class='site-footer'>
  <p><data:copyright/></p>
</footer>`,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'editorial-magazine',
    name: 'Editorial Magazine Grid',
    author: 'Bangron Toolkit',
    description: 'Two-column publication layout with navigation bar, main feed, and sidebar gadget rail.',
    layoutsVersion: '3',
    headMarkup: `<meta content='summary_large_image' name='twitter:card'/>`,
    variables: [
      {
        name: 'surface.bg',
        description: 'Canvas Background',
        type: 'color',
        defaultValue: '#f8fafc',
        value: '#f8fafc',
      },
      {
        name: 'brand.primary',
        description: 'Primary Brand Accent',
        type: 'color',
        defaultValue: '#0f766e',
        value: '#0f766e',
      },
      {
        name: 'grid.gap',
        description: 'Column Gap',
        type: 'length',
        defaultValue: '2rem',
        value: '2rem',
      },
    ],
    skinCss: `body {
  margin: 0;
  background: $(surface.bg);
  color: #1e293b;
  font-family: system-ui, sans-serif;
}
.site-shell {
  max-width: 1120px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: $(grid.gap);
}
#header, #nav {
  grid-column: 1 / -1;
}
.nav-links {
  display: flex;
  gap: 1.25rem;
  list-style: none;
  padding: 0;
}
.nav-links a {
  color: $(brand.primary);
  font-weight: 600;
}`,
    sections: [
      {
        id: 'header',
        className: 'header-bar',
        showaddelement: 'no',
        maxwidgets: '1',
        widgets: [
          {
            id: 'Header1',
            type: 'Header',
            title: 'Publication Masthead',
            locked: true,
            includables: [
              {
                id: 'main',
                content: `<header class='masthead'>
  <h1><a expr:href='data:blog.homepageUrl'><data:title/></a></h1>
</header>`,
              },
            ],
          },
        ],
      },
      {
        id: 'nav',
        className: 'primary-nav',
        showaddelement: 'yes',
        widgets: [
          {
            id: 'PageList1',
            type: 'PageList',
            title: 'Pages Navigation',
            locked: false,
            includables: [
              {
                id: 'main',
                content: `<nav aria-label='Primary'>
  <ul class='nav-links'>
    <b:loop values='data:links' var='link'>
      <li><a expr:href='data:link.href'><data:link.title/></a></li>
    </b:loop>
  </ul>
</nav>`,
              },
            ],
          },
        ],
      },
      {
        id: 'main',
        className: 'content-column',
        showaddelement: 'yes',
        widgets: [
          {
            id: 'Blog1',
            type: 'Blog',
            title: 'Articles Feed',
            locked: true,
            includables: [
              {
                id: 'main',
                content: `<main>
  <b:loop values='data:posts' var='post'>
    <article class='article-item'>
      <h2><a expr:href='data:post.url'><data:post.title/></a></h2>
      <div><data:post.snippet/></div>
    </article>
  </b:loop>
</main>`,
              },
            ],
          },
        ],
      },
      {
        id: 'sidebar',
        className: 'sidebar-rail',
        showaddelement: 'yes',
        widgets: [
          {
            id: 'PopularPosts1',
            type: 'PopularPosts',
            title: 'Most Read',
            locked: false,
            includables: [
              {
                id: 'main',
                content: `<aside class='widget-popular'>
  <h3><data:title/></h3>
  <ul>
    <b:loop values='data:posts' var='post'>
      <li><a expr:href='data:post.href'><data:post.title/></a></li>
    </b:loop>
  </ul>
</aside>`,
              },
            ],
          },
          {
            id: 'Label1',
            type: 'Label',
            title: 'Topics',
            locked: false,
            includables: [
              {
                id: 'main',
                content: `<aside class='widget-labels'>
  <h3><data:title/></h3>
  <b:loop values='data:labels' var='label'>
    <a expr:href='data:label.url'><data:label.name/></a>
  </b:loop>
</aside>`,
              },
            ],
          },
        ],
      },
    ],
  },
];
