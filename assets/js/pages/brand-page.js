import { getCatalogData } from '../data/catalog-data.js';
import { createCatalogProduct } from '../components/CatalogProduct.js';

const BRAND_NAMES = {
    tikkurila: 'Tikkurila',
    luxium: 'Luxium (Dulux)',
    hygge: 'Hygge',
    'swiss-lake': 'Swiss Lake',
    charmant: 'Charmant',
    'historie-harmonie': 'Historie & Harmonie',
    derufa: 'Derufa',
    dufa: 'Düfa',
    'kelly-moore': 'Kelly-Moore',
    'hammerite-topgrade': 'Hammerite (Topgrade)',
    empils: 'Эмпилс',
    biofa: 'Biofa',
    deltaroll: 'DeltaRoll',
    boldrini: 'Boldrini',
};

export async function initBrandPage() {
    const container = document.querySelector('.brand-products');
    if (!container) return;

    const slug = new URLSearchParams(window.location.search).get('brand') || '';
    const brandName = BRAND_NAMES[slug];
    const title = document.querySelector('.brand-page__title');
    const breadcrumb = document.querySelector('.brand-page__breadcrumb');
    const count = document.querySelector('.brand-page__count');
    const empty = document.querySelector('.brand-page__empty');

    if (!brandName) {
        title.textContent = 'Бренд не найден';
        breadcrumb.textContent = 'Бренд не найден';
        empty.hidden = false;
        return;
    }

    title.textContent = brandName;
    breadcrumb.textContent = brandName;
    document.title = `${brandName} — Бренды | Краски и Лепнина`;

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
        canonical.href = `${window.location.origin}${window.location.pathname}?brand=${encodeURIComponent(slug)}`;
    }

    try {
        const { products } = await getCatalogData();
        const brandProducts = products.filter((product) =>
            String(product.brand || '').trim().toLowerCase() === brandName.toLowerCase()
        );

        count.textContent = `Найдено: ${brandProducts.length}`;

        if (!brandProducts.length) {
            empty.hidden = false;
            empty.textContent = 'Товары этого бренда пока не добавлены.';
            return;
        }

        const cards = brandProducts
            .map((product) => createCatalogProduct(product))
            .filter((card) => card instanceof HTMLElement);

        container.replaceChildren(...cards);
    } catch (error) {
        console.error('Не удалось загрузить товары бренда:', error);
        empty.hidden = false;
        empty.textContent = 'Не удалось загрузить товары. Попробуйте обновить страницу.';
    }
}
