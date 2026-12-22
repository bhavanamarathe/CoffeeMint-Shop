// ================================
// ☕ CoffeeMint Frontend Script
// ================================

// --- Navbar Mobile Menu ---
const navLinks = document.querySelectorAll(".nav-menu .nav-link");
const menuOpenButton = document.querySelector("#menu-open-button");
const menuCloseButton = document.querySelector("#menu-close-button");

menuOpenButton.addEventListener("click", () => {
  document.body.classList.toggle("show-mobile-menu");
});
menuCloseButton.addEventListener("click", () => menuOpenButton.click());
navLinks.forEach((link) => link.addEventListener("click", () => menuOpenButton.click()));

// ================================
// 🌟 Swiper (Testimonials with Autoplay)
// ================================
const swiper = new Swiper(".slider-container", {
  loop: true,
  grabCursor: true,
  spaceBetween: 25,
  speed: 800,
  autoplay: {
    delay: 4000,
    disableOnInteraction: false,
    pauseOnMouseEnter: true,
  },
  pagination: { el: ".swiper-pagination", clickable: true, dynamicBullets: true },
  navigation: { nextEl: ".swiper-button-next", prevEl: ".swiper-button-prev" },
  breakpoints: {
    0: { slidesPerView: 1 },
    768: { slidesPerView: 2 },
    1024: { slidesPerView: 3 },
  },
});

// ================================
// 👤 USER PROFILE (Circle + Logout)
// ================================
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const authItem = document.getElementById("auth-item");

  if (token) {
    // Simulate user data from localStorage (replace with decoded token later)
    const user = JSON.parse(localStorage.getItem("user")) || { name: "User" };
    const firstLetter = user.name.charAt(0).toUpperCase();

    // Build the profile icon + dropdown
    authItem.innerHTML = `
      <div class="user-profile">
        <div class="user-circle">${firstLetter}</div>
        <div class="profile-dropdown hidden" id="profileDropdown">
          <button class="dropdown-item logout" id="logoutLink">Logout</button>
        </div>
      </div>
    `;

    const avatar = document.querySelector(".user-circle");
    const dropdown = document.getElementById("profileDropdown");

    // Toggle dropdown visibility
    avatar.addEventListener("click", (e) => {
      e.stopPropagation();
      dropdown.classList.toggle("hidden");
    });

    // Close dropdown when clicking outside
    document.addEventListener("click", (e) => {
      if (!authItem.contains(e.target)) dropdown.classList.add("hidden");
    });

    // Logout functionality
    document.getElementById("logoutLink").addEventListener("click", (e) => {
      e.preventDefault();
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      alert("Logged out successfully!");
      window.location.reload();
    });

  } else {
    authItem.innerHTML = `<a href="login.html" class="nav-link">Login</a>`;
  }
});

// ================================
// 🛒 CART SYSTEM
// ================================
let cart = JSON.parse(localStorage.getItem("cart")) || [];

const cartCount = document.getElementById("cart-count");
const sidebarCart = document.getElementById("sidebar-cart");
const sidebarCartItems = document.getElementById("sidebar-cart-items");
const sidebarCartTotal = document.getElementById("sidebar-cart-total");
const closeSidebarBtn = document.getElementById("close-sidebar-cart");
const cartIcon = document.querySelector(".cart-icon");

function updateCartCount() {
  cartCount.textContent = cart.reduce((acc, item) => acc + item.quantity, 0);
}

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCartCount();
  displaySidebarCart();
}

function addToCart(name, price) {
  const existingItem = cart.find((item) => item.name === name);
  if (existingItem) existingItem.quantity++;
  else cart.push({ name, price, quantity: 1 });
  saveCart();
}

document.querySelectorAll(".add-to-cart-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const name = button.getAttribute("data-name");
    const price = parseFloat(button.getAttribute("data-price"));
    addToCart(name, price);
  });
});

function displaySidebarCart() {
  sidebarCartItems.innerHTML = "";
  let total = 0;
  cart.forEach((item, index) => {
    const li = document.createElement("li");
    li.textContent = `${item.name} - ₹${item.price} × ${item.quantity}`;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "Remove";
    removeBtn.style.marginLeft = "10px";
    removeBtn.style.color = "red";
    removeBtn.style.background = "none";
    removeBtn.style.border = "none";
    removeBtn.style.cursor = "pointer";
    removeBtn.style.fontWeight = "bold";

    removeBtn.addEventListener("click", () => {
      if (cart[index].quantity > 1) cart[index].quantity--;
      else cart.splice(index, 1);
      saveCart();
    });

    li.appendChild(removeBtn);
    sidebarCartItems.appendChild(li);
    total += item.price * item.quantity;
  });
  sidebarCartTotal.textContent = `Total: ₹${total}`;
}

cartIcon.addEventListener("click", () => sidebarCart.classList.add("active"));
closeSidebarBtn.addEventListener("click", () => sidebarCart.classList.remove("active"));

updateCartCount();
displaySidebarCart();

// ================================
// 💳 CHECKOUT MODAL
// ================================
const checkoutModal = document.getElementById("checkout-modal");
const checkoutItemsContainer = document.getElementById("checkout-items");
const checkoutTotal = document.getElementById("checkout-total");
const checkoutForm = document.getElementById("checkout-form");
const cancelCheckoutBtn = document.getElementById("cancel-checkout-btn");
const sidebarCheckoutBtn = document.getElementById("sidebar-checkout-btn");

function openCheckoutModal() {
  checkoutItemsContainer.innerHTML = "";
  let total = 0;

  cart.forEach((item) => {
    const div = document.createElement("div");
    div.textContent = `${item.name} - ₹${item.price} × ${item.quantity}`;
    checkoutItemsContainer.appendChild(div);
    total += item.price * item.quantity;
  });

  checkoutTotal.textContent = `Total: ₹${total}`;
  checkoutModal.classList.remove("hidden");
}

function closeCheckoutModal() {
  checkoutModal.classList.add("hidden");
  checkoutForm.reset();
}

sidebarCheckoutBtn.addEventListener("click", () => {
  if (cart.length === 0) alert("Your cart is empty!");
  else openCheckoutModal();
});

cancelCheckoutBtn.addEventListener("click", closeCheckoutModal);

// ================================
// 🚀 BACKEND ORDER SUBMISSION (Express + MySQL)
// ================================
checkoutForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const fullName = document.getElementById("full-name").value.trim();
  const address = document.getElementById("address").value.trim();
  const phoneNumber = document.getElementById("phone-number").value.trim();

  if (!fullName || !address || !phoneNumber) {
    alert("Please fill in all fields.");
    return;
  }

  const token = localStorage.getItem("token");
  if (!token) {
    alert("Please log in first to place an order.");
    window.location.href = "login.html";
    return;
  }

  const total_amount = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const order_details = cart;

  try {
    const res = await fetch("http://localhost:5000/api/orders/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": token,
      },
      body: JSON.stringify({ order_details, total_amount }),
    });

    const data = await res.json();
    alert(data.msg);

    if (res.ok) {
      cart = [];
      saveCart();
      closeCheckoutModal();
    }
  } catch (error) {
    console.error("Order submission failed:", error);
    alert("Something went wrong while placing your order.");
  }
});
