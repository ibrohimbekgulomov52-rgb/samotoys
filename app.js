const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

// ---- DEMO MAHSULOTLAR (keyinchalik backenddan keladi) ----
const PRODUCTS = [
  { id: 1, name: "Lego konstruktor", price: 120000, category: "konstruktor", emoji: "🧱" },
  { id: 2, name: "Plush ayiq",        price: 85000,  category: "yumshoq",    emoji: "🧸" },
  { id: 3, name: "Mashina to'plami", price: 95000,  category: "mashina",    emoji: "🚗" },
  { id: 4, name: "Qo'g'irchoq seti", price: 110000, category: "qo'g'irchoq", emoji: "👧" },
  { id: 5, name: "Lego Duplo",        price: 135000, category: "konstruktor", emoji: "🏗️" },
  { id: 6, name: "Kauchuk to'p",      price: 35000,  category: "sport",      emoji: "⚽" },
  { id: 7, name: "Puzzle 100 qism",   price: 55000,  category: "boshqalar",  emoji: "🧩" },
  { id: 8, name: "Robototexnika kit", price: 180000, category: "konstruktor", emoji: "🤖" },
];

const CATEGORIES = [
  { key: "all",        label: "Barchasi" },
  { key: "konstruktor",label: "Konstruktor" },
  { key: "yumshoq",   label: "Yumshoq" },
  { key: "mashina",   label: "Mashina" },
  { key: "sport",     label: "Sport" },
  { key: "boshqalar", label: "Boshqalar" },
];

const DELIVERY_PRICES = { tashkent: 15000, region: 25000, pickup: 0 };

// ---- STATE ----
let cart = {};
let currentCategory = "all";
let deliveryType = "tashkent";

// ---- INIT ----
function init() {
  renderCategories();
  renderProducts();
}

// ---- NAVIGATION ----
function showPage(name) {
  document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("page-" + name).classList.remove("hidden");
  document.querySelectorAll(".nav-btn")[name === "catalog" ? 0 : 1].classList.add("active");

  if (name === "cart") renderCart();
}

// ---- CATEGORIES ----
function renderCategories() {
  const el = document.getElementById("categories");
  el.innerHTML = CATEGORIES.map(c => `
    <button class="cat-btn ${c.key === currentCategory ? "active" : ""}"
            onclick="filterCategory('${c.key}')">
      ${c.label}
    </button>
  `).join("");
}

function filterCategory(key) {
  currentCategory = key;
  renderCategories();
  renderProducts();
}

// ---- PRODUCTS ----
function renderProducts() {
  const filtered = currentCategory === "all"
    ? PRODUCTS
    : PRODUCTS.filter(p => p.category === currentCategory);

  document.getElementById("products-grid").innerHTML = filtered.map(p => `
    <div class="product-card">
      <div class="product-img-placeholder">${p.emoji}</div>
      <div class="product-info">
        <div class="product-name">${p.name}</div>
        <div class="product-price">${p.price.toLocaleString()} so'm</div>
        <button class="add-btn" onclick="addToCart(${p.id})">
          ${cart[p.id] ? "✓ " + cart[p.id] + " ta" : "+ Savatga"}
        </button>
      </div>
    </div>
  `).join("");
}

// ---- CART ----
function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  updateCartBadge();
  renderProducts();
  tg.HapticFeedback.impactOccurred("light");
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  updateCartBadge();
  renderProducts();
  renderCart();
}

function updateCartBadge() {
  const total = Object.values(cart).reduce((s, q) => s + q, 0);
  const badge = document.getElementById("cart-badge");
  badge.textContent = total;
  badge.classList.toggle("hidden", total === 0);
}

function renderCart() {
  const ids = Object.keys(cart).map(Number);
  const empty = document.getElementById("cart-empty");
  const content = document.getElementById("cart-content");

  if (ids.length === 0) {
    empty.classList.remove("hidden");
    content.classList.add("hidden");
    return;
  }

  empty.classList.add("hidden");
  content.classList.remove("hidden");

  const itemsEl = document.getElementById("cart-items");
  itemsEl.innerHTML = ids.map(id => {
    const p = PRODUCTS.find(x => x.id === id);
    const qty = cart[id];
    return `
      <div class="cart-item">
        <div class="cart-item-emoji">${p.emoji}</div>
        <div class="cart-item-info">
          <div class="cart-item-name">${p.name}</div>
          <div class="cart-item-price">${(p.price * qty).toLocaleString()} so'm</div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty(${id}, -1)">−</button>
          <span class="qty-num">${qty}</span>
          <button class="qty-btn" onclick="changeQty(${id}, 1)">+</button>
        </div>
      </div>
    `;
  }).join("");

  updateTotals();
}

function updateDelivery(input) {
  deliveryType = input.value;
  const addressBlock = document.getElementById("address-block");
  addressBlock.style.display = deliveryType === "pickup" ? "none" : "block";
  updateTotals();
}

function updateTotals() {
  const itemsSum = Object.entries(cart).reduce((s, [id, qty]) => {
    const p = PRODUCTS.find(x => x.id === Number(id));
    return s + (p ? p.price * qty : 0);
  }, 0);
  const delPrice = DELIVERY_PRICES[deliveryType] || 0;
  const total = itemsSum + delPrice;

  document.getElementById("items-sum").textContent = itemsSum.toLocaleString() + " so'm";
  document.getElementById("delivery-sum").textContent = delPrice === 0 ? "Bepul" : delPrice.toLocaleString() + " so'm";
  document.getElementById("total-price").textContent = total.toLocaleString() + " so'm";
}

// ---- ORDER SUBMIT ----
function submitOrder() {
  const phone = document.getElementById("phone-input").value.trim();
  const address = document.getElementById("address-input")?.value.trim() || "";

  if (!phone) {
    tg.showAlert("Iltimos telefon raqamingizni kiriting!");
    return;
  }
  if (deliveryType !== "pickup" && !address) {
    tg.showAlert("Iltimos manzilingizni kiriting!");
    return;
  }

  const itemsSum = Object.entries(cart).reduce((s, [id, qty]) => {
    const p = PRODUCTS.find(x => x.id === Number(id));
    return s + (p ? p.price * qty : 0);
  }, 0);
  const delPrice = DELIVERY_PRICES[deliveryType] || 0;

  const orderData = {
    items: Object.entries(cart).map(([id, qty]) => {
      const p = PRODUCTS.find(x => x.id === Number(id));
      return { id: Number(id), name: p.name, price: p.price, qty };
    }),
    deliveryType,
    deliveryPrice: delPrice,
    totalPrice: itemsSum + delPrice,
    address,
    phone,
  };

  tg.sendData(JSON.stringify(orderData));
}

init();
