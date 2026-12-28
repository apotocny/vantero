
document.addEventListener("DOMContentLoaded", async () => {

    const grid = document.getElementById("favorites-products");
    const total = document.getElementById("favorites-total");
    const empty = document.getElementById("favorites-empty");

    if (!grid) return;

    const STORAGE_KEY = "vantero_favorites";

    let products = [];

    // FAVORİLERİ OKU

    function getFavorites() {

        try {

            const favorites = JSON.parse(
                localStorage.getItem(STORAGE_KEY)
            );

            return Array.isArray(favorites) ? favorites : [];

        } catch {

            return [];

        }

    }

    // FAVORİ ÜRÜNLERİ LİSTELE

    function renderFavorites() {

        const favorites = getFavorites();

        const favoriteProducts = products.filter(product =>
            favorites.includes(product.id)
        );

        grid.innerHTML = "";

        total.textContent =
            `${favoriteProducts.length} favori ürün`;

        empty.hidden = favoriteProducts.length !== 0;

        const favoriteCount =
            document.getElementById("favoriteCount");

        if (favoriteCount) {

            favoriteCount.textContent = favorites.length;

        }

        favoriteProducts.forEach(product => {

            const card = createProductCard(product);

            if (typeof card === "string") {

                grid.insertAdjacentHTML("beforeend", card);

            } else if (card instanceof Node) {

                grid.appendChild(card);

            }

        });

        if (window.lucide) {

            window.lucide.createIcons();

        }

    }

    // FAVORİ DEĞİŞİKLİKLERİNİ KONTROL ET

    let previousFavorites =
        JSON.stringify(getFavorites());

    function checkFavorites() {

        const currentFavorites =
            JSON.stringify(getFavorites());

        if (currentFavorites !== previousFavorites) {

            previousFavorites = currentFavorites;

            renderFavorites();

        }

    }

    // MEVCUT FAVORİ BUTONLARIYLA UYUMLULUK

    document.addEventListener("click", () => {

        setTimeout(checkFavorites, 50);

    });

    // DİĞER SEKMEDE FAVORİ DEĞİŞİRSE

    window.addEventListener("storage", event => {

        if (event.key === STORAGE_KEY || event.key === null) {

            checkFavorites();

        }

    });

    window.addEventListener("pageshow", checkFavorites);

    // JSON VERİLERİNİ YÜKLE

    try {

        const response = await fetch("data/products.json");

        if (!response.ok) {

            throw new Error(`HTTP ${response.status}`);

        }

        products = await response.json();

        previousFavorites =
            JSON.stringify(getFavorites());

        renderFavorites();

    } catch (error) {

        console.error("Favoriler hatası:", error);

        total.textContent =
            "Favori ürünler yüklenemedi.";

    }

});
