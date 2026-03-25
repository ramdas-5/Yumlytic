// main.js - Landing page and Authentication Logic

document.addEventListener("DOMContentLoaded", () => {
  // Check if already logged in
  fetch("/auth/status")
    .then((res) => res.json())
    .then((data) => {
      if (data.authenticated) {
        window.location.href = "/app.html";
      }
    })
    .catch((err) => console.error("Error checking auth status:", err));

  // Elements
  const authModal = document.getElementById("auth-modal");
  const closeBtn = document.querySelector(".close-btn");
  const loginBtn = document.getElementById("nav-login-btn");
  const signupBtn = document.getElementById("nav-signup-btn");
  const ctaBtn = document.getElementById("hero-cta-btn");

  // Tab switching
  const tabBtns = document.querySelectorAll(".tab-btn");
  const authForms = document.querySelectorAll(".auth-form");

  // Forms
  const loginForm = document.getElementById("loginMenu");
  const signupForm = document.getElementById("signupMenu");

  const loginError = document.getElementById("login-error");
  const signupError = document.getElementById("signup-error");

  // Password Toggle Logic
  const toggleBtns = document.querySelectorAll(".toggle-password");
  toggleBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const input = e.target.previousElementSibling;
      if (input.type === "password") {
        input.type = "text";
        e.target.textContent = "🙈";
      } else {
        input.type = "password";
        e.target.textContent = "👁️";
      }
    });
  });

  // Modal Operations
  const openModal = (targetTab = "loginMenu") => {
    authModal.classList.remove("hidden");
    switchTab(targetTab);
  };

  const closeModal = () => {
    authModal.classList.add("hidden");
    loginForm.reset();
    signupForm.reset();
    loginError.textContent = "";
    signupError.textContent = "";
  };

  const switchTab = (targetId) => {
    tabBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.target === targetId);
    });
    authForms.forEach((form) => {
      if (form.id === targetId) {
        form.classList.add("active");
        form.classList.remove("hidden");
      } else {
        form.classList.remove("active");
        form.classList.add("hidden");
      }
    });
    loginError.textContent = "";
    signupError.textContent = "";
  };

  // Event Listeners
  loginBtn.addEventListener("click", () => openModal("loginMenu"));
  signupBtn.addEventListener("click", () => openModal("signupMenu"));
  if (ctaBtn) ctaBtn.addEventListener("click", () => openModal("signupMenu"));

  closeBtn.addEventListener("click", closeModal);
  authModal.addEventListener("click", (e) => {
    if (e.target === authModal) closeModal();
  });

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.target));
  });

  // Toast Function
  const showToast = (message, isError = false) => {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.style.background = isError ? "#e63946" : "#2b2d42";
    toast.classList.remove("hidden");

    // Retrigger animation
    toast.style.animation = "none";
    toast.offsetHeight;
    toast.style.animation = null;

    setTimeout(() => {
      toast.classList.add("hidden");
    }, 3000);
  };

  // Form Submissions
  const setBtnLoading = (btn, isLoading) => {
    const text = btn.querySelector(".btn-text");
    const spinner = btn.querySelector(".btn-spinner");
    if (isLoading) {
      text.classList.add("hidden");
      spinner.classList.remove("hidden");
      btn.disabled = true;
    } else {
      text.classList.remove("hidden");
      spinner.classList.add("hidden");
      btn.disabled = false;
    }
  };

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = loginForm.querySelector('button[type="submit"]');
    setBtnLoading(btn, true);
    loginError.textContent = "";

    const username = document.getElementById("login-username").value;
    const password = document.getElementById("login-password").value;

    try {
      const res = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        loginError.textContent = data.error || "Login failed";
      } else {
        showToast("Login successful!");
        window.location.href = "/app.html";
      }
    } catch (err) {
      loginError.textContent = "Network error. Please try again.";
    } finally {
      setBtnLoading(btn, false);
    }
  });

  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = signupForm.querySelector('button[type="submit"]');
    setBtnLoading(btn, true);
    signupError.textContent = "";

    const username = document.getElementById("signup-username").value;
    const email = document.getElementById("signup-email").value;
    const password = document.getElementById("signup-password").value;

    try {
      const res = await fetch("/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        signupError.textContent = data.error || "Signup failed";
      } else {
        showToast("Account created successfully!");
        setTimeout(() => {
          window.location.href = "/app.html";
        }, 1000);
      }
    } catch (err) {
      signupError.textContent = "Network error. Please try again.";
    } finally {
      setBtnLoading(btn, false);
    }
  });
});
