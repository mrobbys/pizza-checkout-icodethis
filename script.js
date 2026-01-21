// dom elements
const cartElement = document.getElementById("cart");
const subtotalPrice = document.querySelector(".subtotal-price");
const shippingPrice = document.querySelector(".shipping-price");
const totalPrice = document.querySelector(".total-price");
const checkoutButton = document.querySelector(".checkout-btn");
const addAPizzaButton = document.getElementById("add-a-pizza-btn");
const modalWrapper = document.getElementById("modal-wrapper");
const modalElement = document.getElementById("modal");
const newPizza = document.querySelectorAll(".new-pizza");
const addToCartButton = document.querySelector(".add-to-cart-btn");

// constants
const SWIPE_THRESHOLD = 50;
const SWIPE_DISTANCE = 80;
const TOAST_DURATION = 3000;
const MAX_TOASTS = 5;

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

// state
let cart = [];
let selectedPizza = null;
let touchStartX = 0;
let currentOpenItem = null;
let activeToasts = [];

const renderCart = () => {
  cartElement.innerHTML = "";

  cartElement.innerHTML = cart
    .map((item, index) => {
      return `
      <li class="pizza-item" style="position: relative; overflow: hidden; padding: 0; border-radius: 5px;">
        
        <button 
          data-delete-btn 
          data-index="${index}"
          style="position: absolute; right: 0; top: 0; bottom: 0; width: 80px; background-color: #ff4d4d; color: white; border: none; font-weight: bold; cursor: pointer; z-index: 0; display: flex; align-items: center; justify-content: flex-end; padding-right: 20px;">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 7l16 0" /><path d="M10 11l0 6" /><path d="M14 11l0 6" /><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" /><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" /></svg>
        </button>

        <div class="swipe-content" data-index="${index}" style="position: relative; z-index: 10; background-color: white; width: 100%; height: 100%; display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem; transition: transform 0.3s ease-out;">
            
            <p class="item-name" style="margin-right: auto;">${item.name}</p>
            
            <div class="count-container">
              <button data-index="${index}" data-minus-btn class="minus-btn" aria-label="Decrease">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l14 0" /></svg>
              </button>
              
              <input data-item-count class="item-count" type="number" value="${item.quantity}" readonly />
              
              <button data-index="${index}" data-plus-btn class="plus-btn" aria-label="Increase">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M12 5l0 14" /><path d="M5 12l14 0" /></svg>
              </button>
            </div>

            <p class="item-price-wrapper">
              <span data-item-price class="item-price">${currencyFormatter.format(item.price * item.quantity)}</span>
            </p>

        </div>
      </li>
    `;
    })
    .join("");

  updatePrices();
};

const updatePrices = () => {
  let subtotal = cart.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0,
  );
  let shipping = cart.length > 0 ? 2 : 0;
  let total = subtotal + shipping;

  subtotalPrice.textContent = subtotal.toFixed(2);
  shippingPrice.textContent = shipping.toFixed(2);
  totalPrice.textContent = total.toFixed(2);
};

// update toast positions
const updateToastPositions = () => {
  activeToasts.forEach((toast, index) => {
    toast.style.top = `${20 + index * 50}px`;
  });
};

// toast
const showToast = (message) => {
  if (activeToasts.length >= MAX_TOASTS) {
    const oldestToast = activeToasts.shift();
    if (oldestToast && oldestToast.parentElement) {
      oldestToast.remove();
    }
  }

  const toast = document.createElement("div");
  toast.textContent = message;
  Object.assign(toast.style, {
    position: "fixed",
    top: `${20 + activeToasts.length * 50}px`,
    left: "50%",
    transform: "translateX(-50%) translateY(-20px)",
    backgroundColor: "rgba(51, 51, 51, 0.95)",
    color: "#ffffff",
    padding: "12px 24px",
    borderRadius: "30px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
    fontFamily: "'Segoe UI', Roboto, sans-serif",
    fontSize: "14px",
    fontWeight: "500",
    zIndex: "9999",
    opacity: "0",
    transition:
      "transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.4s ease, top 0.3s ease",
    pointerEvents: "none",
  });
  document.body.appendChild(toast);
  activeToasts.push(toast);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translateX(-50%) translateY(0)";
    });
  });

  const timeoutId = setTimeout(() => {
    removeToast(toast);
  }, TOAST_DURATION);

  toast.dataset.timeoutId = timeoutId;
};

// remove toast
const removeToast = (toast) => {
  if (!toast || !toast.parentElement) return;

  if (toast.dataset.timeoutId) {
    clearTimeout(parseInt(toast.dataset.timeoutId));
  }

  toast.style.opacity = "0";
  toast.style.transform = "translateX(-50%) translateY(-20px)";

  toast.addEventListener(
    "transitionend",
    () => {
      if (toast.parentElement) {
        toast.remove();
      }
      // Remove from activeToasts array
      const index = activeToasts.indexOf(toast);
      if (index > -1) {
        activeToasts.splice(index, 1);
        updateToastPositions();
      }
    },
    { once: true },
  );

  setTimeout(() => {
    if (toast.parentElement) {
      toast.remove();
    }
    const index = activeToasts.indexOf(toast);
    if (index > -1) {
      activeToasts.splice(index, 1);
      updateToastPositions();
    }
  }, 500);
};

// handle add to cart
const handleAddToCart = () => {
  if (selectedPizza) {
    const existingIndex = cart.findIndex(
      (item) => item.name === selectedPizza.name,
    );
    if (existingIndex !== -1) {
      cart[existingIndex].quantity += 1;
    } else {
      cart.push({ ...selectedPizza, quantity: 1 });
    }
    renderCart();

    showToast(`${selectedPizza.name} added to cart!`);

    closeModal();
    selectedPizza = null;
    newPizza.forEach((p) => p.classList.remove("active"));
  }
};

// handle pizza selection
const handlePizzaSelection = (e) => {
  const pizza = e.currentTarget;
  newPizza.forEach((p) => p.classList.remove("active"));
  pizza.classList.add("active");
  const nameElement = pizza.querySelector("[data-new-pizza-name]");
  if (!nameElement) return;
  const priceElement = pizza.querySelector("[data-new-pizza-price]");
  if (!priceElement) return;
  const pizzaName = nameElement.textContent;
  const pizzaPrice = priceElement.textContent;
  selectedPizza = {
    name: pizzaName,
    price: parseFloat(pizzaPrice),
  };
};

// handle checkout
const handleCheckout = () => {
  if (cart.length === 0) {
    showToast("Your cart is empty!");
    return;
  }

  const totalAmount = document.querySelector(".total-price").textContent;

  const isConfirmed = confirm(
    `Your total is $${totalAmount}. Do you want to proceed to checkout?`,
  );

  if (!isConfirmed) {
    showToast("Checkout cancelled.");
    return;
  }

  showToast("Checkout successful! Thank you for your order.");
  cart = [];
  renderCart();
};

// handle cart action
const handleCartAction = (e) => {
  const target = e.target;

  if (target.closest("[data-plus-btn]")) {
    const index = target.closest("[data-plus-btn]").dataset.index;
    cart[index].quantity += 1;
    renderCart();
  }

  if (target.closest("[data-minus-btn]")) {
    const index = target.closest("[data-minus-btn]").dataset.index;
    const pizzaName = cart[index].name;
    if (cart[index].quantity > 1) {
      cart[index].quantity -= 1;
    } else {
      cart.splice(index, 1);
      showToast(`${pizzaName} removed from cart`);
    }
    renderCart();
  }

  if (target.closest("[data-delete-btn]")) {
    const index = target.closest("[data-delete-btn]").dataset.index;
    const pizzaName = cart[index].name;
    cart.splice(index, 1);
    renderCart();
    currentOpenItem = null;
    showToast(`${pizzaName} removed from cart`);
  }

  if (!target.closest("[data-delete-btn]") && currentOpenItem) {
    currentOpenItem.style.transform = "translateX(0)";
    currentOpenItem = null;
  }
};

// handle swipe start
const handleSwipeStart = (e) => {
  touchStartX = e.changedTouches[0].screenX;
};

// handle swipe end
const handleSwipeEnd = (e) => {
  const content = e.target.closest(".swipe-content");
  if (!content) return;

  const touchEndX = e.changedTouches[0].screenX;

  if (touchStartX - touchEndX > SWIPE_THRESHOLD) {
    // swiped left
    if (currentOpenItem && currentOpenItem !== content) {
      currentOpenItem.style.transform = "translateX(0)";
    }
    content.style.transform = `translateX(-${SWIPE_DISTANCE}px)`;
    currentOpenItem = content;
  } else if (touchEndX - touchStartX > SWIPE_THRESHOLD) {
    // swiped right
    content.style.transform = "translateX(0)";
    currentOpenItem = null;
  }
};

// open modal
const openModal = () => modalWrapper.classList.remove("hidden");

// close modal
const closeModal = () => modalWrapper.classList.add("hidden");

// close modal when clicking outside modal
const closeModalOnOutsideClick = (e) => {
  if (e.target === modalWrapper) {
    closeModal();
  }
};

// close modal when clicking escape key
const closeModalOnEscapeKey = (e) => {
  if (e.key === "Escape") {
    closeModal();
  }
};

document.addEventListener("DOMContentLoaded", () => {
  // open modal
  addAPizzaButton.addEventListener("click", openModal);

  // close modal when clicking outside modal
  modalWrapper.addEventListener("click", closeModalOnOutsideClick);

  // close modal when clicking escape key
  document.addEventListener("keydown", closeModalOnEscapeKey);

  // handle selecting new pizza
  newPizza.forEach((pizza) => {
    pizza.addEventListener("click", handlePizzaSelection);
  });

  // handle adding new pizza to cart
  addToCartButton.addEventListener("click", handleAddToCart);

  // checkout
  checkoutButton.addEventListener("click", handleCheckout);

  // handle swipe to delete
  cartElement.addEventListener("touchstart", handleSwipeStart, {
    passive: true,
  });

  // swipe logic
  cartElement.addEventListener("touchend", handleSwipeEnd);

  // handle cart item quantity changes
  cartElement.addEventListener("click", handleCartAction);

  // initial render
  renderCart();
});
