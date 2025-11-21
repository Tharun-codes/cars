// app.js

// ---------- GLOBAL STATE ----------
let authToken = null;
let currentUser = null;

const PAGES = {
  login: document.getElementById("login-page"),
  home: document.getElementById("home-page"),
  buy: document.getElementById("buy-page"),
  sell: document.getElementById("sell-page"),
};

// Buy page elements
const carsContainer = document.getElementById("cars-container");
const listMessage = document.getElementById("list-message");
const searchInput = document.getElementById("search-input");
const searchClearBtn = document.getElementById("search-clear");

// Sell page elements
const carForm = document.getElementById("car-form");
const formMessage = document.getElementById("form-message");

// Auth page forms
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const authMessage = document.getElementById("auth-message");

// Topbar username spots
const topbarUsername = document.getElementById("topbar-username");
const homeUsername = document.getElementById("home-username");
const buyUsername = document.getElementById("buy-username");
const sellUsername = document.getElementById("sell-username");

// Navigation buttons
const goBuyBtn = document.getElementById("go-buy");
const goSellBtn = document.getElementById("go-sell");
const backFromBuyBtn = document.getElementById("back-from-buy");
const backFromSellBtn = document.getElementById("back-from-sell");

// Logout buttons
const logoutBtn = document.getElementById("logout-btn");
const logoutBtnBuy = document.getElementById("logout-btn-buy");
const logoutBtnSell = document.getElementById("logout-btn-sell");

let allCars = [];

// ---------- VIEW HELPERS ----------
function showPage(name) {
  Object.values(PAGES).forEach((p) => p.classList.add("hidden"));
  PAGES[name].classList.remove("hidden");
}

function updateUserDisplay() {
  const name = currentUser?.name || currentUser?.email || "";
  if (topbarUsername) topbarUsername.textContent = name;
  if (homeUsername) homeUsername.textContent = name;
  if (buyUsername) buyUsername.textContent = name;
  if (sellUsername) sellUsername.textContent = name;
}

// ---------- AUTH STORAGE ----------
function loadAuthFromStorage() {
  const token = localStorage.getItem("authToken");
  const userJson = localStorage.getItem("currentUser");
  if (token && userJson) {
    try {
      authToken = token;
      currentUser = JSON.parse(userJson);
    } catch {
      authToken = null;
      currentUser = null;
      localStorage.removeItem("authToken");
      localStorage.removeItem("currentUser");
    }
  }

  if (authToken && currentUser) {
    updateUserDisplay();
    showPage("home");
    fetchCars(); // preload for Buy page
  } else {
    showPage("login");
  }
}

function saveAuth(token, user) {
  authToken = token;
  currentUser = user;
  localStorage.setItem("authToken", token);
  localStorage.setItem("currentUser", JSON.stringify(user));
  updateUserDisplay();
}

function clearAuth() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem("authToken");
  localStorage.removeItem("currentUser");
}

// ---------- API: AUTH ----------
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authMessage.textContent = "";
  authMessage.className = "message";

  const body = {
    email: document.getElementById("login-email").value.trim(),
    password: document.getElementById("login-password").value,
  };

  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    if (!res.ok) {
      authMessage.textContent = data.error || "Login failed.";
      authMessage.classList.add("error");
      return;
    }

    saveAuth(data.token, data.user);
    authMessage.textContent = "Logged in successfully.";
    authMessage.classList.add("success");
    loginForm.reset();

    showPage("home");
    fetchCars();
  } catch (err) {
    console.error(err);
    authMessage.textContent = "Error logging in.";
    authMessage.classList.add("error");
  }
});

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authMessage.textContent = "";
  authMessage.className = "message";

  const body = {
    name: document.getElementById("register-name").value.trim(),
    email: document.getElementById("register-email").value.trim(),
    password: document.getElementById("register-password").value,
  };

  try {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    if (!res.ok) {
      authMessage.textContent = data.error || "Registration failed.";
      authMessage.classList.add("error");
      return;
    }

    saveAuth(data.token, data.user);
    authMessage.textContent = "Account created and logged in.";
    authMessage.classList.add("success");
    registerForm.reset();

    showPage("home");
    fetchCars();
  } catch (err) {
    console.error(err);
    authMessage.textContent = "Error registering.";
    authMessage.classList.add("error");
  }
});

function handleLogout() {
  clearAuth();
  showPage("login");
}

// ---------- API: CARS ----------
async function fetchCars() {
  try {
    listMessage.textContent = "Loading cars...";
    const res = await fetch("/api/cars");
    if (!res.ok) throw new Error("Failed to fetch cars");
    const data = await res.json();
    allCars = data;
    renderCars(allCars);
    listMessage.textContent = allCars.length ? "" : "No cars listed yet.";
  } catch (err) {
    console.error(err);
    listMessage.textContent = "Error loading cars.";
  }
}

function renderCars(cars) {
  carsContainer.innerHTML = "";
  if (!cars.length) {
    carsContainer.innerHTML = "<p>No cars match your search.</p>";
    return;
  }

  cars.forEach((car) => {
    const card = document.createElement("div");
    card.className = "card";

    if (car.image_url) {
      const img = document.createElement("img");
      img.src = car.image_url;
      img.alt = `${car.make} ${car.model}`;
      card.appendChild(img);
    }

    const header = document.createElement("div");
    header.className = "card-header";

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = `${car.year} ${car.make} ${car.model}`;

    const price = document.createElement("div");
    price.className = "card-price";
    price.textContent = `₹${Number(car.price).toLocaleString("en-IN")}`;

    header.appendChild(title);
    header.appendChild(price);

    const meta = document.createElement("div");
    meta.className = "card-meta";
    meta.textContent = `Mileage: ${car.mileage.toLocaleString()} km`;

    const desc = document.createElement("div");
    desc.className = "card-description";
    desc.textContent = car.description || "No description provided.";

    const footer = document.createElement("div");
    footer.className = "card-footer";

    const sellerInfo = document.createElement("small");
    sellerInfo.textContent = `Seller: ${car.seller_name} | Contact: ${car.seller_contact}`;

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => handleDelete(car.id));

    footer.appendChild(sellerInfo);
    footer.appendChild(deleteBtn);

    card.appendChild(header);
    card.appendChild(meta);
    card.appendChild(desc);
    card.appendChild(footer);

    carsContainer.appendChild(card);
  });
}

// Create car
carForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  formMessage.textContent = "";
  formMessage.className = "message";

  if (!authToken) {
    formMessage.textContent = "You must be logged in to post a car.";
    formMessage.classList.add("error");
    return;
  }

  const body = {
    make: document.getElementById("make").value.trim(),
    model: document.getElementById("model").value.trim(),
    year: parseInt(document.getElementById("year").value, 10),
    price: parseFloat(document.getElementById("price").value),
    mileage: parseInt(document.getElementById("mileage").value, 10),
    description: document.getElementById("description").value.trim(),
    seller_name: document.getElementById("seller_name").value.trim(),
    seller_contact: document.getElementById("seller_contact").value.trim(),
    image_url: document.getElementById("image_url").value.trim(),
  };

  try {
    const res = await fetch("/api/cars", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      formMessage.textContent = data.error || "Failed to create car.";
      formMessage.classList.add("error");
      return;
    }

    formMessage.textContent = "Car listed successfully!";
    formMessage.classList.add("success");
    carForm.reset();
    fetchCars();
  } catch (err) {
    console.error(err);
    formMessage.textContent = "Error creating car.";
    formMessage.classList.add("error");
  }
});

// Delete car
async function handleDelete(id) {
  if (!authToken) {
    alert("You must be logged in to delete a car.");
    return;
  }
  if (!confirm("Are you sure you want to delete this listing?")) return;

  try {
    const res = await fetch(`/api/cars/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Failed to delete car");
      return;
    }

    allCars = allCars.filter((car) => car.id !== id);
    renderCars(allCars);
  } catch (err) {
    console.error(err);
    alert("Error deleting car");
  }
}

// Search
if (searchInput) {
  searchInput.addEventListener("input", () => {
    const term = searchInput.value.trim().toLowerCase();
    const filtered = allCars.filter((car) => {
      const text = `${car.make} ${car.model} ${car.seller_name} ${car.description}`.toLowerCase();
      return text.includes(term);
    });
    renderCars(filtered);
  });
}

if (searchClearBtn) {
  searchClearBtn.addEventListener("click", () => {
    searchInput.value = "";
    renderCars(allCars);
  });
}

// ---------- NAVIGATION ----------
goBuyBtn.addEventListener("click", () => {
  showPage("buy");
  fetchCars();
});

goSellBtn.addEventListener("click", () => {
  showPage("sell");
});

backFromBuyBtn.addEventListener("click", () => {
  showPage("home");
});

backFromSellBtn.addEventListener("click", () => {
  showPage("home");
});

logoutBtn.addEventListener("click", handleLogout);
logoutBtnBuy.addEventListener("click", handleLogout);
logoutBtnSell.addEventListener("click", handleLogout);

// ---------- INITIALIZE ----------
document.addEventListener("DOMContentLoaded", () => {
  loadAuthFromStorage();
});
