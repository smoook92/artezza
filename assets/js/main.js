import { initHeader } from './components/header.js';
import { initCatalog } from './pages/catalog.js';
import { initBrandPage } from './pages/brand-page.js';
import { initContactForm } from './sections/contact.js';

document.addEventListener('DOMContentLoaded', () => {
    const initializers = [
        initHeader,
        () => document.querySelector('.brand-products') ? initBrandPage() : initCatalog(),
        initContactForm,
    ];

    initializers.forEach((initialize) => {
        Promise.resolve()
            .then(initialize)
            .catch((error) => {
                console.error(
                    `Ошибка инициализации ${initialize.name}:`,
                    error
                );
            });
    });
});
