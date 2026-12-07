import {api} from "./config.js";
const form = document.querySelector("[data-auth]");
if (form) form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = form.querySelector(".form-message");
  const button = form.querySelector("button[type=submit]");
  const original = button.innerHTML;
  const data = Object.fromEntries(new FormData(form).entries());
  message.textContent = ""; message.classList.remove("success-message");
  button.disabled = true; button.textContent = "Gözləyin…";
  try {
    const endpoint = form.dataset.auth === "register" ? "/auth/register" : "/auth/login";
    const result = await api(endpoint, {method:"POST", body:JSON.stringify(data)});
    if (!result.token) throw new Error("Server giriş tokeni qaytarmadı.");
    sessionStorage.setItem("t7_token", result.token);
    sessionStorage.setItem("t7_user", JSON.stringify(result.user || {}));
    location.href = "app.html";
  } catch (error) {
    message.textContent = error.message || "Serverə qoşulmaq mümkün olmadı.";
  } finally {
    button.disabled = false; button.innerHTML = original;
  }
});
