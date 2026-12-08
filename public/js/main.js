// cart.js - a simple shopping cart that lives in the browser's localStorage.
//
// The cart is saved as a list of { id, qty } objects, for example:
//   [ { "id": "1", "qty": 2 }, { "id": "4", "qty": 1 } ]
// Only ids and quantities are stored. Names, prices and images are looked
// up from /api/products, so they always match products.json.
//
// You do NOT need to change this file to style your cart.
// To change how a cart row looks, edit cartItemHTML() and cartSummaryHTML()
// below, or just style the class names they use in your CSS.

const CART_KEY = 'cart';

// ---------- HTML templates: change these to restyle the cart page ----------

// HTML for one row in the cart. "product" comes from products.json.
function cartItemHTML(product, qty) {
    return `
    <div class="col">
        <article class="card h-100 shadow-sm product-card">
            <img src="${product.image}" alt="${product.alt}" class="card-img-top mx-auto float-start d-inline" width="200px" height="200px">
            <div class="card-body">
                <hr>
                <a href="/product/${product.id}"><h2>${product.name}</h2></a>
                <p>Category: ${product.category}</p>
                <p class="d-inline fs-5"><strong>${euro(product.price)}</strong> each</p>
                <label for="qty-${product.id}"></label>
                <input type="number" class="form-control form-control-sm w-auto d-inline" id="qty-${product.id}" min="1" max="999"
                    value="${qty}" data-qty="${product.id}">
                <hr>
                <p class="fs-5">Total: <strong>${euro(product.price * qty)}</strong></p>
                <button type="button" class="btn btn-secondary d-inline" data-remove="${product.id}">
                Remove <span class="visually-hidden">${product.name}</span>
                </button>
            </div>
        </article>
    </div>`;
}

function checkoutItemHTML(product, qty) {
    return `
    <li class="list-group-item d-flex p-2 justify-content-evenly">
        <img src=${product.image} alt=${product.alt} class="img img-thumbnail d-inline " width="64px" height="64px">
        <a href="/product/${product.id}">${product.name}</a>
            <p class="d-inline fs-5 flex-fill"><strong>${euro(product.price)}</strong> each (x${qty})</p>
            <p class="d-inline fs-5 flex-fill">Total: <strong>${euro(product.price * qty)}</strong></p>
            <button type="button" class="btn btn-secondary d-inline" data-remove="${product.id}">
            Remove <span class="visually-hidden">${product.name}</span>
            </button>
    </li>
    `;
}

// HTML for the total at the bottom of the cart
function cartSummaryHTML(total) {
    return `
    <div>
        <p>Total: <strong>${euro(total)}</strong></p>
        <a href="/checkout"><btn class="btn btn-primary">Go to checkout</btn></a>
    </div>`;
}

// HTML shown when the cart has nothing in it
function emptyCartHTML() {
    return `<p>Your cart is empty. <a href="/shop">Visit the shop</a></p>`;
}

// ---------- reading and saving the cart ----------

// get the cart from localStorage (an empty list if nothing is saved yet)
function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch (error) {
        // the saved data was broken, so start again with an empty cart
        return [];
    }
}

// save the cart to localStorage and update the count in the nav
function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartCount();
}

// add one of a product (or more, if qty is given)
function addToCart(id, qty = 1) {
    const cart = getCart();
    const item = cart.find((i) => i.id === id);
    if (item) {
        item.qty += qty; // already in the cart: increase the quantity
    } else {
        cart.push({ id: id, qty: qty }); // not in the cart yet: add it
    }
    saveCart(cart);
}

// change the quantity of a product that is already in the cart
function setQuantity(id, qty) {
    const cart = getCart();
    const item = cart.find((i) => i.id === id);
    if (item) {
        item.qty = qty;
        saveCart(cart);
    }
}

// take a product out of the cart completely
function removeFromCart(id) {
    const cart = getCart().filter((i) => i.id !== id);
    saveCart(cart);
}

// empty the whole cart (useful after checkout)
function clearCart() {
    saveCart([]);
}

// total number of items, e.g. 2 coffees + 1 mug = 3
function cartCount() {
    return getCart().reduce((sum, i) => sum + i.qty, 0);
}

// ---------- updating the page ----------

// format a number as euro, e.g. 12.5 -> "€12.50"
function euro(amount) {
    return '€' + Number(amount).toFixed(2);
}

// put the item count into every element with data-cart-count
function updateCartCount() {
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
        el.textContent = cartCount();
    });
}

// build the cart page from what is in localStorage
async function renderCart() {
    const container = document.getElementById('cart-items');
    const cart = getCart();

    if (cart.length === 0) {
        container.innerHTML = emptyCartHTML();
        return;
    }

    // get the full product details from the server
    const response = await fetch('/api/products');
    const products = await response.json();

    let rows = '';
    let total = 0;
    cart.forEach((item) => {
        const product = products.find((p) => p.id === item.id);
        if (product) {
            rows += cartItemHTML(product, item.qty);
            total += product.price * item.qty;
        }
    });

    // Update container
    container.innerHTML = `${rows}`;
    // Update summary
    const summary = document.getElementById('cart-summary');
    summary.innerHTML = cartSummaryHTML(total);
}

// build the checkout page from what is in localStorage. Very similar to renderCart
async function renderCheckout() {
    const container = document.getElementById('checkout-items');
    const cart = getCart();
    if (cart.length === 0) {
        container.innerHTML = `<p>No items in cart. Add some from the <a href="/shop">shop</a>?~</p>`;
        return;
    }

    // get the full product details from the server
    const response = await fetch('/api/products');
    const products = await response.json();

    // Render checkout page
    let rows = '';
    let total = 0;
    cart.forEach((item) => {
        const product = products.find((p) => p.id === item.id);
        if (product) {
            rows += checkoutItemHTML(product, item.qty);
            total += product.price * item.qty;
        }
    });

    // Update container
    container.innerHTML = `<ul class="list-group list-group-flush"  style="width: 100%">${rows}</ul>`;
    // Update summary
    document.getElementById('checkout-summary').innerHTML = 
        `<p>Total: <strong>${euro(total)}</strong></p>`;
}

// ---------- listening for clicks and changes ----------

// one click listener for the whole page. It checks what was clicked.
document.addEventListener('click', (event) => {
    // an "Add to cart" button
    const addButton = event.target.closest('[data-add-to-cart]');
    if (addButton) {
        const id = addButton.dataset.addToCart;
        addToCart(id);
        // show a message near the button (screen readers read it out too)
        const message = addButton.parentElement.querySelector('[data-cart-message]')
            || document.querySelector('[data-cart-message]');
        if (message) {
            const card = addButton.closest('article');
            const name = card ? card.querySelector('h1, h2').textContent : 'Item';
            message.textContent = `Added ${name} to your cart.`;
        }
    }

    // a "Remove" button on the cart page
    const removeButton = event.target.closest('[data-remove]');
    if (removeButton) {
        removeFromCart(removeButton.dataset.remove);
        renderCart();
        renderCheckout();
    }
});

// a quantity box on the cart page was changed
document.addEventListener('change', async (event) => {
    if (event.target.matches('[data-qty]')) {
        const id = event.target.dataset.qty;
        const qty = parseInt(event.target.value, 10);
        if (qty > 0) {
            setQuantity(id, qty);
        } else {
            removeFromCart(id);
        }
        await renderCart();
        // redrawing the cart replaces the box, so put keyboard focus back on it
        const box = document.getElementById('qty-' + id);
        if (box) box.focus();
    }
});

// when the page first loads
updateCartCount();
if (document.getElementById('cart-items')) {
    renderCart();
}
if (document.getElementById('checkout-items')) {
    renderCheckout();
}