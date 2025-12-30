/*******************************
  Full integrated script.js
  - Works with your backend routes
  - Edit API_BASE if needed
*******************************/

const API_BASE = "http://localhost:5000"; // change if backend runs elsewhere
// If your backend uses /api/users (plural) instead of /api/user (singular), set USER_ROUTE = "/api/users"
const USER_ROUTE = "/api/users"; // <-- change to "/api/users" if your backend uses that

// Global state
let currentUser = null;
let allItems = []; // combined lost+found from backend
let fileInput = null;

// DOM ready
document.addEventListener("DOMContentLoaded", () => {
  // hook upload UI elements after DOM is available
  fileInput = document.getElementById("fileInput");

  // load saved user
  const saved = localStorage.getItem("currentUser");
  if (saved) currentUser = JSON.parse(saved);
  updateAuthNav();

  // attach default form handlers (they are already inline in HTML, but keep safe)
  // load items
  loadItemsFromBackend();
  showPage("home");
});

/* -----------------------------
   Navigation + helpers
------------------------------*/
function showPage(pageId) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const target = document.getElementById(pageId + "-page");
  if (target) target.classList.add("active");
}

function updateAuthNav() {
  const nav = document.getElementById("auth-nav");
  if (!currentUser) {
    nav.innerHTML = `<a href="#" onclick="showPage('login')" class="btn btn-outline">Sign In</a>`;
    return;
  }
  nav.innerHTML = `
    <div style="display:flex;gap:1rem;align-items:center;">
      <a href="#" onclick="showPage('dashboard')" class="nav-link">Dashboard</a>
      <span style="font-size:14px;color:#666">Hi, ${escapeHtml(currentUser.name || currentUser.fullName || currentUser.email || "User")}</span>
      <button class="btn btn-outline" onclick="logout()">Sign Out</button>
    </div>
  `;
}

function escapeHtml(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

/* -----------------------------
   AUTH: Signup + Login
------------------------------*/
async function handleSignup(event) {
  event.preventDefault();
  const name = document.getElementById("signup-name").value.trim();
  const email = document.getElementById("signup-email").value.trim();
  const password = document.getElementById("signup-password").value;

  if (!name || !email || !password) return alert("Please fill all required fields.");

  try {
    const res = await fetch(`${API_BASE}${USER_ROUTE}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: name, email, password })
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) return alert(data?.message || "Signup failed");
    alert("Signup successful. Please sign in.");
    showPage("login");
  } catch (err) {
    alert("Network/server error: " + err.message);
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  if (!email || !password) return alert("Please enter email and password.");

  try {
    const res = await fetch(`${API_BASE}${USER_ROUTE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) return alert(data?.message || "Login failed");

    // persist token and user
    localStorage.setItem("token", data.token);
    localStorage.setItem("currentUser", JSON.stringify(data.user));
    currentUser = data.user;
    updateAuthNav();
    alert("Login successful!");
    showPage("dashboard");

    // refresh items (so dashboard can show user items)
    await loadItemsFromBackend();
  } catch (err) {
    alert("Network/server error: " + err.message);
  }
}

function logout() {
  currentUser = null;
  localStorage.removeItem("token");
  localStorage.removeItem("currentUser");
  updateAuthNav();
  showPage("home");
}

/* -----------------------------
   Utilities
------------------------------*/
async function parseJsonSafe(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (e) {
    // Response wasn't JSON; throw helpful error
    throw new Error("Expected JSON from server but received HTML or text. Server responded with: " + text.slice(0, 400));
  }
}

function getAuthHeaders(isJson = true) {
  const token = localStorage.getItem("token");
  const headers = {};
  if (isJson) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

/* -----------------------------
   Load items from backend
------------------------------*/
async function loadItemsFromBackend() {
  try {
    // GET lost and found
    const [lostRes, foundRes] = await Promise.all([
      fetch(`${API_BASE}/api/lost/`),
      fetch(`${API_BASE}/api/found/`)
    ]);
    const lost = lostRes.ok ? await lostRes.json() : [];
    const found = foundRes.ok ? await foundRes.json() : [];

    // normalize: prefer _id (mongo), owner: try several fields
    allItems = [
      ...lost.map(i => ({ ...i, __type: "lost" })),
      ...found.map(i => ({ ...i, __type: "found" }))
    ];

    renderRecentItems();
    renderBrowseItems();
    renderUserItems();
  } catch (err) {
    console.error("loadItemsFromBackend error:", err);
    // show minimal UI feedback
    // don't block the app
  }
}

/* -----------------------------
   Render helpers
------------------------------*/
function makeImageUrl(filename) {
  if (!filename) return "";
  // some servers return full path, some return filename; handle both
  if (filename.startsWith("http") || filename.startsWith("/")) return filename;
  return `${API_BASE}/uploads/${filename}`;
}

function itemCardHTML(item) {
  const title = escapeHtml(item.title || item.name || "Item");
  const location = escapeHtml(item.location || "");
  const date = escapeHtml(item.dateLost || item.dateFound || item.createdAt || "");
  const badge = item.__type === "lost" ? "Lost" : "Found";
  return `
    <div class="item-card" onclick="openItemDetails('${item._id || item.id}')">
      <div class="item-header">
        <h4 class="item-title">${title}</h4>
        <span class="badge ${item.__type}">${badge}</span>
      </div>
      <div class="item-location">
        <span>📍</span>${location}
      </div>
      <div class="item-footer">
        <span>${escapeHtml(item.category || "")}</span>
        <span>${date}</span>
      </div>
    </div>
  `;
}

function renderRecentItems() {
  const grid = document.getElementById("recent-items-grid");
  if (!grid) return;
  grid.innerHTML = allItems.slice(0, 4).map(itemCardHTML).join("");
}

function renderBrowseItems() {
  const grid = document.getElementById("browse-items-grid");
  if (!grid) return;
  const filtered = getFilteredItems();
  grid.innerHTML = filtered.map(itemCardHTML).join("") || "<p>No items found.</p>";
}

function renderUserItems() {
  const grid = document.getElementById("user-items-grid");
  if (!grid) return;
  if (!currentUser) {
    grid.innerHTML = "<p>Please sign in to see your items.</p>";
    return;
  }

  // owner field might be userId, owner, user, postedBy, createdBy etc. Try common ones.
  const myItems = allItems.filter(item => {
    const ownerCandidates = [item.userId, item.user, item.owner, item.postedBy, item.createdBy, item.contact];
    return ownerCandidates.some(o => {
      if (!o) return false;
      // owner might be id string or nested object
      if (typeof o === "string") return (o === (currentUser._id || currentUser.id || currentUser._id?.toString() || currentUser.id?.toString() || currentUser.email));
      if (typeof o === "object") return (o._id === (currentUser._id || currentUser.id) || o.email === currentUser.email);
      return false;
    });
  });

  grid.innerHTML = myItems.length ? myItems.map(i => `
      <div class="item-card user-item-card">
        <h4>${escapeHtml(i.title)}</h4>
        <p>${escapeHtml(i.location || "")}</p>
        <div style="display:flex;gap:.5rem">
          <button class="btn btn-outline" onclick="viewItemDetailAndEdit('${i._id || i.id}')">View</button>
          <button class="btn btn-danger" onclick="confirmDeleteItem('${i._id || i.id}','${i.__type}')">Delete</button>
        </div>
      </div>
    `).join("") : "<p>You have not reported any items.</p>";
}

/* -----------------------------
   Filtering / Search
------------------------------*/
let currentFilter = "all";
function getFilteredItems() {
  let items = [...allItems];
  // filter by type (if tabs call setFilter)
  if (currentFilter !== "all") items = items.filter(i => i.__type === currentFilter);

  const cat = document.getElementById("category-filter")?.value;
  if (cat) items = items.filter(i => (i.category || "").toLowerCase() === cat.toLowerCase());

  const s = document.getElementById("search-filter")?.value?.toLowerCase();
  if (s) items = items.filter(i => (i.title || "").toLowerCase().includes(s) || (i.description || "").toLowerCase().includes(s) || (i.location || "").toLowerCase().includes(s));
  return items;
}

function filterByType(type, element) {
  currentFilter = type;
  // update active tab UI if desired
  const tabs = document.querySelectorAll(".filter-tab");
  tabs.forEach(t => t.classList.remove("active"));
  if (element) element.classList.add("active");
  renderBrowseItems();
}

function filterByCategory(selectedCategory) {
  if (selectedCategory) {
    document.getElementById("category-filter").value = selectedCategory;
  }
  renderBrowseItems();
}

function filterBySearch() {
  renderBrowseItems();
}

function performSearch() {
  const searchValue = document.getElementById("search-input")?.value;
  if (!searchValue) return;
  document.getElementById("search-filter").value = searchValue;
  showPage("browse");
  setTimeout(() => renderBrowseItems(), 100);
}

/* -----------------------------
   Create Lost / Found (with image)
------------------------------*/
async function submitLostItem(event) {
  event.preventDefault();
  if (!currentUser) { alert("Please sign in to report items."); showPage("login"); return; }

  const formData = new FormData();
  formData.append("title", document.getElementById("lost-title").value);
  formData.append("category", document.getElementById("lost-category").value);
  formData.append("description", document.getElementById("lost-description").value);
  formData.append("location", document.getElementById("lost-location").value);
  formData.append("dateLost", document.getElementById("lost-date").value || new Date().toISOString());
  formData.append("contact", document.getElementById("lost-contact").value);

  // attach fileInput if image selected
  const uploadInput = document.getElementById("fileInput");
  if (uploadInput && uploadInput.files && uploadInput.files[0]) {
    formData.append("image", uploadInput.files[0]);
  }

  try {
    const res = await fetch(`${API_BASE}/api/lost/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: formData
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) return alert(data?.message || "Failed to create lost item");
    alert("Lost item created!");
    document.querySelector(".report-form")?.reset();
    function resetUploadBoxUI() {
  fileInput.value = ""; // clear file safely
  document.getElementById("uploadText").style.display = "block";
}


    await loadItemsFromBackend();
    showPage("dashboard");
  } catch (err) {
    alert("Error: " + err.message);
  }
}

async function submitFoundItem(event) {
  event.preventDefault();
  if (!currentUser) { alert("Please sign in to report items."); showPage("login"); return; }

  const formData = new FormData();
  formData.append("title", document.getElementById("found-title").value);
  formData.append("category", document.getElementById("found-category").value);
  formData.append("description", document.getElementById("found-description").value);
  formData.append("location", document.getElementById("found-location").value);
  formData.append("dateFound", document.getElementById("found-date").value || new Date().toISOString());
  formData.append("contact", document.getElementById("found-contact").value);

  const uploadInput = document.getElementById("fileInput");
  if (uploadInput && uploadInput.files && uploadInput.files[0]) {
    formData.append("image", uploadInput.files[0]);
  }

  try {
    const res = await fetch(`${API_BASE}/api/found/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: formData
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) return alert(data?.message || "Failed to create found item");
    alert("Found item created!");
    document.querySelector(".report-form")?.reset();
    resetUploadBoxUI();
    await loadItemsFromBackend();
    showPage("dashboard");
  } catch (err) {
    alert("Error: " + err.message);
  }
}

/* -----------------------------
   View item details + Delete
------------------------------*/
async function openItemDetails(itemId) {
  // find item in allItems; if not found, try backend GET by id
  let item = allItems.find(i => (i._id === itemId || i.id === itemId));
  if (!item) {
    // try GET lost then found
    try {
      const resLost = await fetch(`${API_BASE}/api/lost/${itemId}`);
      if (resLost.ok) item = await resLost.json();
      else {
        const resFound = await fetch(`${API_BASE}/api/found/${itemId}`);
        if (resFound.ok) item = await resFound.json();
      }
    } catch (err) {
      console.error(err);
    }
  }

  if (!item) return alert("Item not found");

  // show modal with details (re-use claim modal area to show details)
  const modal = document.getElementById("claim-modal");
  const titleEl = document.getElementById("claim-title");
  titleEl.innerText = `${item.__type === "lost" ? "Lost" : "Found"} Item: ${item.title || item.name}`;

  // populate details inside modal-content (create element)
  const content = modal.querySelector(".modal-content");
  // leave heading and close button, append details container if not exists
  let details = content.querySelector(".item-details");
  if (!details) {
    details = document.createElement("div");
    details.className = "item-details";
    details.style.marginTop = "8px";
    content.appendChild(details);
  }
  details.innerHTML = `
    <p><strong>Category:</strong> ${escapeHtml(item.category || "")}</p>
    <p><strong>Location:</strong> ${escapeHtml(item.location || "")}</p>
    <p><strong>Description:</strong> ${escapeHtml(item.description || "")}</p>
    <p><strong>Contact:</strong> ${escapeHtml(item.contact || "")}</p>
  ${item.imageUrl ? `<img src="${escapeHtml(API_BASE + item.imageUrl)}" style="max-width:100%;margin-top:.5rem;border-radius:6px">` : ""}

    <div style="display:flex;gap:.5rem;margin-top:.75rem;">
      <button class="btn btn-primary" onclick="openClaimFormForItem('${item._id || item.id}')">Claim</button>
      ${canDeleteItem(item) ? `<button class="btn btn-danger" onclick="confirmDeleteItem('${item._id || item.id}','${item.__type}')">Delete</button>` : ""}
    </div>
  `;

  modal.style.display = "flex";
}

function openClaimFormForItem(itemId) {
  // set claim modal fields and focus
  document.getElementById("claim-item-id").value = itemId;
  document.getElementById("claim-proof").value = "";
  document.getElementById("claim-description").value = "";
  const modal = document.getElementById("claim-modal");
  // keep title as-is or set new
  modal.style.display = "flex";
}

function canDeleteItem(item) {
  if (!currentUser) return false;
  const ownerCandidates = [item.userId, item.user, item.owner, item.postedBy, item.createdBy, item.contact];
  return ownerCandidates.some(o => {
    if (!o) return false;
    if (typeof o === "string") return (o === (currentUser._id || currentUser.id || currentUser.email));
    if (typeof o === "object") return (o._id === (currentUser._id || currentUser.id) || o.email === currentUser.email);
    return false;
  });
}

function confirmDeleteItem(itemId, type) {
  if (!confirm("Are you sure you want to delete this item?")) return;
  deleteItem(itemId, type);
}

async function deleteItem(itemId, type) {
  try {
    const endpoint = type === "found" ? `${API_BASE}/api/found/${itemId}` : `${API_BASE}/api/lost/${itemId}`;
    const res = await fetch(endpoint, {
      method: "DELETE",
      headers: getAuthHeaders(false)
    });
    const json = res.ok ? await res.json().catch(() => ({})) : await parseJsonSafe(res);
    if (!res.ok) return alert(json?.message || "Delete failed");
    alert("Item deleted");
    await loadItemsFromBackend();
    showPage("dashboard");
    closeClaimForm();
  } catch (err) {
    alert("Delete error: " + err.message);
  }
}

/* -----------------------------
   Claim -> create admin match
   (we call POST /api/admin/matches)
------------------------------*/
async function submitClaim(event) {
  event.preventDefault();
  if (!currentUser) { alert("Please login"); showPage("login"); return; }

  const itemId = document.getElementById("claim-item-id").value;
  const proof = document.getElementById("claim-proof").value;
  const description = document.getElementById("claim-description").value;

  // We will try to create a match. Your backend's match endpoint expects userId1, userId2.
  // Here we send userId1 = currentUser._id and userId2 = item owner's id (best-effort).
  // If your backend uses different fields adapt accordingly.
  const item = allItems.find(i => (i._id === itemId || i.id === itemId)) || {};
  // Try to obtain owner id or email
  const ownerId = item.userId || item.owner || (item.user && item.user._id) || null;
  const ownerEmail = item.contact || (item.user && item.user.email) || null;

  const body = {
    userId1: currentUser._id || currentUser.id, // claimant
    userId2: ownerId || ownerEmail || itemId,   // best-effort: id or email or itemId
    itemId,
    proof_text: proof,
    description
  };

  try {
    const res = await fetch(`${API_BASE}/api/admin/matches`, {
      method: "POST",
      headers: getAuthHeaders(true),
      body: JSON.stringify(body)
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) return alert(data?.message || "Claim creation failed");
    alert("Claim submitted — admin will review it.");
    closeClaimForm();
  } catch (err) {
    alert("Claim error: " + err.message);
  }
}

/* -----------------------------
   Admin helpers (basic UI hooks)
------------------------------*/
async function loadAdminPotentialMatches() {
  // fetch potential matches (admin-only route)
  try {
    const res = await fetch(`${API_BASE}/api/admin/matches/potential`, {
      headers: getAuthHeaders(false)
    });
    if (!res.ok) {
      const d = await parseJsonSafe(res);
      return alert(d?.message || "Failed to fetch matches (admin)");
    }
    const matches = await res.json();
    // render simple list in admin-claims-grid
    const grid = document.getElementById("admin-claims-grid");
    if (!grid) return console.log(matches);
    grid.innerHTML = matches.map(m => `
      <div class="claim-row">
        <p><strong>Match</strong> #${escapeHtml(m._id || m.id)}</p>
        <p>Item: ${escapeHtml(m.itemId || m.item_id || '')}</p>
        <p>Users: ${escapeHtml(m.user1?.email || m.user1?.name || '')} ↔ ${escapeHtml(m.user2?.email || m.user2?.name || '')}</p>
        <button class="btn btn-primary" onclick="adminContactMatch('${m._id || m.id}')">Contact Users</button>
      </div>
    `).join("") || "<p>No matches yet.</p>";
  } catch (err) {
    alert("Admin load error: " + err.message);
  }
}

async function adminContactMatch(matchId) {
  if (!confirm("Contact users for this match?")) return;
  try {
    const res = await fetch(`${API_BASE}/api/admin/matches/${matchId}/contact`, {
      method: "POST",
      headers: getAuthHeaders(true)
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) return alert(data?.message || "Contact failed");
    alert("Users contacted (email sent).");
  } catch (err) {
    alert("Contact error: " + err.message);
  }
}

/* -----------------------------
   Upload UI (existing code improved)
------------------------------*/
const uploadBox = document.getElementById("uploadBox");
(function attachUploadHandlers() {
  // If uploadBox or fileInput missing, skip gracefully
  if (!uploadBox) return;
  fileInput = document.getElementById("fileInput");
  if (!fileInput) {
    uploadBox.innerHTML = `<p>No upload input found.</p>`;
    return;
  }

  uploadBox.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => handleFiles(fileInput.files));

  uploadBox.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadBox.classList.add("dragover");
  });
  uploadBox.addEventListener("dragleave", () => uploadBox.classList.remove("dragover"));
  uploadBox.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadBox.classList.remove("dragover");
    handleFiles(e.dataTransfer.files);
  });
})();

function handleFiles(files) {
  const file = files[0];
  if (!file) return;
  const valid = ["image/png", "image/jpeg", "image/gif"];
  if (!valid.includes(file.type)) return alert("Only PNG/JPG/GIF allowed");
  if (file.size > 10 * 1024 * 1024) return alert("Max 10MB");

  const reader = new FileReader();
  reader.onload = (e) => {
    uploadBox.innerHTML = `
      <span class="cancel-btn" id="cancelBtn">&times;</span>
      <p class="file-name">${escapeHtml(file.name)}</p>
      <img src="${e.target.result}" alt="Preview" style="max-width:100%;border-radius:6px;margin-top:.5rem;">
    `;
    document.getElementById("cancelBtn").onclick = resetUploadBoxUI;
  };
  reader.readAsDataURL(file);
}

function resetUploadBoxUI() {
  if (!uploadBox) return;
  uploadBox.innerHTML = `
    <input type="file" id="fileInput" accept="image/png,image/jpeg,image/gif" hidden>
    <p id="uploadText">Upload a file or drag and drop <br><small>PNG, JPG, GIF up to 10MB</small></p>
  `;
  // reattach fileInput reference and handler
  fileInput = document.getElementById("fileInput");
  if (fileInput) fileInput.addEventListener("change", () => handleFiles(fileInput.files));
}

/* -----------------------------
   Modals: Claim / Details
------------------------------*/
function closeClaimForm() {
  const modal = document.getElementById("claim-modal");
  if (!modal) return;
  modal.style.display = "none";
  // clean appended details if any
  const details = modal.querySelector(".item-details");
  if (details) details.remove();
}

/* -----------------------------
   Small helpers used by HTML (make them global)
------------------------------*/
window.handleSignup = handleSignup;
window.handleLogin = handleLogin;
window.submitLostItem = submitLostItem;
window.submitFoundItem = submitFoundItem;
window.submitClaim = submitClaim;
window.showPage = showPage;
window.filterByCategory = filterByCategory;
window.filterByType = filterByType;
window.performSearch = performSearch;
window.openItemDetails = openItemDetails;
window.closeClaimForm = closeClaimForm;
window.loadAdminPotentialMatches = loadAdminPotentialMatches;
window.adminContactMatch = adminContactMatch;


// Open Admin Login Modal
function openAdminLogin() {
  document.getElementById("admin-login-modal").style.display = "flex";
}

// Close Admin Login Modal
function closeAdminLogin() {
  document.getElementById("admin-login-modal").style.display = "none";
}

// Handle Admin Login (CONNECTED TO BACKEND)
async function handleAdminLogin(event) {
  event.preventDefault();
  console.log("Admin login triggered");

  const email = document.getElementById("admin-email").value;
  const password = document.getElementById("admin-password").value;

  try {
    const response = await fetch("http://localhost:5000/api/admin-auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (data.success) {
      window.open("/frontend/admin-login/admin.html", "_blank");
    } else {
      alert("Invalid admin credentials");
    }

  } catch (error) {
    console.error("FAILED TO FETCH:", error);
    alert("Backend is OFF or not reachable");
  }
}
