(() => {
  "use strict";
  const USERS_KEY = "isfahan_demo_users_v1";
  const SESSION_KEY = "isfahan_demo_session_v1";
  const $ = (id) => document.getElementById(id);
  const tabs = [...document.querySelectorAll(".account-tab")];
  const panels = ["loginPanel", "registerPanel", "profilePanel"];
  const notice = $("notice");

  function readUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }
    catch { return []; }
  }
  function showNotice(message, type = "success") {
    notice.textContent = message;
    notice.className = "account-notice show " + type;
  }
  function clearNotice() { notice.textContent = ""; notice.className = "account-notice"; }
  function showPanel(id) {
    clearNotice();
    panels.forEach(panel => $(panel).hidden = panel !== id);
    tabs.forEach(tab => tab.classList.toggle("active", tab.dataset.panel === id));
    $("accountTabs").hidden = id === "profilePanel";
  }
  function normalizeEmail(email) { return email.trim().toLowerCase(); }
  function bytesToHex(bytes) { return [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join(""); }
  async function hashPassword(password, salt) {
    if (!window.crypto?.subtle) throw new Error("برای اجرای این بخش باید سایت را با HTTPS باز کنی.");
    const data = new TextEncoder().encode(salt + ":" + password);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return bytesToHex(new Uint8Array(digest));
  }
  function randomSalt() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return bytesToHex(bytes);
  }
  function saveUsers(users) { localStorage.setItem(USERS_KEY, JSON.stringify(users)); }
  function getCurrentUser() {
    const email = localStorage.getItem(SESSION_KEY);
    return readUsers().find(user => user.email === email) || null;
  }
  function renderProfile(user) {
    showPanel("profilePanel");
    $("profileTitle").textContent = user.name || "پروفایل من";
    $("profileEmail").textContent = user.email;
    $("avatarLetter").textContent = (user.name || "?").trim().charAt(0) || "?";
    const form = $("profileForm");
    form.elements.name.value = user.name || "";
    form.elements.age.value = user.age || "";
    form.elements.phone.value = user.phone || "";
    form.elements.address.value = user.address || "";
  }

  tabs.forEach(tab => tab.addEventListener("click", () => showPanel(tab.dataset.panel)));
  document.querySelectorAll("[data-switch]").forEach(button => button.addEventListener("click", () => showPanel(button.dataset.switch)));

  $("registerPanel").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = form.elements.name.value.trim();
    const email = normalizeEmail(form.elements.email.value);
    const password = form.elements.password.value;
    if (password.length < 6) return showNotice("رمز عبور باید حداقل ۶ کاراکتر باشد.", "error");
    const users = readUsers();
    if (users.some(user => user.email === email)) return showNotice("با این ایمیل قبلاً حساب ساخته شده است.", "error");
    try {
      const salt = randomSalt();
      const passwordHash = await hashPassword(password, salt);
      const user = { name, email, salt, passwordHash, age: "", phone: "", address: "" };
      users.push(user);
      saveUsers(users);
      localStorage.setItem(SESSION_KEY, email);
      form.reset();
      renderProfile(user);
      showNotice("حساب نمایشی ساخته شد. خوش آمدی!");
    } catch (error) { showNotice(error.message || "ذخیره حساب انجام نشد.", "error"); }
  });

  $("loginPanel").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = normalizeEmail(form.elements.email.value);
    const password = form.elements.password.value;
    const user = readUsers().find(item => item.email === email);
    if (!user) return showNotice("حسابی با این ایمیل پیدا نشد.", "error");
    try {
      const enteredHash = await hashPassword(password, user.salt);
      if (enteredHash !== user.passwordHash) return showNotice("ایمیل یا رمز عبور اشتباه است.", "error");
      localStorage.setItem(SESSION_KEY, email);
      form.reset();
      renderProfile(user);
      showNotice("با موفقیت وارد شدی.");
    } catch (error) { showNotice(error.message || "ورود انجام نشد.", "error"); }
  });

  $("profileForm").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const users = readUsers();
    const email = localStorage.getItem(SESSION_KEY);
    const index = users.findIndex(user => user.email === email);
    if (index < 0) return showPanel("loginPanel");
    users[index] = {
      ...users[index],
      name: form.elements.name.value.trim(),
      age: form.elements.age.value,
      phone: form.elements.phone.value.trim(),
      address: form.elements.address.value.trim()
    };
    saveUsers(users);
    renderProfile(users[index]);
    showNotice("اطلاعات پروفایل ذخیره شد.");
  });

  $("logoutButton").addEventListener("click", () => {
    localStorage.removeItem(SESSION_KEY);
    showPanel("loginPanel");
    showNotice("از حساب خارج شدی.");
  });

  const currentUser = getCurrentUser();
  if (currentUser) renderProfile(currentUser);
  else showPanel("loginPanel");
})();