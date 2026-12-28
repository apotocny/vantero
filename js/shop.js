
document.addEventListener("DOMContentLoaded", async () => {

    const grid = document.getElementById("shop-products");
    const search = document.getElementById("shop-search");
    const sort = document.getElementById("shop-sort");
    const count = document.getElementById("product-count");
    const empty = document.getElementById("shop-empty");
    const reset = document.getElementById("reset-filters");
    const filters = document.querySelectorAll(".filter-btn");

    if (!grid) return;

    let products = [];

    const params = new URLSearchParams(window.location.search);

    let category = params.get("category") || "all";

    if (!["all", "classic", "casual", "streetwear"].includes(category)) {
        category = "all";
    }

    search.value = params.get("search") || params.get("q") || "";

    if (params.get("filter") === "new") {
        sort.value = "new";
    }

    function updateFilters() {
        filters.forEach(button => {
            const active = button.dataset.category === category;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
    }

    function displayProducts() {

        const keyword = search.value
            .trim()
            .toLocaleLowerCase("tr-TR");

        let filtered = products.filter(product => {

            const categoryMatch =
                category === "all" ||
                product.category === category;

            const searchableText = [
                product.name,
                product.category,
                product.color,
                product.description
            ].join(" ").toLocaleLowerCase("tr-TR");

            return categoryMatch &&
                   searchableText.includes(keyword);
        });

        switch (sort.value) {

            case "price-asc":
                filtered.sort((a, b) => a.price - b.price);
                break;

            case "price-desc":
                filtered.sort((a, b) => b.price - a.price);
                break;

            case "name":
                filtered.sort((a, b) =>
                    a.name.localeCompare(b.name, "tr")
                );
                break;

            case "new":
                filtered.sort((a, b) =>
                    Number(b.isNew) - Number(a.isNew)
                );
                break;

            case "bestseller":
                filtered.sort((a, b) =>
                    Number(b.isBestSeller) -
                    Number(a.isBestSeller)
                );
                break;
        }

        count.textContent = `${filtered.length} ürün bulundu`;

        grid.innerHTML = "";

        empty.hidden = filtered.length !== 0;

        filtered.forEach(product => {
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

    filters.forEach(button => {
        button.addEventListener("click", () => {
            category = button.dataset.category;
            updateFilters();
            displayProducts();
        });
    });

    search.addEventListener("input", displayProducts);

    sort.addEventListener("change", displayProducts);

    reset.addEventListener("click", () => {
        category = "all";
        search.value = "";
        sort.value = "default";

        updateFilters();
        displayProducts();
    });

    try {
        const response = await fetch("data/products.json");

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        products = await response.json();

        updateFilters();
        displayProducts();

    } catch (error) {
        console.error("Mağaza hatası:", error);
        count.textContent = "Ürünler yüklenemedi.";
    }

});
