
document.addEventListener("DOMContentLoaded", () => {

    const CART_KEY = "vantero_cart";
    const FREE_SHIPPING_LIMIT = 2500;
    const SHIPPING_FEE = 99;

    const layout = document.getElementById("checkout-layout");
    const empty = document.getElementById("checkout-empty");
    const success = document.getElementById("checkout-success");
    const form = document.getElementById("checkout-form");
    const itemsContainer = document.getElementById("checkout-items");
    const submitButton = document.getElementById("checkout-submit");
    const steps = document.querySelector(".checkout-steps");

    if (!layout || !form || !itemsContainer) return;

    let orderCompleted = false;

    // IL VE ILCE SECIM SISTEMI

    const citySelect = document.getElementById("city");
    const districtSelect = document.getElementById("district");

    let locations = [];

    async function loadLocations() {

        try {

            const response = await fetch("data/locations.json");

            if (!response.ok) {
                throw new Error("Adres verileri yüklenemedi.");
            }

            locations = await response.json();

            locations.sort((a, b) =>
                a.il.localeCompare(b.il, "tr")
            );

            citySelect.innerHTML =
                '<option value="">İl seçiniz</option>';

            locations.forEach(location => {

                const option = document.createElement("option");

                option.value = location.il;
                option.textContent = location.il;

                citySelect.appendChild(option);

            });

        } catch (error) {

            console.error("İl ve ilçe yükleme hatası:", error);

            citySelect.innerHTML =
                '<option value="">İller yüklenemedi</option>';

        }

    }

    function updateDistricts() {

        districtSelect.innerHTML =
            '<option value="">İlçe seçiniz</option>';

        districtSelect.disabled = true;

        const selectedCity = locations.find(
            location => location.il === citySelect.value
        );

        if (!selectedCity) {

            districtSelect.innerHTML =
                '<option value="">Önce il seçiniz</option>';

            return;

        }

        const districts = [...selectedCity.ilceler].sort(
            (a, b) => a.localeCompare(b, "tr")
        );

        districts.forEach(district => {

            const option = document.createElement("option");

            option.value = district;
            option.textContent = district;

            districtSelect.appendChild(option);

        });

        districtSelect.disabled = false;

    }

    if (citySelect && districtSelect) {

        citySelect.addEventListener("change", updateDistricts);

        form.addEventListener("reset", () => {

            districtSelect.innerHTML =
                '<option value="">Önce il seçiniz</option>';

            districtSelect.disabled = true;

        });

        loadLocations();

    }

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

    // SİPARİŞ TOPLAMLARI

    function calculateTotals(cart) {

        const subtotal = cart.reduce(
            (total, item) =>
                total + Number(item.price) * Number(item.quantity),
            0
        );

        const shipping =
            subtotal === 0 || subtotal >= FREE_SHIPPING_LIMIT
                ? 0
                : SHIPPING_FEE;

        return {
            subtotal,
            shipping,
            total: subtotal + shipping
        };

    }

    // HEADER SEPET SAYACI

    function updateCartCount(cart) {

        const count = cart.reduce(
            (total, item) => total + Number(item.quantity),
            0
        );

        const cartCount = document.getElementById("cartCount");

        if (cartCount) {

            cartCount.textContent = count;

        }

    }

    // SİPARİŞ ÖZETİNİ OLUŞTUR

    function renderCheckout() {

        if (orderCompleted) return;

        const cart = getCart();

        updateCartCount(cart);

        layout.hidden = cart.length === 0;
        empty.hidden = cart.length !== 0;
        success.hidden = true;

        if (steps) {

            steps.hidden = cart.length === 0;

        }

        itemsContainer.innerHTML = "";

        if (cart.length === 0) return;

        cart.forEach(item => {

            const row = document.createElement("article");

            row.className = "checkout-item";

            row.innerHTML = `

                <img src="${escapeHTML(item.image)}"
                    alt="${escapeHTML(item.name)}">

                <div class="checkout-item-info">

                    <h3>${escapeHTML(item.name)}</h3>

                    <p>Renk: ${escapeHTML(item.color)}</p>

                    <p>Beden: ${escapeHTML(item.size)}</p>

                    <p>Adet: ${Number(item.quantity)}</p>

                </div>

                <strong class="checkout-item-total">

                    ${formatPrice(
                Number(item.price) * Number(item.quantity)
            )}

                </strong>

            `;

            itemsContainer.appendChild(row);

        });

        const totals = calculateTotals(cart);

        document.getElementById("checkout-subtotal").textContent =
            formatPrice(totals.subtotal);

        document.getElementById("checkout-shipping").textContent =
            totals.shipping === 0
                ? "Ücretsiz"
                : formatPrice(totals.shipping);

        document.getElementById("checkout-total").textContent =
            formatPrice(totals.total);

        if (window.lucide) {

            window.lucide.createIcons();

        }

    }

    // DEMO SİPARİŞ NUMARASI

    function generateOrderNumber() {

        const date = new Date();

        const year = date.getFullYear();

        const random = crypto.randomUUID()
            .slice(0, 8)
            .toUpperCase();

        return `VNT-${year}-${random}`;

    }

    // SİPARİŞİ TAMAMLA

    form.addEventListener("submit", event => {

        event.preventDefault();

        if (orderCompleted) return;

        if (!form.checkValidity()) {

            form.reportValidity();
            return;

        }

        const cart = getCart();

        if (cart.length === 0) {

            renderCheckout();
            return;

        }

        const firstName = document
            .getElementById("first-name")
            .value.trim();

        const lastName = document
            .getElementById("last-name")
            .value.trim();

        const orderNumber = generateOrderNumber();

        submitButton.disabled = true;

        // DEMO İŞLEMİ:
        // Kişisel bilgiler kaydedilmez.
        // Sunucuya veri gönderilmez.
        // Gerçek ödeme alınmaz.

        try {

            localStorage.removeItem(CART_KEY);

        } catch {

            submitButton.disabled = false;

            alert("Demo sipariş tamamlanamadı. Tekrar deneyiniz.");

            return;

        }

        orderCompleted = true;

        updateCartCount([]);

        document.getElementById("checkout-thank-you").textContent =
            `Teşekkürler, ${firstName} ${lastName}. VANTERO'yu tercih ettiğiniz için mutluyuz.`;

        document.getElementById("order-number").textContent =
            orderNumber;

        layout.hidden = true;
        empty.hidden = true;
        success.hidden = false;

        if (steps) {

            steps.innerHTML = `
                <span>Sepetim</span>
                <i data-lucide="chevron-right"></i>
                <span>Teslimat ve Ödeme</span>
                <i data-lucide="chevron-right"></i>
                <span class="active">Onay</span>
            `;

        }

        form.reset();

        if (window.lucide) {

            window.lucide.createIcons();

        }

        success.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });

    // DİĞER SEKMEDE SEPET DEĞİŞİRSE

    window.addEventListener("storage", event => {

        if (event.key === CART_KEY || event.key === null) {

            renderCheckout();

        }

    });

    window.addEventListener("pageshow", renderCheckout);

    // İLK YÜKLEME

    renderCheckout();

});
