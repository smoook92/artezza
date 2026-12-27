import {
    addToCart,
    getCartQuantity,
} from '../core/cart.js';

/**
 * Создаёт карточку товара для каталога.
 *
 * @param {Object} product
 * @returns {HTMLElement|null}
 */
export function createCatalogProduct(product) {
    if (
        !product ||
        typeof product !== 'object' ||
        !product.id ||
        !product.title ||
        !product.url ||
        !product.description
    ) {
        console.error('Некорректные данные товара:', product);
        return null;
    }

    const productUrl = getSafeUrl(product.url);
    const imageUrl = getSafeUrl(product.image);

    if (!productUrl) {
        console.error('Некорректный URL товара:', product.url);
        return null;
    }

    const price = Number(product.price);
    const hasPrice = Number.isFinite(price) && price >= 0;
    const volumeOptions = getVolumeOptions(product.volumeOptions);
    const brandLogo = getSafeUrl(product.brandLogo);
    const hasBrand = Boolean(
        brandLogo &&
        product.brand &&
        !String(product.brand).toLowerCase().includes('тестовый')
    );

    const article = document.createElement('article');
    article.className = 'catalog-product';

    article.innerHTML = `
        <div class="catalog-product__visual">
            <a
                class="catalog-product__media"
                href="${escapeHtml(productUrl)}"
                aria-label="${escapeHtml(product.title)}"
            >
${imageUrl ? `
                <img
                    src="${escapeHtml(imageUrl)}"
                    alt="${escapeHtml(product.alt ?? product.title)}"
                    loading="lazy"
                    width="600"
                    height="600"
                >
            ` : `
                <div class="catalog-product__placeholder" role="img" aria-label="Изображение товара пока не добавлено">
                    <span>${escapeHtml(product.brand || 'Фото товара')}</span>
                </div>
            `}
            </a>

            ${hasBrand ? `
                <img
                    class="catalog-product__brand"
                    src="${escapeHtml(brandLogo)}"
                    alt="${escapeHtml(product.brand)}"
                    loading="lazy"
                >
            ` : ''}
        </div>

        <div class="catalog-product__content">
            <a
                class="catalog-product__title"
                href="${escapeHtml(productUrl)}"
            >
                ${escapeHtml(product.title)}
            </a>

            ${volumeOptions.length ? `
                <label class="catalog-product__volume-label">
                    <span class="catalog-product__volume-caption">Объём упаковки</span>
                    <select
                        class="catalog-product__volume"
                        aria-label="Объём упаковки"
                    >
                        ${volumeOptions.map((option, index) => `
                            <option value="${index}">
                                ${escapeHtml(option.label)}
                            </option>
                        `).join('')}
                    </select>
                </label>
            ` : ''}

            <div class="catalog-product__purchase-row">
                <p class="catalog-product__price">
                    ${hasPrice ? formatPrice(price) : 'Цена уточняется'}
                </p>

                <button
                    class="catalog-product__add-to-cart" ${hasPrice ? '' : 'hidden'}
                    type="button"
                    data-product-id="${escapeHtml(product.id)}"
                    aria-label="Добавить ${escapeHtml(product.title)} в корзину"
                    title="Добавить в корзину"
                >
                    <svg
                        class="catalog-product__cart-icon"
                        viewBox="0 0 24 24"
                        width="22"
                        height="22"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.6"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M2.75 3.5h2.1l2.1 11.1a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 1.95-1.55L21.5 8H6"/>
                        <path d="M9 18.5h9.1"/>
                        <circle cx="9.5" cy="21" r="1"/>
                        <circle cx="18" cy="21" r="1"/>
                    </svg>
                </button>
            </div>

            <a
                class="catalog-product__details"
                href="${escapeHtml(productUrl)}"
            >
                Подробнее
            </a>
        </div>

        <div class="catalog-product__description-panel">
            <h3 class="catalog-product__description-title">
                ${escapeHtml(product.title)}
            </h3>
            <p class="catalog-product__description">
                ${escapeHtml(product.shortDescription || product.description)}
            </p>
        </div>
    `;

    const image = article.querySelector('.catalog-product__media img');
    image?.addEventListener('error', () => {
        const placeholder = document.createElement('div');
        placeholder.className = 'catalog-product__placeholder';
        placeholder.textContent = 'Изображение товара недоступно';
        image.replaceWith(placeholder);
    });

    const volumeSelect = article.querySelector('.catalog-product__volume');
    const priceElement = article.querySelector('.catalog-product__price');
    const addButton = article.querySelector('.catalog-product__add-to-cart');

    let selectedOption = volumeOptions[0] ?? null;
    let selectedPrice = getOptionPrice(price, selectedOption);

    volumeSelect?.addEventListener('change', () => {
        selectedOption = volumeOptions[Number(volumeSelect.value)] ?? volumeOptions[0];
        selectedPrice = getOptionPrice(price, selectedOption);

        if (hasPrice) {
            priceElement.textContent = formatPrice(selectedPrice);
        }
    });

    let resetTimer = null;

    addButton?.addEventListener('click', () => {
        const variant = selectedOption
            ? {
                volume: selectedOption.value,
                unitPrice: selectedPrice,
            }
            : null;

        const isAdded = addToCart(product.id, 1, variant);

        window.clearTimeout(resetTimer);

        if (isAdded) {
            addButton.classList.add('is-added');
            addButton.setAttribute('aria-label', 'Товар добавлен в корзину');
            addButton.setAttribute('title', 'Добавлено в корзину');

            document.querySelectorAll('[data-cart-count]').forEach((badge) => {
                badge.textContent = String(getCartQuantity());
            });
        } else {
            addButton.classList.remove('is-added');
            addButton.setAttribute('aria-label', 'Не удалось добавить товар');
            addButton.setAttribute('title', 'Ошибка добавления');
        }

        resetTimer = window.setTimeout(() => {
            addButton.classList.remove('is-added');
            addButton.setAttribute(
                'aria-label',
                `Добавить ${product.title} в корзину`
            );
            addButton.setAttribute('title', 'Добавить в корзину');
        }, 1500);
    });

    return article;
}

/**
 * Возвращает корректные варианты объёма.
 *
 * @param {unknown} options
 * @returns {Array<{value: string, label: string, multiplier: number}>}
 */
function getVolumeOptions(options) {
    if (!Array.isArray(options)) {
        return [];
    }

    return options.filter((option) =>
        option &&
        typeof option.value === 'string' &&
        option.value.trim() &&
        typeof option.label === 'string' &&
        option.label.trim() &&
        Number.isFinite(Number(option.multiplier)) &&
        Number(option.multiplier) > 0
    );
}

/**
 * Рассчитывает цену выбранного варианта.
 *
 * @param {number} basePrice
 * @param {{multiplier: number}|null} option
 * @returns {number}
 */
function getOptionPrice(basePrice, option) {
    return option && Number.isFinite(basePrice)
        ? basePrice * Number(option.multiplier)
        : basePrice;
}

/**
 * Форматирует цену в рублях.
 *
 * @param {number} price
 * @returns {string}
 */
function formatPrice(price) {
    return `${new Intl.NumberFormat('ru-RU').format(price)} ₽`;
}

/**
 * Проверяет URL и разрешает только HTTP(S).
 *
 * @param {string} value
 * @returns {string|null}
 */
function getSafeUrl(value) {
    if (typeof value !== 'string' || !value.trim()) {
        return null;
    }

    try {
        const url = new URL(value, window.location.origin);

        return ['http:', 'https:'].includes(url.protocol)
            ? value
            : null;
    } catch {
        return null;
    }
}

/**
 * Экранирует значение перед вставкой в HTML.
 *
 * @param {unknown} value
 * @returns {string}
 */
function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}
