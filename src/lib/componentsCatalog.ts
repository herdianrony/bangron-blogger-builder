import type { BloggerSection, SkinVariable } from './bloggerEngine';

export interface FrameworkComponentSnippet {
  id: string;
  name: string;
  category: 'section' | 'includable' | 'head' | 'tokens';
  description: string;
  section?: BloggerSection;
  includable?: { id: string; varName?: string; content: string };
  headMarkup?: string;
  variables?: SkinVariable[];
  cssSnippet?: string;
}

export const FRAMEWORK_COMPONENTS: FrameworkComponentSnippet[] = [
  {
    id: 'comp-nav-header',
    name: 'Navigation Header Section',
    category: 'section',
    description: 'daisyUI horizontal navbar menu ready for Blogger Layouts v3.',
    section: {
      id: 'navbar',
      className: 'navbar-section',
      showaddelement: 'yes',
      widgets: [
        {
          id: 'PageList2',
          type: 'PageList',
          title: 'Primary Menu',
          locked: false,
          includables: [
            {
              id: 'main',
              content: `<nav aria-label='Main Navigation' class='mb-4'>
  <ul class='menu menu-horizontal bg-base-100 border border-base-300 rounded-box w-full px-2'>
    <b:loop values='data:links' var='link'>
      <li><a class='font-medium' expr:href='data:link.href'><data:link.title/></a></li>
    </b:loop>
  </ul>
</nav>`,
            },
          ],
        },
      ],
    },
  },
  {
    id: 'comp-sidebar-labels',
    name: 'Topic Labels Rail',
    category: 'section',
    description: 'daisyUI card section displaying blog category labels.',
    section: {
      id: 'aside-rail',
      className: 'aside-rail',
      showaddelement: 'yes',
      widgets: [
        {
          id: 'Label2',
          type: 'Label',
          title: 'Topics',
          locked: false,
          includables: [
            {
              id: 'main',
              content: `<aside class='card bg-base-100 border border-base-300'>
  <div class='card-body p-4'>
    <h3 class='font-semibold text-sm mb-2'><data:title/></h3>
    <div class='flex flex-wrap gap-1.5'>
      <b:loop values='data:labels' var='label'>
        <a class='btn btn-xs btn-outline' expr:href='data:label.url'><data:label.name/></a>
      </b:loop>
    </div>
  </div>
</aside>`,
            },
          ],
        },
      ],
    },
  },
  {
    id: 'comp-breadcrumb-includable',
    name: 'Post Breadcrumb Trail',
    category: 'includable',
    description: 'daisyUI breadcrumbs includable for single-post views.',
    includable: {
      id: 'breadcrumbs',
      varName: 'post',
      content: `<div class='breadcrumbs text-xs mb-3'>
  <ul>
    <li><a expr:href='data:blog.homepageUrl'>Home</a></li>
    <li><data:post.title/></li>
  </ul>
</div>`,
    },
  },
  {
    id: 'comp-post-meta-includable',
    name: 'Author & Timestamp Meta',
    category: 'includable',
    description: 'Clean typographic post byline and publication date partial.',
    includable: {
      id: 'postMeta',
      varName: 'post',
      content: `<div class='text-xs text-base-content/60'>
  <span><data:post.author/></span>
  <span aria-hidden='true'> · </span>
  <time><data:post.timestamp/></time>
</div>`,
    },
  },
  {
    id: 'comp-seo-head',
    name: 'OpenGraph & Canonical Head Tags',
    category: 'head',
    description: 'Adds dynamic canonical link and OpenGraph title/description bindings.',
    headMarkup: `<link expr:href='data:blog.canonicalUrl' rel='canonical'/>
<meta expr:content='data:blog.pageTitle' property='og:title'/>
<meta expr:content='data:blog.metaDescription' property='og:description'/>
<meta content='article' property='og:type'/>`,
  },
  {
    id: 'comp-daisy-cdn',
    name: 'daisyUI 5 + Tailwind v4 CDN Stack',
    category: 'head',
    description: 'Inserts the default daisyUI 5 stylesheet, themes.css, and Tailwind v4 browser script.',
    headMarkup: `<link href='https://cdn.jsdelivr.net/npm/daisyui@5' rel='stylesheet' type='text/css'/>
<script src='https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4'></script>
<link href='https://cdn.jsdelivr.net/npm/daisyui@5/themes.css' rel='stylesheet' type='text/css'/>`,
  },
];
