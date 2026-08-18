// CATCART Shared App Logic
// Handles Cart, User Session, Address Selection, and Shared UI components (like the Cart Drawer)

// 1. Image Helpers (Centralized Fallback System)
function getProductImage(product) {
  return product.image || "assets/images/products/default-product.svg";
}

function productImageHTML(product, className = "product-img") {
  const image = getProductImage(product);
  return `
    <img
      src="${image}"
      alt="${product.name}"
      class="${className}"
      loading="lazy"
      onerror="
        this.onerror=null;
        this.src='assets/images/products/default-product.svg';
      "
    >
  `;
}

// Initial State
let cart = JSON.parse(localStorage.getItem('catcart_cart')) || [];
let currentUser = JSON.parse(localStorage.getItem('catcart_user')) || null;
let currentAddress = localStorage.getItem('catcart_address') || "Home - 24 Purrfect Garden, Meow Nagar";

// Predefined addresses for selector
const defaultAddresses = [
  "Home - 24 Purrfect Garden, Meow Nagar",
  "Office - Flat 4B, Scratch Post Tower, Tech Bark",
  "Friends House - 12 Whiskers Lane, Cuddly Chowk"
];

// 2. Cart Operations
function getCart() {
  return cart;
}

function saveCart() {
  localStorage.setItem('catcart_cart', JSON.stringify(cart));
  // Dispatch custom event to notify all components on the page
  window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
}

function addToCart(productId) {
  const existingItem = cart.find(item => item.id === productId);
  const productInfo = window.products.find(p => p.id === productId);
  
  if (!productInfo) return;

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: productId,
      name: productInfo.name,
      price: productInfo.price,
      mrp: productInfo.mrp || productInfo.originalPrice,
      originalPrice: productInfo.originalPrice || productInfo.mrp,
      weight: productInfo.weight || productInfo.quantity,
      quantity: productInfo.quantity || productInfo.weight,
      image: productInfo.image,
      itemCount: 1 // Quantity inside cart
    });
  }
  // Standardize quantity key to represent quantity in cart as well
  const itemInCart = cart.find(item => item.id === productId);
  if (itemInCart) {
    itemInCart.quantity = existingItem ? existingItem.quantity : 1;
  }

  saveCart();
  updateUI();
}

function removeFromCart(productId) {
  const existingItem = cart.find(item => item.id === productId);
  if (existingItem) {
    existingItem.quantity -= 1;
    if (existingItem.quantity <= 0) {
      cart = cart.filter(item => item.id !== productId);
    }
  }
  saveCart();
  updateUI();
}

function updateQuantity(productId, quantity) {
  if (quantity <= 0) {
    cart = cart.filter(item => item.id !== productId);
  } else {
    const existingItem = cart.find(item => item.id === productId);
    if (existingItem) {
      existingItem.quantity = quantity;
    }
  }
  saveCart();
  updateUI();
}

function clearCart() {
  cart = [];
  saveCart();
  updateUI();
}

// 3. Cart Calculations
function getCartTotals() {
  let totalItems = 0;
  let totalMRP = 0;
  let totalPrice = 0;

  cart.forEach(item => {
    totalItems += item.quantity;
    totalMRP += (item.mrp || item.originalPrice || item.price) * item.quantity;
    totalPrice += item.price * item.quantity;
  });

  const discount = totalMRP - totalPrice;
  const deliveryFee = totalPrice >= 199 || totalPrice === 0 ? 0 : 29;
  const handlingCharge = totalPrice > 0 ? 9 : 0;
  const grandTotal = totalPrice + deliveryFee + handlingCharge;

  return {
    totalItems,
    totalMRP,
    totalPrice,
    discount,
    deliveryFee,
    handlingCharge,
    grandTotal
  };
}

// 4. Shared UI Synchronization
function updateUI() {
  // Update Cart pill button in header
  const cartBtnText = document.getElementById('header-cart-btn-text');
  const cartBtnIcon = document.getElementById('header-cart-btn-icon');
  const totals = getCartTotals();

  if (cartBtnText) {
    if (totals.totalItems > 0) {
      cartBtnText.textContent = `${totals.totalItems} items • ₹${totals.totalPrice}`;
      if (cartBtnIcon) cartBtnIcon.style.display = 'inline-block';
    } else {
      cartBtnText.textContent = "My Cart";
      if (cartBtnIcon) cartBtnIcon.style.display = 'none';
    }
  }

  // Update floating checkout bar if on product/main page
  const floatingBar = document.getElementById('floating-cart-bar');
  if (floatingBar) {
    if (totals.totalItems > 0) {
      floatingBar.classList.add('active');
      document.getElementById('floating-bar-text').textContent = `${totals.totalItems} Items | ₹${totals.totalPrice}`;
    } else {
      floatingBar.classList.remove('active');
    }
  }

  // Update product quantity controls on grids
  document.querySelectorAll('.product-qty-control').forEach(container => {
    const pid = container.dataset.productId;
    const cartItem = cart.find(item => item.id === pid);
    const addButton = container.querySelector('.add-btn');
    const adjustControls = container.querySelector('.qty-adjust');
    const qtySpan = container.querySelector('.qty-val');

    if (cartItem) {
      if (addButton) addButton.style.display = 'none';
      if (adjustControls) adjustControls.style.display = 'flex';
      if (qtySpan) qtySpan.textContent = cartItem.quantity;
    } else {
      if (addButton) addButton.style.display = 'block';
      if (adjustControls) adjustControls.style.display = 'none';
    }
  });

  // Render the Cart Drawer items
  renderCartDrawer();
}

// 5. Render sliding Cart Drawer
function renderCartDrawer() {
  const drawerItemsContainer = document.getElementById('cart-drawer-items');
  const drawerFooter = document.getElementById('cart-drawer-footer');
  
  if (!drawerItemsContainer) return;

  const totals = getCartTotals();

  if (cart.length === 0) {
    drawerItemsContainer.innerHTML = `
      <div class="empty-drawer">
        <img src="assets/images/products/default-product.svg" alt="Empty Cart Cat" style="border-radius: 12px; width: 120px; height: 120px; object-fit: contain;">
        <h3>Your cart is empty!</h3>
        <p>Looks like you haven't added any goodies. Fill up your bowl!</p>
        <button class="shop-now-btn" onclick="toggleCartDrawer()">Shop Now</button>
      </div>
    `;
    if (drawerFooter) drawerFooter.style.display = 'none';
    return;
  }

  if (drawerFooter) drawerFooter.style.display = 'block';

  let itemsHtml = '';
  cart.forEach(item => {
    itemsHtml += `
      <div class="cart-drawer-item">
        ${productImageHTML(item, 'item-img')}
        <div class="item-details">
          <h4 class="item-name">${item.name}</h4>
          <span class="item-weight">${item.weight || item.quantity}</span>
          <div class="item-pricing">
            <span class="item-price">₹${item.price}</span>
            ${(item.mrp || item.originalPrice) > item.price ? `<span class="item-mrp">₹${item.mrp || item.originalPrice}</span>` : ''}
          </div>
        </div>
        <div class="qty-adjust small-adjust">
          <button onclick="removeFromCart('${item.id}')">-</button>
          <span class="qty-val">${item.quantity}</span>
          <button onclick="addToCart('${item.id}')">+</button>
        </div>
      </div>
    `;
  });

  drawerItemsContainer.innerHTML = itemsHtml;

  // Render prices in bill summary inside drawer
  const drawerSubtotal = document.getElementById('drawer-subtotal');
  const drawerSavings = document.getElementById('drawer-savings');
  const drawerDelivery = document.getElementById('drawer-delivery');
  const drawerHandling = document.getElementById('drawer-handling');
  const drawerTotal = document.getElementById('drawer-total');

  if (drawerSubtotal) drawerSubtotal.textContent = `₹${totals.totalPrice}`;
  if (drawerSavings) drawerSavings.textContent = totals.discount > 0 ? `-₹${totals.discount}` : '₹0';
  if (drawerDelivery) drawerDelivery.textContent = totals.deliveryFee === 0 ? 'FREE' : `₹${totals.deliveryFee}`;
  if (drawerHandling) drawerHandling.textContent = `₹${totals.handlingCharge}`;
  if (drawerTotal) drawerTotal.textContent = `₹${totals.grandTotal}`;
}

// 6. Toggle drawer visibility
function toggleCartDrawer() {
  const drawer = document.getElementById('cart-drawer-overlay');
  if (drawer) {
    drawer.classList.toggle('active');
  }
}

// 7. Dynamic Address Selection Modal
function openAddressModal() {
  // Create or show address selector modal
  let modal = document.getElementById('address-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'address-modal';
    modal.className = 'modal-overlay';
    document.body.appendChild(modal);
  }

  let optionsHtml = defaultAddresses.map(addr => `
    <div class="address-option ${currentAddress === addr ? 'selected' : ''}" onclick="selectAddress('${addr.replace(/'/g, "\\'")}')">
      <i class="fas ${addr.startsWith('Home') ? 'fa-home' : addr.startsWith('Office') ? 'fa-briefcase' : 'fa-users'}"></i>
      <div>
        <strong>${addr.split(' - ')[0]}</strong>
        <p>${addr.split(' - ')[1]}</p>
      </div>
    </div>
  `).join('');

  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3>Choose delivery address</h3>
        <button class="close-modal-btn" onclick="closeAddressModal()">&times;</button>
      </div>
      <div class="modal-body">
        ${optionsHtml}
        <div class="custom-address-add">
          <input type="text" id="new-custom-address" placeholder="Or enter a new custom address...">
          <button onclick="addCustomAddress()">Add & Save</button>
        </div>
      </div>
    </div>
  `;
  modal.classList.add('active');
}

// Close modal
function closeAddressModal() {
  const modal = document.getElementById('address-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}

function selectAddress(addr) {
  currentAddress = addr;
  localStorage.setItem('catcart_address', addr);
  
  // Update header text
  const label = document.getElementById('header-address-label');
  const detail = document.getElementById('header-address-detail');
  
  if (label && detail) {
    const parts = addr.split(' - ');
    label.textContent = `Delivering to ${parts[0]}`;
    detail.textContent = parts[1];
  }
  
  closeAddressModal();
}

function addCustomAddress() {
  const input = document.getElementById('new-custom-address');
  if (input && input.value.trim() !== "") {
    const customAddr = `Saved Address - ${input.value.trim()}`;
    defaultAddresses.push(customAddr);
    selectAddress(customAddr);
  }
}

// 8. Authentication Simulation
function openLoginModal() {
  let modal = document.getElementById('login-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'login-modal';
    modal.className = 'modal-overlay';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal-content login-box">
      <div class="modal-header">
        <h3>Login / Signup</h3>
        <button class="close-modal-btn" onclick="closeLoginModal()">&times;</button>
      </div>
      <div class="modal-body text-center">
        <div class="brand-mascot">
          <span style="font-size: 3rem;">🐱</span>
          <h2>CATCART</h2>
          <p>Delivered in 10 meow-nutes!</p>
        </div>
        <div id="login-form-stage">
          <p class="login-prompt">Enter your phone number to proceed</p>
          <div class="phone-input-wrap">
            <span class="country-code">+91</span>
            <input type="tel" id="login-phone" maxlength="10" placeholder="Enter Mobile Number" oninput="validatePhone()">
          </div>
          <button id="login-submit-btn" class="primary-btn disabled" disabled onclick="sendOTP()">Send OTP</button>
        </div>
      </div>
    </div>
  `;
  modal.classList.add('active');
}

function closeLoginModal() {
  const modal = document.getElementById('login-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}

function validatePhone() {
  const phone = document.getElementById('login-phone').value;
  const btn = document.getElementById('login-submit-btn');
  if (phone.length === 10 && /^\d+$/.test(phone)) {
    btn.classList.remove('disabled');
    btn.removeAttribute('disabled');
  } else {
    btn.classList.add('disabled');
    btn.setAttribute('disabled', 'true');
  }
}

function sendOTP() {
  const phone = document.getElementById('login-phone').value;
  const stage = document.getElementById('login-form-stage');
  
  stage.innerHTML = `
    <p class="login-prompt">Enter 4-digit OTP sent to <strong>+91 ${phone}</strong></p>
    <div class="otp-input-wrap">
      <input type="text" class="otp-digit" maxlength="1" onkeyup="focusNext(this, 'o2')">
      <input type="text" class="otp-digit" id="o2" maxlength="1" onkeyup="focusNext(this, 'o3')">
      <input type="text" class="otp-digit" id="o3" maxlength="1" onkeyup="focusNext(this, 'o4')">
      <input type="text" class="otp-digit" id="o4" maxlength="1" onkeyup="verifyOTP('${phone}')">
    </div>
    <div class="otp-timer">Resend OTP in <span id="resend-countdown">30</span>s</div>
    <button id="otp-verify-btn" class="primary-btn" onclick="verifyOTP('${phone}')">Verify & Proceed</button>
  `;

  // Focus on first input
  setTimeout(() => {
    document.querySelector('.otp-digit').focus();
  }, 100);

  // Timer simulation
  let sec = 30;
  const interval = setInterval(() => {
    sec--;
    const timerSpan = document.getElementById('resend-countdown');
    if (timerSpan) {
      timerSpan.textContent = sec;
    }
    if (sec <= 0) {
      clearInterval(interval);
      const timerDiv = document.querySelector('.otp-timer');
      if (timerDiv) {
        timerDiv.innerHTML = `<a href="#" onclick="sendOTP()" style="color: var(--primary-green); font-weight: bold; text-decoration: none;">Resend OTP</a>`;
      }
    }
  }, 1000);
}

function focusNext(current, nextId) {
  if (current.value.length === 1) {
    const next = document.getElementById(nextId);
    if (next) next.focus();
  }
}

function verifyOTP(phone) {
  currentUser = {
    phone: phone,
    name: "Happy Cat Lover",
    joined: new Date().toLocaleDateString()
  };
  localStorage.setItem('catcart_user', JSON.stringify(currentUser));
  
  closeLoginModal();
  updateAuthUI();
}

function logoutUser() {
  currentUser = null;
  localStorage.removeItem('catcart_user');
  updateAuthUI();
}

function updateAuthUI() {
  const accountBtn = document.getElementById('header-account-btn');
  if (accountBtn) {
    if (currentUser) {
      accountBtn.innerHTML = `
        <div class="user-account-dropdown">
          <span class="nav-text"><i class="far fa-user"></i> Meow Account</span>
          <div class="dropdown-content">
            <div class="dropdown-header">
              <strong>${currentUser.name}</strong>
              <p>${currentUser.phone}</p>
            </div>
            <a href="order-success.html"><i class="fas fa-shipping-fast"></i> Track Order</a>
            <hr>
            <button onclick="logoutUser()"><i class="fas fa-sign-out-alt"></i> Logout</button>
          </div>
        </div>
      `;
    } else {
      accountBtn.innerHTML = `
        <button onclick="openLoginModal()" class="login-nav-btn">Login</button>
      `;
    }
  }
}

// 9. Search Engine Functionality
function setupSearch() {
  const searchInput = document.getElementById('global-search-input');
  if (!searchInput) return;

  const placeholders = ["Search 'milk'", "Search 'cat food'", "Search 'bread'", "Search 'tomato'", "Search 'chocolate'"];
  let placeholderIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  let isPaused = false;

  function typePlaceholder() {
    if (!searchInput || document.activeElement === searchInput) return;

    const currentText = placeholders[placeholderIndex];
    if (isDeleting) {
      searchInput.setAttribute('placeholder', currentText.substring(0, charIndex--));
    } else {
      searchInput.setAttribute('placeholder', currentText.substring(0, charIndex++));
    }

    let speed = isDeleting ? 40 : 80;

    if (!isDeleting && charIndex === currentText.length + 1) {
      isPaused = true;
      speed = 1500;
      isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      placeholderIndex = (placeholderIndex + 1) % placeholders.length;
      speed = 500;
    }

    setTimeout(typePlaceholder, speed);
  }

  typePlaceholder();

  // Search input change events
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    const isProductPage = window.location.pathname.includes('product.html');
    
    if (isProductPage) {
      if (typeof filterAndRenderProducts === 'function') {
        filterAndRenderProducts(null, query);
      }
    } else {
      if (query.length > 1) {
        sessionStorage.setItem('catcart_search_query', query);
        setTimeout(() => {
          if (searchInput.value.trim() !== '') {
            window.location.href = 'product.html';
          }
        }, 800);
      }
    }
  });

  if (window.location.pathname.includes('product.html')) {
    const savedQuery = sessionStorage.getItem('catcart_search_query');
    if (savedQuery) {
      searchInput.value = savedQuery;
      sessionStorage.removeItem('catcart_search_query');
      setTimeout(() => {
        if (typeof filterAndRenderProducts === 'function') {
          filterAndRenderProducts(null, savedQuery);
        }
      }, 100);
    }
  }
}

// 10. Initialization
document.addEventListener('DOMContentLoaded', () => {
  selectAddress(currentAddress);
  updateAuthUI();
  setupSearch();
  updateUI();
});
