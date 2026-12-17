import {
    addToCart,
    getCartQuantity,
} from '../core/cart.js';

const FALLBACK_IMAGE = 'assets/images/catalog/decorative-plaster.jpg';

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
        !product.image ||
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
                <img
                    src="${escapeHtml(imageUrl || FALLBACK_IMAGE)}"
                    alt="${escapeHtml(product.alt ?? product.title)}"
                    loading="lazy"
                    width="600"
                    height="600"
                >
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
            <div class="catalog-product__heading">
                <h2 class="catalog-product__title">
                    ${escapeHtml(product.title)}
                </h2>

                <label class="catalog-product__volume-label">
                    <span class="visually-hidden">Объём упаковки</span>
                    <select
                        class="catalog-product__volume"
                        ${volumeOptions.length ? '' : 'disabled'}
                    >
                        ${volumeOptions.length
                            ? volumeOptions.map((option, index) => `
                                <option value="${index}">
                                    ${escapeHtml(option.label)}
                                </option>
                            `).join('')
                            : '<option value="">Объём уточняется</option>'
                        }
                    </select>
                </label>
            </div>

            <p class="catalog-product__price" ${hasPrice ? '' : 'hidden'}>
                ${hasPrice ? formatPrice(price) : ''}
            </p>

            <div class="catalog-product__actions">
                <a
                    class="catalog-product__details button button--primary button--small"
                    href="${escapeHtml(productUrl)}"
                >
                    Подробнее
                </a>

                <button
                    class="catalog-product__add-to-cart"
                    type="button"
                    data-product-id="${escapeHtml(product.id)}"
                    aria-label="Добавить ${escapeHtml(product.title)} в корзину"
                >
                    В корзину
                </button>
            </div>
        </div>

        <div class="catalog-product__description-panel">
            <p class="catalog-product__description">
                ${escapeHtml(product.shortDescription || product.description)}
            </p>
        </div>
    `;

    const image = article.querySelector('.catalog-product__media img');
    image.addEventListener('error', () => {
        image.onerror = null;
        image.src = FALLBACK_IMAGE;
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

    addButton.addEventListener('click', () => {
        const variant = selectedOption
            ? {
                volume: selectedOption.value,
                unitPrice: selectedPrice,
            }
            : null;

        const isAdded = addToCart(product.id, 1, variant);

        window.clearTimeout(resetTimer);

        if (isAdded) {
            addButton.textContent = 'Добавлено';
            addButton.classList.add('is-added');

            document.querySelectorAll('[data-cart-count]').forEach((badge) => {
                badge.textContent = String(getCartQuantity());
            });
        } else {
            addButton.textContent = 'Ошибка';
            addButton.classList.remove('is-added');
        }

        resetTimer = window.setTimeout(() => {
            addButton.textContent = 'В корзину';
            addButton.classList.remove('is-added');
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
