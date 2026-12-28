
document.addEventListener("DOMContentLoaded", () => {

    const CART_KEY = "vantero_cart";
    const FREE_SHIPPING_LIMIT = 2500;
    const SHIPPING_FEE = 99;

    const layout = document.getElementById("cart-layout");
    const empty = document.getElementById("cart-empty");
    const itemsContainer = document.getElementById("cart-items");
    const totalCount = document.getElementById("cart-total-count");

    if (!layout || !itemsContainer) return;

    // SEPET VERİLERİNİ OKU

    function getCart() {

        try {

            const cart = JSON.parse(
                localStorage.getItem(CART_KEY)
            );

            return Array.isArray(cart) ? cart : [];

        } catch {

            return [];

        }

    }

    // SEPETİ KAYDET

    function saveCart(cart) {

        localStorage.setItem(
            CART_KEY,
            JSON.stringify(cart)
        );

    }

    // FİYAT FORMATLAMA

    function formatPrice(price) {

        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
            maximumFractionDigits: 0
        }).format(price);

    }

    // HTML GÜVENLİĞİ

    function escapeHTML(value) {

        const element = document.createElement("div");

        element.textContent = String(value ?? "");

        return element.innerHTML
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    }

    // BİLDİRİM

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

    // SİPARİŞ ÖZETİ

    function updateSummary(cart) {

        const subtotal = cart.reduce(
            (total, item) =>
                total + Number(item.price) * Number(item.quantity),
            0
        );

        const shipping =
            subtotal === 0 || subtotal >= FREE_SHIPPING_LIMIT
                ? 0
                : SHIPPING_FEE;

        const grandTotal = subtotal + shipping;

        document.getElementById("cart-subtotal").textContent =
            formatPrice(subtotal);

        document.getElementById("cart-shipping").textContent =
            shipping === 0 && subtotal > 0
                ? "Ücretsiz"
                : formatPrice(shipping);

        document.getElementById("cart-grand-total").textContent =
            formatPrice(grandTotal);

        const progress = Math.min(
            (subtotal / FREE_SHIPPING_LIMIT) * 100,
            100
        );

        document.getElementById("shipping-fill").style.width =
            `${progress}%`;

        const shippingMessage =
            document.getElementById("shipping-message");

        if (subtotal >= FREE_SHIPPING_LIMIT) {

            shippingMessage.textContent =
                "Tebrikler! Ücretsiz kargo kazandınız.";

        } else {

            const remaining = FREE_SHIPPING_LIMIT - subtotal;

            shippingMessage.textContent =
                `Ücretsiz kargo için ${formatPrice(remaining)} daha alışveriş yapın.`;

        }

    }

    // SEPETİ EKRANA YAZDIR

    function renderCart() {

        const cart = getCart();

        const quantity = cart.reduce(
            (total, item) => total + Number(item.quantity),
            0
        );

        totalCount.textContent = `${quantity} ürün`;

        const cartCount = document.getElementById("cartCount");

        if (cartCount) {

            cartCount.textContent = quantity;

        }

        itemsContainer.innerHTML = "";

        layout.hidden = cart.length === 0;
        empty.hidden = cart.length !== 0;

        cart.forEach((item, index) => {

            const name = escapeHTML(item.name);
            const image = escapeHTML(item.image);
            const size = escapeHTML(item.size);
            const color = escapeHTML(item.color);

            const productURL =
                `product.html?id=${encodeURIComponent(item.id)}`;

            const itemQuantity = Number(item.quantity);

            const row = document.createElement("article");

            row.className = "cart-item";

            row.innerHTML = `

                <div class="cart-item-product">

                    <a href="${productURL}" class="cart-item-image">
                        <img src="${image}" alt="${name}">
                    </a>

                    <div class="cart-item-info">

                        <a href="${productURL}" class="cart-item-name">
                            ${name}
                        </a>

                        <p class="cart-item-meta">
                            Renk: ${color}
                        </p>

                        <p class="cart-item-meta">
                            Beden: ${size}
                        </p>

                        <p class="cart-item-price">
                            ${formatPrice(item.price)}
                        </p>

                        <button type="button"
                            class="cart-remove"
                            data-action="remove"
                            data-index="${index}">

                            <i data-lucide="trash-2"></i>
                            Kaldır

                        </button>

                    </div>

                </div>

                <div class="cart-quantity">

                    <button type="button"
                        data-action="minus"
                        data-index="${index}"
                        aria-label="Adet azalt"
                        ${itemQuantity <= 1 ? "disabled" : ""}>
                        −
                    </button>

                    <span>${itemQuantity}</span>

                    <button type="button"
                        data-action="plus"
                        data-index="${index}"
                        aria-label="Adet artır">
                        +
                    </button>

                </div>

                <strong class="cart-line-total">

                    ${formatPrice(
                        Number(item.price) * itemQuantity
                    )}

                </strong>

            `;

            itemsContainer.appendChild(row);

        });

        updateSummary(cart);

        if (window.lucide) {

            window.lucide.createIcons();

        }

    }

    // ADET ARTIRMA, AZALTMA VE ÜRÜN SİLME

    itemsContainer.addEventListener("click", event => {

        const button = event.target.closest(
            "button[data-action]"
        );

        if (!button) return;

        const index = Number(button.dataset.index);
        const action = button.dataset.action;

        const cart = getCart();

        if (!cart[index]) return;

        if (action === "plus") {

            cart[index].quantity =
                Number(cart[index].quantity) + 1;

        } else if (action === "minus") {

            if (Number(cart[index].quantity) <= 1) return;

            cart[index].quantity =
                Number(cart[index].quantity) - 1;

        } else if (action === "remove") {

            cart.splice(index, 1);

        } else {

            return;

        }

        saveCart(cart);

        renderCart();

        if (action === "remove") {

            notify("Ürün sepetinizden kaldırıldı.");

        }

    });

    // DİĞER SEKMEDE SEPET DEĞİŞİRSE

    window.addEventListener("storage", event => {

        if (event.key === CART_KEY || event.key === null) {

            renderCart();

        }

    });

    window.addEventListener("pageshow", renderCart);

    // İLK YÜKLEME

    renderCart();

});
