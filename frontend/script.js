const grid = document.querySelector('#product-grid');
const cartItems = document.querySelector('#cart-items');
const cartCount = document.querySelector('#cart-count');
const cartLabel = document.querySelector('#cart-label');
const checkoutButton = document.querySelector('#checkout-button');
const result = document.querySelector('#checkout-result');
const money = (amount) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(amount).replace('PHP', '₱');
let products = [];
let cart = [];

async function loadProducts() {
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('Could not load products');
    products = await response.json();
    renderProducts();
    renderCart();
  } catch (_error) {
    grid.innerHTML = '<p class="loading">We could not load the collection. Please refresh to try again.</p>';
  }
}

function renderProducts() {
  grid.innerHTML = products.map((product) => {
    const inCart = cart.find((item) => item.id === product.id)?.quantity || 0;
    const available = product.stock - inCart;
    return `<article class="product-card">
      <div class="product-image-wrap">
        <img class="product-image" src="${product.image}" alt="${product.alt}" loading="lazy">
        <span class="product-badge ${available <= 0 ? 'sold-out' : ''}">${available <= 0 ? 'SOLD OUT' : product.category.toUpperCase()}</span>
      </div>
      <div class="product-details">
        <p class="product-meta">${product.brand}</p>
        <div class="product-title-row"><h3>${product.name}</h3><span class="product-price">${money(product.price)}</span></div>
        <p class="stock-note">${available > 0 ? `${available} available` : 'Currently unavailable'}</p>
        <button class="add-button" type="button" data-add="${product.id}" ${available <= 0 ? 'disabled' : ''}>${available <= 0 ? 'Sold out' : 'Add to bag ＋'}</button>
      </div>
    </article>`;
  }).join('');
}

function renderCart() {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCount.textContent = itemCount;
  cartLabel.textContent = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="empty-cart">Your bag is looking a little light. Go find your next favorite pair.</p>';
    document.querySelector('#summary-subtotal').textContent = money(0);
    document.querySelector('#summary-discount').textContent = `− ${money(0)}`;
    document.querySelector('#summary-total').textContent = money(0);
    checkoutButton.disabled = true;
    renderProducts();
    return;
  }
  cartItems.innerHTML = cart.map((item) => {
    const product = products.find((entry) => entry.id === item.id);
    return `<article class="cart-row">
      <img class="cart-thumb" src="${product.image}" alt="${product.alt}">
      <div><h3 class="cart-product-name">${product.name}</h3><p class="cart-product-price">${money(product.price)} each</p>
        <div class="quantity-control"><button type="button" data-quantity="${product.id}" data-change="-1" aria-label="Remove one ${product.name}">−</button><span>${item.quantity}</span><button type="button" data-quantity="${product.id}" data-change="1" aria-label="Add one ${product.name}" ${item.quantity >= product.stock ? 'disabled' : ''}>＋</button></div>
      </div>
      <div class="cart-row-end"><span class="cart-row-subtotal">${money(product.price * item.quantity)}</span><button class="remove-button" type="button" data-remove="${product.id}">Remove</button></div>
    </article>`;
  }).join('');
  const subtotal = cart.reduce((sum, item) => sum + products.find((product) => product.id === item.id).price * item.quantity, 0);
  const discount = subtotal > 10000 ? Math.floor(subtotal * 0.1) : 0;
  document.querySelector('#summary-subtotal').textContent = money(subtotal);
  document.querySelector('#summary-discount').textContent = `− ${money(discount)}`;
  document.querySelector('#summary-total').textContent = money(subtotal - discount);
  checkoutButton.disabled = false;
  renderProducts();
}

grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  const id = Number(button.dataset.add);
  const product = products.find((entry) => entry.id === id);
  const item = cart.find((entry) => entry.id === id);
  if (item) item.quantity += 1;
  else cart.push({ id, quantity: 1 });
  if (item && item.quantity > product.stock) item.quantity = product.stock;
  result.textContent = '';
  renderCart();
});

cartItems.addEventListener('click', (event) => {
  const quantityButton = event.target.closest('[data-quantity]');
  const removeButton = event.target.closest('[data-remove]');
  if (removeButton) cart = cart.filter((item) => item.id !== Number(removeButton.dataset.remove));
  if (quantityButton) {
    const id = Number(quantityButton.dataset.quantity);
    const item = cart.find((entry) => entry.id === id);
    const product = products.find((entry) => entry.id === id);
    item.quantity += Number(quantityButton.dataset.change);
    if (item.quantity <= 0) cart = cart.filter((entry) => entry.id !== id);
    if (item && item.quantity > product.stock) item.quantity = product.stock;
  }
  result.textContent = '';
  renderCart();
});

checkoutButton.addEventListener('click', async () => {
  checkoutButton.disabled = true;
  checkoutButton.innerHTML = 'Calculating… <span>✳</span>';
  result.className = 'checkout-result';
  result.textContent = '';
  try {
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cart })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Checkout failed.');
    result.innerHTML = `<strong>Order calculated by COBOL ✓</strong><br>Subtotal ${money(data.subtotal)} · Discount ${money(data.discount)} · Total ${money(data.total)}`;
    cart = [];
    renderCart();
  } catch (error) {
    result.className = 'checkout-result error';
    result.textContent = error.message;
  } finally {
    checkoutButton.innerHTML = 'Checkout <span>↗</span>';
    checkoutButton.disabled = cart.length === 0;
  }
});

loadProducts();
