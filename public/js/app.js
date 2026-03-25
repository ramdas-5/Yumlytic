// app.js - App Dashboard Logic

document.addEventListener("DOMContentLoaded", () => {
  // State
  let currentUser = null;
  let savedRecipeIds = new Set();
  let currentView = "search"; // 'search' or 'saved'

  // Elements
  const userGreeting = document.getElementById("user-greeting");
  const logoutBtn = document.getElementById("logout-btn");
  const navItems = document.querySelectorAll(".nav-item");
  const views = document.querySelectorAll(".view");

  // Search View Elements
  const searchInput = document.getElementById("search-input");
  const searchType = document.getElementById("search-type");
  const searchBtn = document.getElementById("search-btn");
  const searchResults = document.getElementById("search-results");
  const searchLoading = document.getElementById("search-loading");

  // Saved View Elements
  const savedResults = document.getElementById("saved-results");
  const savedLoading = document.getElementById("saved-loading");

  // Recipe Modal Elements
  const recipeModal = document.getElementById("recipe-modal");
  const closeRecipeBtn = document.getElementById("close-recipe-btn");
  const recipeDetailsBody = document.getElementById("recipe-details-body");

  // Toast
  const showToast = (message, isError = false) => {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.style.background = isError ? "rgba(244, 63, 94, 0.8)" : "rgba(10, 15, 31, 0.8)";
    toast.style.backdropFilter = "blur(10px)";
    toast.style.border = "1px solid var(--glass-border)";
    toast.classList.remove("hidden");
    toast.style.animation = "none";
    toast.offsetHeight;
    toast.style.animation = null;
    setTimeout(() => toast.classList.add("hidden"), 3000);
  };

  // --- Authentication --- //
  const checkAuth = async () => {
    try {
      const res = await fetch("/auth/status");
      const data = await res.json();
      if (!data.authenticated) {
        window.location.href = "/index.html";
        return;
      }
      currentUser = data.username;
      userGreeting.textContent = `Hello, ${currentUser} 👋`;
      fetchSavedRecipes(); // Initial fetch
    } catch (err) {
      window.location.href = "/index.html";
    }
  };

  logoutBtn.addEventListener("click", async () => {
    try {
      await fetch("/auth/logout", { method: "POST" });
      window.location.href = "/index.html";
    } catch (err) {
      showToast("Failed to log out", true);
    }
  });

  // --- Navigation --- //
  navItems.forEach((item) => {
    item.addEventListener("click", () => {
      const viewName = item.dataset.view;
      if (viewName === currentView) return;

      // Update Active Nav
      navItems.forEach((n) => n.classList.remove("active"));
      item.classList.add("active");

      // Switch View
      views.forEach((v) => {
        const isTarget = v.id === `view-${viewName}`;
        v.classList.toggle("active", isTarget);
        v.classList.toggle("hidden", !isTarget);
      });

      currentView = viewName;

      if (currentView === "saved") {
        fetchSavedRecipes();
      }
    });
  });

  // --- Recipe API interactions --- //

  const fetchSavedRecipes = async () => {
    savedLoading.classList.remove("hidden");
    savedResults.innerHTML = "";
    try {
      const res = await fetch("/api/saved");
      const data = await res.json();
      savedRecipeIds.clear();
      data.forEach((r) => savedRecipeIds.add(r.recipeId));

      if (currentView === "saved") {
        renderSavedRecipes(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      savedLoading.classList.add("hidden");
    }
  };

  const searchRecipes = async () => {
    const query = searchInput.value.trim();
    if (!query) return;

    const type = searchType.value;

    searchResults.innerHTML = "";
    searchLoading.classList.remove("hidden");

    try {
      const res = await fetch(
        `/api/recipes/search?q=${encodeURIComponent(query)}&type=${type}`,
      );
      const data = await res.json();
      searchLoading.classList.add("hidden");

      if (!data.meals || data.meals.length === 0) {
        searchResults.innerHTML = `<div class="empty-state"><ion-icon name="sad-outline"></ion-icon><p>No recipes found matching "${query}". Try another search.</p></div>`;
      } else {
        renderRecipeCards(data.meals, searchResults);
      }
    } catch (err) {
      searchLoading.classList.add("hidden");
      showToast("Error fetching recipes", true);
    }
  };

  searchBtn.addEventListener("click", searchRecipes);
  searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") searchRecipes();
  });

  const loadRecipeDetails = async (id) => {
    try {
      recipeModal.classList.remove("hidden");
      recipeDetailsBody.innerHTML =
        '<div class="spinner-container"><div class="spinner"></div></div>';

      const res = await fetch(`/api/recipes/lookup/${id}`);
      const data = await res.json();
      if (data.meals && data.meals.length > 0) {
        renderRecipeModal(data.meals[0]);
      }
    } catch (err) {
      showToast("Failed to load details", true);
      closeRecipeModal();
    }
  };

  const toggleSaveRecipe = async (recipeBtn, recipeData) => {
    const isSaved = recipeBtn.classList.contains("saved");
    const recipeId = recipeData.idMeal || recipeData.recipeId;

    try {
      if (isSaved) {
        await fetch(`/api/saved/${recipeId}`, { method: "DELETE" });
        recipeBtn.classList.remove("saved");
        recipeBtn.innerHTML = '<ion-icon name="heart-outline"></ion-icon>';
        savedRecipeIds.delete(recipeId);
        showToast("Recipe removed");

        if (currentView === "saved") {
          fetchSavedRecipes();
        }
      } else {
        await fetch("/api/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipeId: recipeData.idMeal,
            name: recipeData.strMeal,
            image: recipeData.strMealThumb,
            category: recipeData.strCategory,
            instructions: recipeData.strInstructions,
            ingredients: extractIngredients(recipeData),
          }),
        });
        recipeBtn.classList.add("saved");
        recipeBtn.innerHTML = '<ion-icon name="heart"></ion-icon>';
        savedRecipeIds.add(recipeId);
        showToast("Recipe saved!");
      }
    } catch (err) {
      showToast("Action failed. Try again.", true);
    }
  };

  const removeSavedRecipe = async (id) => {
    try {
      await fetch(`/api/saved/${id}`, { method: "DELETE" });
      savedRecipeIds.delete(id);
      showToast("Recipe removed");
      fetchSavedRecipes();
    } catch (err) {
      showToast("Action failed", true);
    }
  };

  // --- Rendering Functions --- //

  const renderRecipeCards = (meals, container) => {
    meals.forEach((meal) => {
      const card = document.createElement("div");
      card.className = "recipe-card";

      const isSaved = savedRecipeIds.has(meal.idMeal);
      const iconName = isSaved ? "heart" : "heart-outline";
      const savedClass = isSaved ? "saved" : "";

      card.innerHTML = `
                <img src="${meal.strMealThumb}/preview" alt="${meal.strMeal}" class="recipe-img" loading="lazy">
                <button class="save-btn ${savedClass}" title="Save recipe" data-id="${meal.idMeal}">
                    <ion-icon name="${iconName}"></ion-icon>
                </button>
                <div class="recipe-info">
                    <h3 class="recipe-title">${meal.strMeal}</h3>
                    <span class="recipe-category">${meal.strCategory || "Various"}</span>
                </div>
            `;

      // Setup Details Click Event
      card.addEventListener("click", (e) => {
        if (e.target.closest(".save-btn")) return; // Ignore if clicking save
        loadRecipeDetails(meal.idMeal);
      });

      // Setup Save action inside search view
      const saveBtn = card.querySelector(".save-btn");
      saveBtn.addEventListener("click", (e) => {
        e.stopPropagation();

        // Fetch full details before saving to get instructions and ingredients properly
        // Since MealDB filter by ingredient doesn't return full details
        const fetchFullDetailsAndSave = async () => {
          const originalIcon = saveBtn.innerHTML;
          saveBtn.innerHTML =
            '<div class="btn-spinner" style="width:14px;height:14px;border-width:2px;"></div>';

          try {
            const res = await fetch(`/api/recipes/lookup/${meal.idMeal}`);
            const fullData = await res.json();
            if (fullData.meals) {
              toggleSaveRecipe(saveBtn, fullData.meals[0]);
            } else {
              toggleSaveRecipe(saveBtn, meal); // fallback
            }
          } catch (e) {
            toggleSaveRecipe(saveBtn, meal); // fallback
          }
        };

        fetchFullDetailsAndSave();
      });

      container.appendChild(card);
    });
  };

  const renderSavedRecipes = (savedItems) => {
    if (savedItems.length === 0) {
      savedResults.innerHTML = `<div class="empty-state">
                <ion-icon name="receipt-outline"></ion-icon>
                <p>You haven't saved any recipes yet!</p>
            </div>`;
      return;
    }

    savedItems.forEach((item) => {
      const card = document.createElement("div");
      card.className = "recipe-card";

      card.innerHTML = `
                <img src="${item.image}/preview" alt="${item.name}" class="recipe-img" loading="lazy">
                <button class="save-btn saved" title="Remove recipe" data-id="${item.recipeId}">
                    <ion-icon name="heart"></ion-icon>
                </button>
                <div class="recipe-info">
                    <h3 class="recipe-title">${item.name}</h3>
                    <span class="recipe-category">${item.category || "Various"}</span>
                </div>
            `;

      card.addEventListener("click", (e) => {
        if (e.target.closest(".save-btn")) return;
        loadRecipeDetails(item.recipeId);
      });

      const saveBtn = card.querySelector(".save-btn");
      saveBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        removeSavedRecipe(item.recipeId);
      });

      savedResults.appendChild(card);
    });
  };

  const extractIngredients = (meal) => {
    let ingredients = [];
    for (let i = 1; i <= 20; i++) {
      const name = meal[`strIngredient${i}`];
      const measure = meal[`strMeasure${i}`];
      if (name && name.trim()) {
        ingredients.push({
          name: name.trim(),
          measure: measure ? measure.trim() : "",
        });
      }
    }
    return ingredients;
  };

  const renderRecipeModal = (meal) => {
    const ingredients = extractIngredients(meal);
    const tags = (meal.strTags || "").split(",").filter((t) => t);

    const tagsHTML = tags.map((t) => `<span class="tag">${t}</span>`).join("");
    const ingredientsHTML = ingredients
      .map(
        (i) => `<li><span>${i.name}</span><strong>${i.measure}</strong></li>`,
      )
      .join("");

    const ytLink = meal.strYoutube
      ? `<a href="${meal.strYoutube}" target="_blank" class="btn btn-outline btn-sm" style="margin-top: 1rem;"><ion-icon name="logo-youtube"></ion-icon> Watch Video</a>`
      : "";

    recipeDetailsBody.innerHTML = `
            <div class="recipe-modal-header">
                <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
                <div class="overlay">
                    <h1>${meal.strMeal}</h1>
                    <p>${meal.strArea || "Misc"} • ${meal.strCategory || "Misc"}</p>
                </div>
            </div>
            <div class="recipe-modal-body">
                ${tagsHTML ? `<div class="recipe-tags">${tagsHTML}</div>` : ""}
                
                <h2>Ingredients</h2>
                <ul class="ingredients-list">
                    ${ingredientsHTML}
                </ul>

                <h2>Instructions</h2>
                <div class="instructions-text">${meal.strInstructions || "No instructions provided."}</div>
                ${ytLink}
            </div>
        `;
  };

  const closeRecipeModal = () => {
    recipeModal.classList.add("hidden");
    recipeDetailsBody.innerHTML = "";
  };

  closeRecipeBtn.addEventListener("click", closeRecipeModal);
  recipeModal.addEventListener("click", (e) => {
    if (e.target === recipeModal) closeRecipeModal();
  });

  // Run Auth init
  checkAuth();
});