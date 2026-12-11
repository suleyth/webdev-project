// main.js - Contains:
// - a simple shopping cart that lives in the browser's localStorage.
//
// The cart is saved as a list of { id, qty } objects, for example:
//   [ { "id": "1", "qty": 2 }, { "id": "4", "qty": 1 } ]
// Only ids and quantities are stored. Names, prices and images are looked
// up from /api/products, so they always match products.json.
//
// - An extremely insecure login/register system that also lives in localStorage.

const CART_KEY = 'cart';
// stores registered accounts
const ACCOUNTS_KEY = 'accounts';
// Stores the username of the currently logged in account or `null` if no account is logged in
const SESSION_KEY = 'session';

// ---------- HTML templates: change these to restyle the cart page ----------

// HTML for one row in the cart. "product" comes from products.json.
function cartItemHTML(product, qty) {
    return `
    <div class="col">
        <article class="card h-100 shadow-sm product-card">
            <img src="${product.image}" alt="${product.alt}" class="card-img-top mx-auto float-start d-inline" width="200" height="200" lazy>
            <div class="card-body">
                <hr>
                <a href="/product/${product.id}"><h2>${product.name}</h2></a>
                <p>Category: ${product.category}</p>
                <p class="d-inline fs-5"><strong>${euro(product.price)}</strong> each</p>
                <label for="qty-${product.id}" style="display: none;">Quantity</label>
                <input id="qty-${product.id}" name="qty-${product.id}" type="number" class="form-control form-control-sm w-auto d-inline" id="qty-${product.id}" min="1" max="999"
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
    <li class="list-group-item d-flex align-items-center gap-2 p-2">
        <img src="${product.image}" alt="${product.alt}" class="img-thumbnail" width="64" height="64" lazy>
        <div class="flex-grow-1">
            <a href="/product/${product.id}" class="d-block fw-bold text-break">${product.name}</a>
            <span class="fs-6">${euro(product.price)} each (×${qty})</span>
        </div>
        <div class="text-end">
            <div class="fs-5">Total: <strong>${euro(product.price * qty)}</strong></div>
            <button type="button" class="btn btn-sm btn-secondary" data-remove="${product.id}">
                Remove <span class="visually-hidden">${product.name}</span>
            </button>
        </div>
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

// ---------- login/register ----------

function getSession() {
    try {
        return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
    } catch (error) {
        // assume no one logged in
        return null;
    }
}

function saveSession(loggedInUser) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(loggedInUser));
}

function getAccounts() {
    try {
        return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {};
    } catch (error) {
        // the saved data was broken, so start again with an empty accounts value
        return {};
    }
}

function saveAccounts(accounts) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

// register button handler
function onclickRegister() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();
    let msg = document.getElementById("register-msg")
    let accounts = getAccounts();
    if (!username || !password) {
        msg.innerHTML = `<p class="error">Please fill in both fields.</p>`;
        return;
    }

    if (accounts[username] !== undefined) {
        msg.innerHTML = `<p class="error">There is already an account with that username.</p>`;
        return;
    }
    accounts[username] = password;
    saveAccounts(accounts);
    msg.innerHTML = `<p>Registered user "${username}" correctly. You can <a href="/login">log in</a> now.</p>`
}

// Log in button handler
function onclickLogin() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();
    let msg = document.getElementById("login-msg")
    if (!username || !password) {
        msg.innerHTML = `<p class="error">Please fill in both fields.</p>`;
        return;
    }

    let accounts = getAccounts();
    let session = getSession();
    if (session !== null) {
        msg.innerHTML = `<p>Already logged in as "${session}". New log in will override.</p>`
    }

    if (accounts[username] === undefined) {
        msg.innerHTML = `<p class="error">There is no account registered with that username. <a href="/register">Register first.</a></p>`;
        return;
    }
    if (accounts[username] !== password) {
        msg.innerHTML = `<p class="error">Invalid password.</p>`;
        return;
    }

    // otherwise, log in succesful
    saveSession(username);
    msg.innerHTML = `<p>Log in succesful. <a href="/checkout">Back to checkout</a> </p>`;
}

// Purchase button handler
function onclickPurchase() {
    const el = document.getElementById("checkout-status")
    el.innerHTML = `<p>Purchase completed! Items are usually shipped in 3~4 flying days. Thank you!</p>`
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

function renderCheckoutActions() {
    const div = document.getElementById('checkout-actions');
    let session = getSession();

    if (session !== null) {
        div.innerHTML = `
        <h3>Please enter your shipping address and payment details!</h3>
        <form class="checkout">
            <div class="form-floating mb-2">
                <input type="text" class="form-control" id="address1" name="address1" placeholder="Witch Street" required aria-required="true"/>
                <label for="address1">Address Line 1</label>
            </div>
            <div class="form-floating mb-2">
                <input type="text" class="form-control" id="address2" name="address2" placeholder="G43 ÑA45" required aria-required="true"/>
                <label for="address2">Address Line 2</label>
            </div>
            <div class="form-floating mb-2">
                <input type="text" class="form-control" id="creditcard" name="creditcard" placeholder="nope" required aria-required="true"/>
                <label for="creditcard">All your credit card information</label>
                <p class="fs-5">(don't worry you can trust us with your credit card)</p>
            </div>
            <button type="button" class="btn btn-primary mb-3" onclick="onclickPurchase()">Purchase</button>
        </form>
        `;
    } else {
        div.innerHTML = `
        <p>You are not logged in.</p>
        <a href="/login"><button class="btn btn-primary mb-3">Log In</button></a>
        <a href="/register"><button class="btn btn-primary mb-3">Register</button></a>
        `;
    }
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
if (document.getElementById('checkout-actions')) {
    renderCheckoutActions();
}