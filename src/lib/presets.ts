import { DEFAULT_STYLING_HEAD, type TemplateProject } from './bloggerEngine';

export const TEMPLATE_PRESETS: TemplateProject[] = [
  {
    id: 'minimal-journal',
    name: 'Minimal Journal',
    author: 'Bangron Toolkit',
    description: 'Clean single-column editorial Blogger layout styled with daisyUI 5 and Tailwind CSS v4.',
    layoutsVersion: '3',
    daisyTheme: 'light',
    headMarkup: DEFAULT_STYLING_HEAD,
    variables: [
      {
        name: 'content.width',
        description: 'Reading Measure Width',
        type: 'length',
        defaultValue: '760px',
        value: '760px',
      },
      {
        name: 'accent.color',
        description: 'Link Accent Override',
        type: 'color',
        defaultValue: '#1d4ed8',
        value: '#1d4ed8',
      },
    ],
    skinCss: `.site-shell {
  max-width: $(content.width);
}
.prose-link {
  color: $(accent.color);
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
                content: `<header class='border-b border-base-300 pb-6 mb-8'>
  <h1 class='text-3xl font-bold tracking-tight'>
    <a class='link link-hover' expr:href='data:blog.homepageUrl'><data:title/></a>
  </h1>
  <b:if cond='data:description'>
    <p class='mt-2 text-base-content/70 text-sm'><data:description/></p>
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
                content: `<main class='space-y-6'>
  <b:loop values='data:posts' var='post'>
    <b:include data='post' name='postCard'/>
  </b:loop>
</main>`,
              },
              {
                id: 'postCard',
                varName: 'post',
                content: `<article class='card bg-base-100 border border-base-300 shadow-xs'>
  <div class='card-body'>
    <div class='text-xs text-base-content/60'><data:post.timestamp/></div>
    <h2 class='card-title text-xl'>
      <a class='prose-link hover:underline' expr:href='data:post.url'><data:post.title/></a>
    </h2>
    <div class='text-sm text-base-content/80 leading-relaxed'><data:post.body/></div>
  </div>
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
                content: `<footer class='footer footer-center pt-8 mt-10 border-t border-base-300 text-xs text-base-content/60'>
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
    description: 'Two-column publication layout using daisyUI 5 navbar, cards, and sidebar gadgets.',
    layoutsVersion: '3',
    daisyTheme: 'corporate',
    headMarkup: `${DEFAULT_STYLING_HEAD}
<meta content='summary_large_image' name='twitter:card'/>`,
    variables: [
      {
        name: 'grid.gap',
        description: 'Column Gap',
        type: 'length',
        defaultValue: '1.5rem',
        value: '1.5rem',
      },
    ],
    skinCss: `.site-shell {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: $(grid.gap);
}
#header, #nav {
  grid-column: 1 / -1;
}
@media (max-width: 768px) {
  .site-shell {
    grid-template-columns: 1fr;
  }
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
                content: `<header class='navbar bg-base-100 border border-base-300 rounded-box px-5 py-4'>
  <div>
    <h1 class='text-2xl font-bold'><a expr:href='data:blog.homepageUrl'><data:title/></a></h1>
    <b:if cond='data:description'>
      <p class='text-xs text-base-content/70 mt-0.5'><data:description/></p>
    </b:if>
  </div>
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
                content: `<nav aria-label='Primary' class='bg-base-100 border border-base-300 rounded-box px-2'>
  <ul class='menu menu-horizontal flex-wrap gap-1'>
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
                content: `<main class='space-y-4'>
  <b:loop values='data:posts' var='post'>
    <article class='card bg-base-100 border border-base-300'>
      <div class='card-body'>
        <h2 class='card-title text-lg'>
          <a class='link link-hover' expr:href='data:post.url'><data:post.title/></a>
        </h2>
        <p class='text-sm text-base-content/75'><data:post.snippet/></p>
      </div>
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
                content: `<aside class='card bg-base-100 border border-base-300 mb-4'>
  <div class='card-body p-4'>
    <h3 class='font-semibold text-sm mb-2'><data:title/></h3>
    <ul class='menu menu-sm p-0 gap-1'>
      <b:loop values='data:posts' var='post'>
        <li><a expr:href='data:post.href'><data:post.title/></a></li>
      </b:loop>
    </ul>
  </div>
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
    ],
  },
  {
    id: 'toko-online',
    name: 'Toko Online (Katalog + WhatsApp)',
    author: 'Bangron Toolkit',
    description: 'Template storefront Blogger v3 memakai daisyUI 5 & Tailwind v4 dengan grid produk dan tombol order WhatsApp.',
    layoutsVersion: '3',
    daisyTheme: 'light',
    headMarkup: `${DEFAULT_STYLING_HEAD}
<link expr:href='data:blog.canonicalUrl' rel='canonical'/>
<meta expr:content='data:blog.pageTitle' property='og:title'/>`,
    variables: [
      {
        name: 'store.accent',
        description: 'Aksen Link Toko',
        type: 'color',
        defaultValue: '#1d4ed8',
        value: '#1d4ed8',
      },
    ],
    skinCss: `.store-link {
  color: $(store.accent);
}`,
    sections: [
      {
        id: 'header',
        className: 'store-header-section',
        showaddelement: 'no',
        maxwidgets: '1',
        widgets: [
          {
            id: 'Header1',
            type: 'Header',
            title: 'Identitas Toko',
            locked: true,
            includables: [
              {
                id: 'main',
                content: `<header class='navbar bg-base-100 border border-base-300 rounded-box px-5 py-3 mb-4'>
  <div class='flex-1'>
    <h1 class='text-xl font-bold'>
      <a class='link link-hover' expr:href='data:blog.homepageUrl'><data:title/></a>
    </h1>
    <b:if cond='data:description'>
      <p class='text-xs text-base-content/70 mt-0.5'><data:description/></p>
    </b:if>
  </div>
</header>`,
              },
            ],
          },
        ],
      },
      {
        id: 'nav',
        className: 'store-nav-section',
        showaddelement: 'yes',
        widgets: [
          {
            id: 'PageList1',
            type: 'PageList',
            title: 'Menu Toko',
            locked: false,
            includables: [
              {
                id: 'main',
                content: `<nav aria-label='Menu Toko' class='mb-4'>
  <ul class='menu menu-horizontal bg-base-100 border border-base-300 rounded-box w-full px-2'>
    <b:loop values='data:links' var='link'>
      <li><a class='font-medium text-sm' expr:href='data:link.href'><data:link.title/></a></li>
    </b:loop>
  </ul>
</nav>`,
              },
            ],
          },
        ],
      },
      {
        id: 'promo',
        className: 'store-promo-section',
        showaddelement: 'yes',
        widgets: [
          {
            id: 'HTML1',
            type: 'HTML',
            title: 'Info Pengiriman',
            locked: false,
            includables: [
              {
                id: 'main',
                content: `<section class='alert bg-base-100 border border-base-300 mb-6'>
  <div>
    <h2 class='font-bold text-base'>Katalog Produk Pilihan</h2>
    <p class='text-xs text-base-content/75 mt-0.5'>Klik produk untuk melihat detail atau pesan langsung lewat WhatsApp tanpa perlu membuat akun.</p>
  </div>
</section>`,
              },
            ],
          },
        ],
      },
      {
        id: 'main',
        className: 'store-catalog-section',
        showaddelement: 'yes',
        widgets: [
          {
            id: 'Blog1',
            type: 'Blog',
            title: 'Katalog Produk',
            locked: true,
            includables: [
              {
                id: 'main',
                content: `<main>
  <b:if cond='data:blog.pageType == "item"'>
    <b:loop values='data:posts' var='post'>
      <b:include data='post' name='productDetail'/>
    </b:loop>
  <b:else/>
    <div class='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'>
      <b:loop values='data:posts' var='post'>
        <b:include data='post' name='productCard'/>
      </b:loop>
    </div>
  </b:if>
</main>`,
              },
              {
                id: 'productCard',
                varName: 'post',
                content: `<article class='card bg-base-100 border border-base-300 shadow-xs overflow-hidden'>
  <b:if cond='data:post.firstImageUrl'>
    <figure>
      <a class='w-full block' expr:href='data:post.url'>
        <img class='w-full aspect-10/7 object-cover bg-base-200' expr:alt='data:post.title' expr:src='data:post.firstImageUrl'/>
      </a>
    </figure>
  </b:if>
  <div class='card-body p-4 gap-2'>
    <div class='flex flex-wrap gap-1.5 text-xs text-base-content/60'>
      <b:loop values='data:post.labels' var='label'>
        <span><data:label.name/></span>
      </b:loop>
    </div>
    <h2 class='card-title text-base leading-snug'>
      <a class='hover:underline' expr:href='data:post.url'><data:post.title/></a>
    </h2>
    <p class='text-xs text-base-content/75 flex-1'><data:post.snippet/></p>
    <div class='card-actions grid grid-cols-2 gap-2 pt-2'>
      <a class='btn btn-sm btn-outline' expr:href='data:post.url'>Detail</a>
      <a class='btn btn-sm btn-success text-white' expr:href='"https://wa.me/6281234567890?text=Halo, saya ingin memesan: " + data:post.title' rel='noopener' target='_blank'>Pesan WA</a>
    </div>
  </div>
</article>`,
              },
              {
                id: 'productDetail',
                varName: 'post',
                content: `<article class='card bg-base-100 border border-base-300 p-6 space-y-4'>
  <div class='breadcrumbs text-xs'>
    <ul>
      <li><a class='store-link' expr:href='data:blog.homepageUrl'>Katalog</a></li>
      <li><data:post.title/></li>
    </ul>
  </div>
  <h1 class='text-2xl font-bold'><data:post.title/></h1>
  <b:if cond='data:post.firstImageUrl'>
    <img class='w-full max-w-md rounded-box border border-base-300' expr:alt='data:post.title' expr:src='data:post.firstImageUrl'/>
  </b:if>
  <div class='text-sm text-base-content/85 space-y-2'><data:post.body/></div>
  <div class='pt-2'>
    <a class='btn btn-success text-white' expr:href='"https://wa.me/6281234567890?text=Halo, saya ingin memesan: " + data:post.title' rel='noopener' target='_blank'>Order Sekarang via WhatsApp</a>
  </div>
</article>`,
              },
            ],
          },
        ],
      },
      {
        id: 'footer',
        className: 'store-footer-section',
        showaddelement: 'yes',
        widgets: [
          {
            id: 'Attribution1',
            type: 'Attribution',
            title: 'Footer Toko',
            locked: false,
            includables: [
              {
                id: 'main',
                content: `<footer class='footer footer-center pt-6 mt-10 border-t border-base-300 text-xs text-base-content/60'>
  <p><data:copyright/></p>
</footer>`,
              },
            ],
          },
        ],
      },
    ],
  },
];
