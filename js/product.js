
document.addEventListener("DOMContentLoaded", async () => {

    const params = new URLSearchParams(window.location.search);
    const productId = params.get("id");

    const detail = document.getElementById("product-detail");
    const notFound = document.getElementById("detail-not-found");

    if (!detail) return;

    const favoriteKey = "vantero_favorites";
    const cartKey = "vantero_cart";

    let selectedSize = null;
    let quantity = 1;

    function readStorage(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch {
            return [];
        }
    }

    function formatPrice(price) {
        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
            maximumFractionDigits: 0
        }).format(price);
    }

    function notify(message) {
        const toast = document.getElementById("toast");

        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(notify.timer);

        notify.timer = setTimeout(() => {
            toast.classList.remove("show");
        }, 2500);
    }

    try {

        const response = await fetch("data/products.json");

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const products = await response.json();

        const product = products.find(
            item => item.id === productId
        );

        if (!product) {
            notFound.hidden = false;
            return;
        }

        // DİNAMİK ÜRÜN SEO

        const seoTitle = `${product.name} | VANTERO`;

        const seoDescription = product.description;

        const seoImage = new URL(
            product.image,
            window.location.href
        ).href;

        document.title = seoTitle;

                // DİNAMİK CANONICAL URL

        const canonicalUrl =
            `https://vantero.alperipekci.workers.dev/product?id=${encodeURIComponent(product.id)}`;

        let canonicalLink = document.querySelector(
            'link[rel="canonical"]'
        );

        if (!canonicalLink) {

            canonicalLink = document.createElement("link");
            canonicalLink.rel = "canonical";

            document.head.appendChild(canonicalLink);
        }

        canonicalLink.href = canonicalUrl;

        function updateMeta(attribute, name, content) {

            let meta = document.querySelector(
                `meta[${attribute}="${name}"]`
            );

            if (!meta) {

                meta = document.createElement("meta");

                meta.setAttribute(attribute, name);

                document.head.appendChild(meta);
            }

            meta.setAttribute("content", content);
        }

        // SEO

        updateMeta("name", "description", seoDescription);

        // OPEN GRAPH

        updateMeta("property", "og:title", seoTitle);
        updateMeta("property", "og:description", seoDescription);
        updateMeta("property", "og:image", seoImage);
        updateMeta("property", "og:image:alt", product.name);
        updateMeta("property", "og:url", canonicalUrl);

        // TWITTER / X

        updateMeta("name", "twitter:title", seoTitle);
        updateMeta("name", "twitter:description", seoDescription);
        updateMeta("name", "twitter:image", seoImage);
        updateMeta("name", "twitter:image:alt", product.name);

        document.getElementById("breadcrumb-name").textContent =
            product.name;

        const image = document.getElementById("detail-image");

        image.src = product.image;
        image.alt = product.name;

        document.getElementById("detail-category").textContent =
            product.category;

        document.getElementById("detail-name").textContent =
            product.name;

        document.getElementById("detail-price").textContent =
            formatPrice(product.price);

        document.getElementById("detail-description").textContent =
            product.description;

        document.getElementById("detail-color").textContent =
            product.color;

        // BEDEN SEÇİMİ

        const sizeOptions = document.getElementById("size-options");
        const sizeError = document.getElementById("size-error");

        product.sizes.forEach(size => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "size-btn";
            button.textContent = size;
            button.setAttribute("aria-pressed", "false");

            button.addEventListener("click", () => {

                selectedSize = size;

                sizeOptions.querySelectorAll(".size-btn")
                    .forEach(item => {
                        item.classList.remove("active");
                        item.setAttribute("aria-pressed", "false");
                    });

                button.classList.add("active");
                button.setAttribute("aria-pressed", "true");

                sizeError.hidden = true;
            });

            sizeOptions.appendChild(button);
        });

        // ADET SEÇİMİ

        const quantityValue =
            document.getElementById("quantity-value");

        document.getElementById("quantity-minus")
            .addEventListener("click", () => {

                if (quantity > 1) {
                    quantity--;
                    quantityValue.textContent = quantity;
                }
            });

        document.getElementById("quantity-plus")
            .addEventListener("click", () => {

                if (quantity < 10) {
                    quantity++;
                    quantityValue.textContent = quantity;
                }
            });

        // FAVORİ İŞLEMLERİ

        const favoriteButton =
            document.getElementById("detail-favorite");

        function updateFavoriteButton() {

            const favorites = readStorage(favoriteKey);
            const active = favorites.includes(product.id);

            favoriteButton.classList.toggle("active", active);

            favoriteButton.setAttribute(
                "aria-pressed", String(active)
            );

            favoriteButton.setAttribute(
                "aria-label",
                active ? "Favorilerden çıkar" : "Favoriye ekle"
            );

            document.getElementById("favoriteCount").textContent =
                favorites.length;
        }

        favoriteButton.addEventListener("click", () => {

            let favorites = readStorage(favoriteKey);

            if (favorites.includes(product.id)) {

                favorites = favorites.filter(
                    id => id !== product.id
                );

                notify("Ürün favorilerden çıkarıldı.");

            } else {

                favorites.push(product.id);

                notify("Ürün favorilere eklendi.");
            }

            localStorage.setItem(
                favoriteKey,
                JSON.stringify(favorites)
            );

            updateFavoriteButton();
        });

        updateFavoriteButton();

        // SEPETE EKLEME

        document.getElementById("add-to-cart")
            .addEventListener("click", () => {

                if (selectedSize === null) {
                    sizeError.hidden = false;
                    return;
                }

                const cart = readStorage(cartKey);

                const existingItem = cart.find(item =>
                    item.id === product.id &&
                    String(item.size) === String(selectedSize)
                );

                if (existingItem) {

                    existingItem.quantity =
                        Number(existingItem.quantity || 0) + quantity;

                } else {

                    cart.push({
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        image: product.image,
                        color: product.color,
                        size: selectedSize,
                        quantity: quantity
                    });
                }

                localStorage.setItem(
                    cartKey,
                    JSON.stringify(cart)
                );

                const totalQuantity = cart.reduce(
                    (total, item) =>
                        total + Number(item.quantity || 0),
                    0
                );

                document.getElementById("cartCount").textContent =
                    totalQuantity;

                notify("Ürün sepetinize eklendi.");
            });

        // BENZER ÜRÜNLER

        const relatedGrid =
            document.getElementById("related-products");

        const relatedSection =
            document.getElementById("related-section");

        const relatedProducts = products
            .filter(item => item.id !== product.id)
            .sort((a, b) =>
                Number(b.category === product.category) -
                Number(a.category === product.category)
            )
            .slice(0, 4);

        relatedProducts.forEach(item => {

            const card = createProductCard(item);

            if (typeof card === "string") {
                relatedGrid.insertAdjacentHTML("beforeend", card);
            } else if (card instanceof Node) {
                relatedGrid.appendChild(card);
            }
        });

        relatedSection.hidden = relatedProducts.length === 0;

        detail.hidden = false;

        if (window.lucide) {
            window.lucide.createIcons();
        }

    } catch (error) {

        console.error("Ürün detay hatası:", error);

        notFound.hidden = false;
    }

});
