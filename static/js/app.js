document.addEventListener("DOMContentLoaded", () => {
    initGarland();
    initRoomCalculator();
    initFeedbackForm();
    initCatalogAndFeatured();
    initProductPage();
    initCartPage();
    initProfilePage();
});

//Калькулятор подбора диагонали (ПР 2)
function initRoomCalculator() {
    const form = document.querySelector("#room-calc-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const areaInput = form.querySelector("#room-area");
        const distInput = form.querySelector("#view-dist");
        const areaErr = document.querySelector("#area-error");
        const distErr = document.querySelector("#dist-error");
        const resultBox = document.querySelector("#calc-result");

        areaErr.textContent = "";
        distErr.textContent = "";
        let valid = true;

        const area = Number(areaInput.value);
        const dist = Number(distInput.value);

        if (!areaInput.value || area < 5 || area > 100) {
            areaErr.textContent = "Укажите площадь от 5 до 100 м²";
            valid = false;
        }
        if (!distInput.value || dist < 1 || dist > 6) {
            distErr.textContent = "Укажите расстояние от 1 до 6 м";
            valid = false;
        }

        if (!valid) {
            resultBox.classList.add("is-hidden");
            return;
        }

        let rec = "32–43 дюйма";
        if (dist >= 2.2 && dist < 3.0) rec = "50–55 дюймов";
        else if (dist >= 3.0) rec = "65–75 дюймов";

        resultBox.textContent = `Для комнаты ${area} м² и расстояния ${dist} м оптимальна диагональ: ${rec}.`;
        resultBox.classList.remove("is-hidden");
    });
}

//  Форма обратной связи (ПР 2)
function initFeedbackForm() {
    const form = document.querySelector("#feedback-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = form.querySelector("#fb-name");
        const email = form.querySelector("#fb-email");
        const msg = form.querySelector("#fb-msg");

        const nameErr = document.querySelector("#fb-name-err");
        const emailErr = document.querySelector("#fb-email-err");
        const msgErr = document.querySelector("#fb-msg-err");
        const status = document.querySelector("#fb-status");

        nameErr.textContent = "";
        emailErr.textContent = "";
        msgErr.textContent = "";
        let valid = true;

        if (name.value.trim().length < 2) {
            nameErr.textContent = "Введите имя (минимум 2 символа)";
            valid = false;
        }
        if (!email.validity.valid) {
            emailErr.textContent = "Введите корректный адрес электронной почты";
            valid = false;
        }
        if (msg.value.trim().length < 10) {
            msgErr.textContent = "Сообщение должно содержать минимум 10 символов";
            valid = false;
        }

        if (!valid) {
            status.classList.add("is-hidden");
            return;
        }

        status.textContent = "Спасибо! Ваше сообщение проверено и принято.";
        status.className = "status-box is-success";
        form.reset();
    });
}

// Построение карточки ТВ 
function createTvCard(tv) {
    const article = document.createElement("article");
    article.className = "card";

    const img = document.createElement("img");
    img.src = "/images/tv.svg";
    img.alt = tv.name;
    img.className = "product-card-img";

    const h3 = document.createElement("h3");
    h3.className = "card-title";
    h3.textContent = tv.name;

    const meta = document.createElement("p");
    meta.className = "card-meta";
    meta.textContent = `${tv.diagonal}" • ${tv.resolution} • Комната ${tv.room_area_min}–${tv.room_area_max} м²`;

    const price = document.createElement("p");
    price.className = "card-price";
    price.textContent = `${tv.price.toLocaleString("ru-RU")} ₽`;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const link = document.createElement("a");
    link.href = `product.html?id=${tv.id}`;
    link.className = "btn btn-secondary";
    link.textContent = "Подробнее";

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn add-cart-btn";
    addBtn.textContent = "В корзину";
    addBtn.dataset.id = tv.id;
    addBtn.dataset.name = tv.name;
    addBtn.dataset.price = tv.price;

    actions.append(link, addBtn);
    article.append(img, h3, meta, price, actions);
    return article;
}
function addToCart(id, name, price) {
    const cart = JSON.parse(localStorage.getItem("tv_cart") ?? "[]");
    const existing = cart.find(item => item.id === id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ id, name, price, quantity: 1 });
    }
    localStorage.setItem("tv_cart", JSON.stringify(cart));
    window.location.href = "cart.html";
}

//Загрузка каталога и популярных моделей с сервера (ПР 2 + ПР 3)
async function initCatalogAndFeatured() {
    const featuredEl = document.querySelector("#featured-tvs");
    const catalogEl = document.querySelector("#catalog-grid");
    if (!featuredEl && !catalogEl) return;

    try {
        const res = await fetch("/api/tvs");
        if (!res.ok) throw new Error("Ошибка сервера");
        const tvs = await res.json();

        if (featuredEl) {
            featuredEl.textContent = "";
            const frag = document.createDocumentFragment();
            tvs.slice(0, 6).forEach(tv => frag.append(createTvCard(tv)));
            featuredEl.append(frag);
            featuredEl.addEventListener("click", handleCartClick);
        }

        if (catalogEl) {
            const diagSelect = document.querySelector("#filter-diagonal");
            const sortSelect = document.querySelector("#sort-price");

            const renderCatalog = () => {
                let filtered = [...tvs];
                const dVal = diagSelect.value;
                if (dVal === "small") filtered = filtered.filter(t => t.diagonal <= 43);
                else if (dVal === "medium") filtered = filtered.filter(t => t.diagonal >= 50 && t.diagonal <= 55);
                else if (dVal === "large") filtered = filtered.filter(t => t.diagonal >= 65);

                filtered.sort((a, b) => sortSelect.value === "asc" ? a.price - b.price : b.price - a.price);

                catalogEl.textContent = "";
                if (filtered.length === 0) {
                    catalogEl.textContent = "Подходящих моделей не найдено.";
                    return;
                }
                const frag = document.createDocumentFragment();
                filtered.forEach(tv => frag.append(createTvCard(tv)));
                catalogEl.append(frag);
            };

            diagSelect.addEventListener("change", renderCatalog);
            sortSelect.addEventListener("change", renderCatalog);
            catalogEl.addEventListener("click", handleCartClick);
            renderCatalog();
        }
    } catch (err) {
        const target = featuredEl || catalogEl;
        target.textContent = "Не удалось загрузить данные с сервера.";
    }
}

function handleCartClick(e) {
    const btn = e.target.closest(".add-cart-btn");
    if (!btn) return;
    addToCart(Number(btn.dataset.id), btn.dataset.name, Number(btn.dataset.price));
}

//  Страница товара + внешний API ЦБ РФ (ПР 2 + ПР 3)
async function initProductPage() {
    const detailEl = document.querySelector("#product-detail");
    const currBox = document.querySelector("#currency-box");
    if (!detailEl) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || 1;

    try {
        const res = await fetch(`/api/tvs/${id}`);
        if (!res.ok) throw new Error("Товар не найден");
        const tv = await res.json();

        detailEl.textContent = "";
        const h1 = document.createElement("h1");
        h1.textContent = tv.name;
        const pDesc = document.createElement("p");
        pDesc.textContent = tv.description;
        const pSpecs = document.createElement("p");
        pSpecs.textContent = `Бренд: ${tv.brand} | Диагональ: ${tv.diagonal}" | Разрешение: ${tv.resolution} | Комната: ${tv.room_area_min}–${tv.room_area_max} м²`;
        const pPrice = document.createElement("p");
        pPrice.className = "card-price";
        pPrice.textContent = `Цена: ${tv.price.toLocaleString("ru-RU")} ₽`;

        const btn = document.createElement("button");
        btn.className = "btn";
        btn.textContent = "Добавить в корзину";
        btn.addEventListener("click", () => addToCart(tv.id, tv.name, tv.price));

        detailEl.append(h1, pDesc, pSpecs, pPrice, btn);

        // Запрос к внешнему API (ЦБ РФ)
        try {
            const cbrRes = await fetch("https://www.cbr-xml-daily.ru/daily_json.js");
            if (!cbrRes.ok) throw new Error("Ошибка API валют");
            const cbrData = await cbrRes.json();
            const usd = cbrData.Valute?.USD?.Value;
            const eur = cbrData.Valute?.EUR?.Value;
            if (!usd || !eur) {
                currBox.textContent = "Данные о курсах валют отсутствуют.";
                return;
            }
            const priceUsd = (tv.price / usd).toFixed(2);
            const priceEur = (tv.price / eur).toFixed(2);
            currBox.textContent = `Ориентировочно: ${priceUsd} $ / ${priceEur} € (по курсу ЦБ РФ)`;
        } catch (netErr) {
            currBox.classList.add("is-error");
            currBox.textContent = "Не удалось загрузить курс валют (нет сети или сервис недоступен). Цены указаны в рублях.";
        }
    } catch (err) {
        detailEl.textContent = "Ошибка загрузки товара.";
    }
}

//  Корзина и оформление заказа (ПР 2 + ПР 3)
function initCartPage() {
    const container = document.querySelector("#cart-container");
    if (!container) return;

    const statusBox = document.querySelector("#order-status");

    const renderCart = () => {
        const cart = JSON.parse(localStorage.getItem("tv_cart") ?? "[]");
        container.textContent = "";

        if (cart.length === 0) {
            container.textContent = "Ваша корзина пуста.";
            return;
        }

        let total = 0;
        const ul = document.createElement("ul");
        cart.forEach((item, idx) => {
            total += item.price * item.quantity;
            const li = document.createElement("li");
            li.textContent = `${item.name} — ${item.quantity} шт. (${(item.price * item.quantity).toLocaleString("ru-RU")} ₽) `;
            const delBtn = document.createElement("button");
            delBtn.className = "btn btn-secondary";
            delBtn.textContent = "Удалить";
            delBtn.addEventListener("click", () => {
                cart.splice(idx, 1);
                localStorage.setItem("tv_cart", JSON.stringify(cart));
                renderCart();
            });
            li.append(delBtn);
            ul.append(li);
        });

        const totalP = document.createElement("p");
        totalP.className = "card-price";
        totalP.textContent = `Итого: ${total.toLocaleString("ru-RU")} ₽`;

        const orderBtn = document.createElement("button");
        orderBtn.className = "btn";
        orderBtn.textContent = "Оформить заказ";
        orderBtn.addEventListener("click", async () => {
            const items = cart.map(i => ({ tv_id: i.id, quantity: i.quantity }));
            const res = await fetch("/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ items })
            });
            if (res.status === 401) {
                statusBox.className = "status-box is-error";
                statusBox.textContent = "Для оформления заказа необходимо войти в личный кабинет.";
                return;
            }
            if (res.ok) {
                localStorage.removeItem("tv_cart");
                renderCart();
                statusBox.className = "status-box is-success";
                statusBox.textContent = "Заказ успешно оформлен! Посмотреть его можно в личном кабинете.";
            } else {
                statusBox.className = "status-box is-error";
                statusBox.textContent = "Ошибка при оформлении заказа.";
            }
        });

        container.append(ul, totalP, orderBtn);
    };

    renderCart();
}

//  Личный кабинет: вход, регистрация, заказы (ПР 3)
async function initProfilePage() {
    const authSec = document.querySelector("#auth-section");
    const userSec = document.querySelector("#user-section");
    if (!authSec || !userSec) return;

    const statusBox = document.querySelector("#auth-status");

    const loadProfile = async () => {
        const res = await fetch("/api/me");
        if (res.ok) {
            const user = await res.json();
            authSec.classList.add("is-hidden");
            userSec.classList.remove("is-hidden");
            document.querySelector("#user-name").textContent = user.username;
            document.querySelector("#user-email").textContent = user.email;

            const ordRes = await fetch("/api/orders");
            const orders = await ordRes.json();
            const ordList = document.querySelector("#orders-list");
            ordList.textContent = "";
            if (orders.length === 0) {
                ordList.textContent = "У вас пока нет заказов.";
            } else {
                const ul = document.createElement("ul");
                orders.forEach(o => {
                    const li = document.createElement("li");
                    li.textContent = `Заказ #${o.id}: ${o.tv_name} (${o.diagonal}"), ${o.quantity} шт. — ${o.total_price.toLocaleString("ru-RU")} ₽`;
                    ul.append(li);
                });
                ordList.append(ul);
            }
        } else {
            authSec.classList.remove("is-hidden");
            userSec.classList.add("is-hidden");
        }
    };

   document.querySelector("#login-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const raw = Object.fromEntries(new FormData(e.target));
        const payload = {
            username: raw.username,
            email: raw.username,
            password: raw.password
        };
        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        if (res.ok) {
            loadProfile();
        } else {
            const err = await res.json().catch(() => ({}));
            statusBox.className = "status-box is-error";
            if (Array.isArray(err.detail)) {
                statusBox.textContent = err.detail.map(d => d.msg).join(", ");
            } else {
                statusBox.textContent = err.detail || "Ошибка входа";
            }
        }
    });

    document.querySelector("#register-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.target));
        const res = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        const body = await res.json();
        if (res.ok) {
            statusBox.className = "status-box is-success";
            statusBox.textContent = "Регистрация успешна! Теперь войдите в аккаунт.";
            e.target.reset();
        } else {
            statusBox.className = "status-box is-error";
            statusBox.textContent = body.detail || "Ошибка регистрации";
        }
    });

    document.querySelector("#logout-btn").addEventListener("click", async () => {
        await fetch("/api/logout", { method: "POST" });
        loadProfile();
    });

    loadProfile();
}
// Новогодняя гирлянда в шапке
function initGarland() {
    const header = document.querySelector(".site-header");
    if (!header) return;

    const garland = document.createElement("div");
    garland.className = "garland";
    garland.setAttribute("aria-hidden", "true");

    for (let i = 0; i < 28; i++) {
        const bulb = document.createElement("span");
        bulb.className = "garland-bulb";
        garland.append(bulb);
    }

    header.append(garland);
}
function syncAuthScreen() {
  const loginScreen = document.getElementById("login-screen");
  const registerScreen = document.getElementById("register-screen");
  if (!loginScreen || !registerScreen) return;

  const isRegister = window.location.hash === "#register";
  loginScreen.hidden = isRegister;
  registerScreen.hidden = !isRegister;
}

window.addEventListener("hashchange", syncAuthScreen);
document.addEventListener("DOMContentLoaded", syncAuthScreen);
