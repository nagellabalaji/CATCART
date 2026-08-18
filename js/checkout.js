// CATCART Checkout controller logic

document.addEventListener('DOMContentLoaded', () => {
  // 1. Ensure user is logged in
  const user = JSON.parse(localStorage.getItem('catcart_user'));
  if (!user) {
    window.location.href = 'index.html'; // Redirect to login
    return;
  }

  // Pre-fill phone if available
  const phoneInput = document.getElementById('c-phone');
  if (phoneInput && user.phone) {
    phoneInput.value = user.phone;
  }

  // 2. Pre-fill address if available
  const savedAddress = localStorage.getItem('catcart_address');
  const addressInput = document.getElementById('c-address');
  if (addressInput && savedAddress) {
    // Clean label (Home - 24 Purrfect Garden -> 24 Purrfect Garden)
    const cleaned = savedAddress.includes(' - ') ? savedAddress.split(' - ')[1] : savedAddress;
    addressInput.value = cleaned;
  }

  // 3. Load order summaries
  loadCheckoutSummary();
});

function loadCheckoutSummary() {
  const listContainer = document.getElementById('checkout-items-list');
  const cartItems = getCart();

  if (cartItems.length === 0) {
    alert("Your cart is empty. Redirecting to store.");
    window.location.href = 'product.html';
    return;
  }

  let html = '';
  cartItems.forEach(item => {
    html += `
      <div class="checkout-item-row">
        ${productImageHTML(item, '')}
        <div class="checkout-item-info">
          <h4 class="checkout-item-name">${item.name}</h4>
          <span class="checkout-item-qty">Qty: ${item.quantity} • ${item.weight || item.quantity}</span>
        </div>
        <span class="checkout-item-price">₹${item.price * item.quantity}</span>
      </div>
    `;
  });
  listContainer.innerHTML = html;

  // Bill Calculations
  const totals = getCartTotals();
  let grandTotal = totals.grandTotal;

  document.getElementById('checkout-subtotal').textContent = `₹${totals.totalPrice}`;
  document.getElementById('checkout-discount').textContent = totals.discount > 0 ? `-₹${totals.discount}` : '₹0';
  document.getElementById('checkout-delivery').textContent = totals.deliveryFee === 0 ? 'FREE' : `₹${totals.deliveryFee}`;
  document.getElementById('checkout-handling').textContent = `₹${totals.handlingCharge}`;

  // Check coupon from standalone cart page
  const promoApplied = localStorage.getItem('catcart_promo_applied');
  const promoRow = document.getElementById('checkout-promo-row');
  if (promoApplied === 'true' && totals.totalPrice > 100) {
    promoRow.style.display = 'flex';
    grandTotal -= 50;
  } else {
    promoRow.style.display = 'none';
  }

  document.getElementById('checkout-total').textContent = `₹${grandTotal}`;
}

// Controls payment radio styling and toggling fields
let activePaymentMode = 'upi';

function selectPaymentMode(mode) {
  activePaymentMode = mode;
  
  // Uncheck/Check radio controls
  document.getElementById('pay-upi').checked = (mode === 'upi');
  document.getElementById('pay-card').checked = (mode === 'card');
  document.getElementById('pay-cod').checked = (mode === 'cod');

  // Toggle active CSS layouts
  document.querySelectorAll('.payment-radio-option').forEach(el => {
    el.classList.remove('active');
  });

  document.querySelectorAll('.payment-sub-fields').forEach(el => {
    el.style.display = 'none';
  });

  if (mode === 'upi') {
    document.getElementById('pay-upi').closest('.payment-radio-option').classList.add('active');
    document.getElementById('sub-upi').style.display = 'block';
  } else if (mode === 'card') {
    document.getElementById('pay-card').closest('.payment-radio-option').classList.add('active');
    document.getElementById('sub-card').style.display = 'block';
  } else if (mode === 'cod') {
    document.getElementById('pay-cod').closest('.payment-radio-option').classList.add('active');
    document.getElementById('sub-cod').style.display = 'block';
  }
}

// Places order with loading simulation
function handlePlaceOrder() {
  // Validate forms
  const name = document.getElementById('c-name').value.trim();
  const phone = document.getElementById('c-phone').value.trim();
  const address = document.getElementById('c-address').value.trim();
  const pin = document.getElementById('c-pin').value.trim();

  if (!name || !phone || !address || !pin) {
    alert("Please fill all required delivery details!");
    return;
  }

  if (phone.length !== 10 || !/^\d+$/.test(phone)) {
    alert("Please enter a valid 10-digit mobile number!");
    return;
  }

  if (pin.length !== 6 || !/^\d+$/.test(pin)) {
    alert("Please enter a valid 6-digit pin code!");
    return;
  }

  // Validate payment inputs
  if (activePaymentMode === 'upi') {
    const upiVal = document.getElementById('upi-id').value.trim();
    if (!upiVal || !upiVal.includes('@')) {
      alert("Please enter a valid UPI ID (e.g., name@okaxis)!");
      return;
    }
  }

  // Trigger payment processing animations
  const overlay = document.getElementById('loading-overlay');
  const title = document.getElementById('loader-title');
  const subtitle = document.getElementById('loader-sub');

  if (overlay) overlay.classList.add('active');

  setTimeout(() => {
    if (title) title.textContent = "Verifying Bank Secure Gateway...";
  }, 1000);

  setTimeout(() => {
    if (title) title.textContent = "Securing inventory at local Cat Depot...";
  }, 2200);

  setTimeout(() => {
    if (title) {
      title.textContent = "Order Placed Successfully! 🐱🎉";
      title.style.color = "#0c831f";
    }
    if (subtitle) subtitle.textContent = "Redirecting you to our live 10-minute tracker...";
  }, 3500);

  setTimeout(() => {
    // Cache last order meta for order tracking
    const orderDetails = {
      orderId: 'CC-' + Math.floor(100000 + Math.random() * 900000),
      items: getCart(),
      address: `${address}, Delhi NCR - ${pin}`,
      total: document.getElementById('checkout-total').textContent,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString()
    };
    
    localStorage.setItem('catcart_last_order', JSON.stringify(orderDetails));
    
    // Wipe cart
    clearCart();
    localStorage.removeItem('catcart_promo_applied');

    // Route to tracking page
    window.location.href = 'order-success.html';
  }, 5000);
}
