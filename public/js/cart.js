// USLS Bookstore — shared cart logic (localStorage-based, no login)

const CART_KEY = 'usls_cart';

function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || {};
    } catch {
        return {};
    }
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
}

function addToCart(product, quantity) {
    const cart = getCart();
    const existingQty = cart[product.product_id]?.quantity || 0;
    const newQty = Math.min(product.stock_quantity, existingQty + quantity);
    cart[product.product_id] = {
        product_id: product.product_id,
        name: product.name,
        price: Number(product.price),
        quantity: newQty
    };
    saveCart(cart);
}

function removeFromCart(productId) {
    const cart = getCart();
    delete cart[productId];
    saveCart(cart);
}

function setQuantity(productId, qty) {
    const cart = getCart();
    if (!cart[productId]) return;
    if (qty <= 0) {
        delete cart[productId];
    } else {
        cart[productId].quantity = qty;
    }
    saveCart(cart);
}

function cartTotal() {
    const cart = getCart();
    return Object.values(cart).reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function cartCount() {
    const cart = getCart();
    return Object.values(cart).reduce((sum, item) => sum + item.quantity, 0);
}

function updateCartBadge() {
    const badge = document.getElementById('cart-badge');
    if (!badge) return;
    const count = cartCount();
    if (count > 0) {
        badge.textContent = count;
        badge.style.display = 'inline';
    } else {
        badge.style.display = 'none';
    }
}

function money(amount) {
    return '₱' + Number(amount).toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
}

document.addEventListener('DOMContentLoaded', updateCartBadge);
