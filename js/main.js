
"use strict";

/* =========================
   VANTERO - MAIN SCRIPT
========================= */

const STORAGE_KEYS = {
    favorites: "vantero_favorites",
    cart: "vantero_cart"
};

function readStorage(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function writeStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch {
        showToast("Veriler kaydedilemedi.");
        return false;
    }
}

function getFavorites() {
    return readStorage(STORAGE_KEYS.favorites);
}

function getCart() {
    return readStorage(STORAGE_KEYS.cart);
}

function formatPrice(price) {
    return new Intl.NumberFormat("tr-TR", {
        style: "currency",
        currency: "TRY",
        maximumFractionDigits: 0
    }).format(price);
}

function refreshIcons() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

/* COUNTERS */

function updateCounters() {
    const favoriteCount = document.getElementById("favoriteCount");
    const cartCount = document.getElementById("cartCount");

    if (favoriteCount) {
        favoriteCount.textContent = getFavorites().length;
    }

    if (cartCount) {
        cartCount.textContent = getCart().reduce(
            (total, item) => total + (Number(item.quantity) || 0),
            0
        );
    }
}

/* TOAST */

let toastTimer;

function showToast(message) {
    const toast = document.getElementById("toast");

    if (!toast) return;

    clearTimeout(toastTimer);

    toast.textContent = message;
    toast.classList.add("show");

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

/* MOBILE MENU */

function initMobileMenu() {
    const toggle = document.getElementById("menuToggle");
    const navigation = document.getElementById("navigation");

    if (!toggle || !navigation) return;

    function closeMenu() {
        navigation.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Menüyü aç");
        toggle.innerHTML = '<i data-lucide="menu"></i>';
        refreshIcons();
    }

    toggle.addEventListener("click", () => {
        const isOpen = navigation.classList.toggle("open");

        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute(
            "aria-label",
            isOpen ? "Menüyü kapat" : "Menüyü aç"
        );

        toggle.innerHTML = isOpen
            ? '<i data-lucide="x"></i>'
            : '<i data-lucide="menu"></i>';

        refreshIcons();
    });

    navigation.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", event => {
        if (!navigation.contains(event.target) &&
            !toggle.contains(event.target)) {
            if (navigation.classList.contains("open")) {
                closeMenu();
            }
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" &&
            navigation.classList.contains("open")) {
            closeMenu();
            toggle.focus();
        }
    });

    window.matchMedia("(min-width: 851px)")
        .addEventListener("change", closeMenu);
}

/* SEARCH */

function initSearch() {
    const toggle = document.getElementById("searchToggle");
    const panel = document.getElementById("searchPanel");

    if (!toggle || !panel) return;

    toggle.addEventListener("click", () => {
        panel.hidden = !panel.hidden;

        toggle.setAttribute(
            "aria-expanded",
            String(!panel.hidden)
        );

        if (!panel.hidden) {
            panel.querySelector("input")?.focus();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !panel.hidden) {
            panel.hidden = true;
            toggle.setAttribute("aria-expanded", "false");
            toggle.focus();
        }
    });
}

/* PRODUCT DATA */

let productsPromise;

function loadProducts() {
    if (!productsPromise) {
        productsPromise = fetch("data/products.json")
            .then(response => {
                if (!response.ok) {
                    throw new Error("Ürünler yüklenemedi.");
                }

                return response.json();
            })
            .then(products => {
                if (!Array.isArray(products)) {
                    throw new Error("Geçersiz ürün verisi.");
                }

                return products;
            })
            .catch(error => {
                productsPromise = null;
                throw error;
            });
    }

    return productsPromise;
}

/* PRODUCT CARD */

function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const imageWrapper = document.createElement("div");
    imageWrapper.className = "product-image";

    const productLink = document.createElement("a");
    productLink.href = `product.html?id=${encodeURIComponent(product.id)}`;

    const image = document.createElement("img");
    image.src = product.image;
    image.alt = product.name;
    image.loading = "lazy";

    productLink.appendChild(image);
    imageWrapper.appendChild(productLink);

    if (product.isNew) {
        const badge = document.createElement("span");
        badge.className = "product-badge";
        badge.textContent = "YENİ";
        imageWrapper.appendChild(badge);
    }

    const favoriteButton = document.createElement("button");
    favoriteButton.type = "button";
    favoriteButton.className = "favorite-btn";
    favoriteButton.dataset.id = product.id;
    favoriteButton.innerHTML = '<i data-lucide="heart"></i>';

    const isFavorite = getFavorites().includes(product.id);

    favoriteButton.classList.toggle("active", isFavorite);
    favoriteButton.setAttribute("aria-pressed", String(isFavorite));
    favoriteButton.setAttribute("aria-label", `${product.name} favori durumu`);

    imageWrapper.appendChild(favoriteButton);

    const info = document.createElement("div");
    info.className = "product-info";

    const category = document.createElement("span");
    category.className = "product-category";
    category.textContent = product.category;

    const name = document.createElement("h3");
    name.className = "product-name";

    const nameLink = document.createElement("a");
    nameLink.href = productLink.href;
    nameLink.textContent = product.name;

    name.appendChild(nameLink);

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = formatPrice(product.price);

    info.append(category, name, price);
    card.append(imageWrapper, info);

    return card;
}

function renderProducts(container, products) {
    if (!container) return;

    container.replaceChildren();

    if (!products.length) {
        container.textContent = "Henüz ürün bulunmuyor.";
        return;
    }

    products.forEach(product => {
        container.appendChild(createProductCard(product));
    });

    refreshIcons();
}

/* FAVORITES */

function syncFavoriteButtons() {
    const favorites = getFavorites();

    document.querySelectorAll(".favorite-btn").forEach(button => {
        const active = favorites.includes(button.dataset.id);

        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
    });
}

function initFavorites() {
    document.addEventListener("click", event => {
        const button = event.target.closest(".favorite-btn");

        if (!button) return;

        const id = button.dataset.id;
        let favorites = getFavorites();

        const exists = favorites.includes(id);

        favorites = exists
            ? favorites.filter(item => item !== id)
            : [...favorites, id];

        if (!writeStorage(STORAGE_KEYS.favorites, favorites)) {
            return;
        }

        syncFavoriteButtons();
        updateCounters();

        showToast(
            exists
                ? "Ürün favorilerden kaldırıldı."
                : "Ürün favorilere eklendi."
        );
    });
}

/* HOMEPAGE PRODUCTS */

async function initHomeProducts() {
    const newProducts = document.getElementById("newProducts");
    const bestProducts = document.getElementById("bestProducts");

    if (!newProducts && !bestProducts) return;

    try {
        const products = await loadProducts();

        renderProducts(
            newProducts,
            products.filter(product => product.isNew).slice(0, 4)
        );

        renderProducts(
            bestProducts,
            products.filter(product => product.isBestSeller).slice(0, 4)
        );

    } catch (error) {
        console.error(error);

        [newProducts, bestProducts].forEach(container => {
            if (container) {
                container.textContent = "Ürünler şu anda yüklenemiyor.";
            }
        });
    }
}

/* NEWSLETTER - DEMO */

function initNewsletter() {
    const form = document.getElementById("newsletterForm");

    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        showToast("Demo abonelik tamamlandı. E-posta kaydedilmedi.");
        form.reset();
    });
}

/* INITIALIZATION */

document.addEventListener("DOMContentLoaded", () => {
    refreshIcons();
    updateCounters();
    initMobileMenu();
    initSearch();
    initFavorites();
    initHomeProducts();
    initNewsletter();
});

window.addEventListener("storage", () => {
    updateCounters();
    syncFavoriteButtons();
});
/* ========================================
   BACK TO TOP BUTTON
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const backToTop = document.createElement("button");

    backToTop.type = "button";
    backToTop.className = "back-to-top";
    backToTop.id = "backToTop";

    backToTop.setAttribute("aria-label", "Sayfanın başına dön");
    backToTop.setAttribute("title", "Yukarı çık");

    backToTop.innerHTML = `
        <i data-lucide="arrow-up"></i>
    `;

    document.body.appendChild(backToTop);

    if (window.lucide) {
        window.lucide.createIcons();
    }

    // BUTONUN GÖRÜNÜRLÜĞÜ

    function updateBackToTop() {

        backToTop.classList.toggle(
            "visible",
            window.scrollY > 400
        );

    }

    window.addEventListener("scroll", updateBackToTop, {
        passive: true
    });

    // SAYFANIN BAŞINA DÖN

    backToTop.addEventListener("click", () => {

        window.scrollTo({
            top: 0,
            behavior: window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches ? "instant" : "smooth"
        });

    });

    updateBackToTop();

});
