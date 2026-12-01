
(() => {
  const root = document.getElementById("app");
  const cfg = window.UNIVERSAL_HUB_CONFIG || {};

  const ready =
    cfg.supabaseUrl &&
    cfg.supabaseAnonKey &&
    cfg.supabaseAnonKey !== "sb_publishable_WOLrioKUnwrq57LpN4HjaQ_SrXpov8C" &&
    window.supabase &&
    window.supabase.createClient;

  if (!ready) {
    root.innerHTML = `
      <section class="loading-panel">
        <div class="brand-mark">U</div>
        <h2>Supabase bağlantısı eksik</h2>
        <p>config.js dosyasına Project URL ve Publishable Key ekle.</p>
      </section>`;
    return;
  }

  const db = window.supabase.createClient(
    cfg.supabaseUrl,
    cfg.supabaseAnonKey
  );

  let currentUser = null;
  let hubs = [];
  let activeHub = null;
  let authMode = "signup";

  const esc = s =>
    String(s ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));

  const typeLabel = t => ({
    school: "School Hub",
    business: "Business Hub",
    personal: "Personal Hub",
    custom: "Custom Hub"
  }[t] || t);

  const typeIcon = t => ({
    school: "▦",
    business: "◈",
    personal: "✦",
    custom: "◇"
  }[t] || "◇");

  function flash(el, text, kind = "ok") {
    if (!el) return;
    el.textContent = text;
    el.className = `message show ${kind}`;
  }

  async function init() {
    try {
      const { data, error } = await db.auth.getSession();
      if (error) throw error;

      currentUser = data.session?.user || null;

      if (currentUser) {
        await renderDashboard();
      } else {
        renderAuth();
      }

      db.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user || null;

        if (currentUser) {
          renderDashboard();
        } else {
          renderAuth();
        }
      });
    } catch (error) {
      root.innerHTML = `
        <section class="loading-panel">
          <h2>Bağlantı hatası</h2>
          <p>${esc(error.message)}</p>
          <button onclick="location.reload()">Yenile</button>
        </section>`;
    }
  }

  function renderAuth() {
    authMode = "signup";

    root.innerHTML = `
      <section class="auth-wrap">
        <div class="hero">
          <div class="brand">
            <div class="brand-mark">U</div>
            <span>universal<span class="gradient">hub</span></span>
          </div>

          <div class="eyebrow" style="margin-top:55px">
            ONE ACCOUNT. YOUR WORKSPACE.
          </div>

          <h1>
            Everything you need.<br>
            <span class="gradient">One connected hub.</span>
          </h1>

          <p>
            Okul, işletme, kişisel alan veya kendi kurallarınla
            özel bir Hub oluştur. Ekiplerini, içeriklerini ve
            topluluklarını tek bir yerde yönet.
          </p>

          <div class="feature-list">
            <span class="pill">✦ Custom workspaces</span>
            <span class="pill">◈ Roles & permissions</span>
            <span class="pill">◎ Community forum</span>
          </div>
        </div>

        <div class="auth-card">
          <h2 id="auth-title">Hesabını oluştur</h2>
          <p class="muted tiny" id="auth-sub">
            Universal Hub'a katıl. Başlamak için okul gerekmez.
          </p>

          <div class="tabs">
            <button id="tab-signup" class="active">Sign Up</button>
            <button id="tab-signin">Sign In</button>
          </div>

          <form id="auth-form">
            <div class="field" id="name-field">
              <label>Adın</label>
              <input id="full-name" autocomplete="name"
                placeholder="Ad Soyad" required>
            </div>

            <div class="field">
              <label>E-posta</label>
              <input id="email" type="email"
                autocomplete="email"
                placeholder="name@example.com" required>
            </div>

            <div class="field">
              <label>Şifre</label>
              <input id="password" type="password"
                autocomplete="new-password"
                minlength="8" placeholder="En az 8 karakter" required>
            </div>

            <button class="primary full" id="auth-submit">
              Hesap oluştur
            </button>
          </form>

          <div id="auth-message" class="message"></div>

          <p class="notice">
            Hesabın Supabase Auth üzerinden oluşturulur.
          </p>
        </div>
      </section>`;

    const setMode = mode => {
      authMode = mode;

      document.getElementById("tab-signup")
        .classList.toggle("active", mode === "signup");

      document.getElementById("tab-signin")
        .classList.toggle("active", mode === "signin");

      document.getElementById("auth-title").textContent =
        mode === "signup" ? "Hesabını oluştur" : "Tekrar hoş geldin";

      document.getElementById("auth-sub").textContent =
        mode === "signup"
          ? "Universal Hub'a katıl. Başlamak için okul gerekmez."
          : "Hesabına giriş yap ve Hub'larına devam et.";

      document.getElementById("name-field")
        .classList.toggle("hidden", mode === "signin");

      document.getElementById("full-name").required =
        mode === "signup";

      document.getElementById("password").autocomplete =
        mode === "signup" ? "new-password" : "current-password";

      document.getElementById("auth-submit").textContent =
        mode === "signup" ? "Hesap oluştur" : "Sign In";

      document.getElementById("auth-message").className = "message";
    };

    document.getElementById("tab-signup").onclick =
      () => setMode("signup");

    document.getElementById("tab-signin").onclick =
      () => setMode("signin");

    document.getElementById("auth-form").onsubmit = async e => {
      e.preventDefault();

      const btn = document.getElementById("auth-submit");
      const msg = document.getElementById("auth-message");

      btn.disabled = true;
      btn.textContent = "Lütfen bekle…";

      try {
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        let result;

        if (authMode === "signup") {
          result = await db.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name:
                  document.getElementById("full-name").value.trim()
              }
            }
          });
        } else {
          result = await db.auth.signInWithPassword({
            email,
            password
          });
        }

        if (result.error) throw result.error;

        if (authMode === "signup" && !result.data.session) {
          flash(
            msg,
            "Kayıt oluşturuldu. E-postana gelen doğrulama bağlantısını aç, sonra giriş yap.",
            "ok"
          );
        } else if (result.data.session) {
          currentUser = result.data.user;
          await renderDashboard();
        }
      } catch (error) {
        flash(msg, error.message, "error");
      } finally {
        btn.disabled = false;
        btn.textContent =
          authMode === "signup" ? "Hesap oluştur" : "Sign In";
      }
    };
  }

  async function loadHubs() {
    const { data, error } = await db
      .from("hubs")
      .select("id,name,slug,hub_type,description,created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;
    hubs = data || [];
  }

  async function renderDashboard() {
    try {
      await loadHubs();
    } catch (e) {
      root.innerHTML = `
        <section class="loading-panel">
          <h2>Veriler yüklenemedi</h2>
          <p>${esc(e.message)}</p>
          <button class="secondary" onclick="location.reload()">Yenile</button>
        </section>`;
      return;
    }

    root.innerHTML = `
      <div class="app-shell">
        <aside class="sidebar">
          <div class="brand">
            <div class="brand-mark">U</div>
            <span>universal<span class="gradient">hub</span></span>
          </div>

          <div>
            <div class="nav-label">WORKSPACE</div>
            <nav class="nav">
              <button class="active" data-page="home">
                <span class="nav-icon">⌂</span>Overview
              </button>
              <button data-page="forum">
                <span class="nav-icon">◎</span>Forum
              </button>
            </nav>
          </div>

          <div class="side-bottom">
            <div class="nav-label">ACCOUNT</div>
            <nav class="nav">
              <button id="signout">
                <span class="nav-icon">↗</span>Sign Out
              </button>
            </nav>
          </div>
        </aside>

        <main class="main">
          <header class="topbar">
            <div>
              <div class="eyebrow">YOUR UNIVERSAL SPACE</div>
              <h1 id="page-title">Universal Dashboard</h1>
            </div>
            <div class="user-chip">${esc(currentUser?.email || "Account")}</div>
          </header>

          <section id="page-content"></section>
        </main>
      </div>`;

    document.getElementById("signout").onclick =
      () => db.auth.signOut();

    document.querySelectorAll("[data-page]").forEach(b => {
      b.onclick = () => {
        document.querySelectorAll("[data-page]")
          .forEach(x => x.classList.remove("active"));

        b.classList.add("active");

        if (b.dataset.page === "forum") {
          renderForumHome();
        } else {
          renderHome();
        }
      };
    });

    renderHome();
  }

  function renderHome() {
    document.getElementById("page-title").textContent =
      "Universal Dashboard";

    const content = document.getElementById("page-content");

    content.innerHTML = `
      <section class="welcome">
        <div class="eyebrow">WELCOME TO YOUR SPACE</div>
        <h2>
          Merhaba${currentUser?.user_metadata?.full_name
            ? ", " + esc(currentUser.user_metadata.full_name.split(" ")[0])
            : ""}.
        </h2>
        <p>
          İhtiyacına göre bir Hub oluştur. Okul sahibi olman
          veya önceden bir kurumun olması gerekmez.
        </p>
      </section>

      <div class="section-head">
        <h2>My Hubs <span class="muted">(${hubs.length})</span></h2>
        <button class="primary" id="create-hub">＋ Create Hub</button>
      </div>

      <div class="grid" id="hub-grid">
        ${hubs.length
          ? hubs.map(h => `
            <article class="hub-card">
              <div class="hub-top">
                <div class="hub-symbol">${typeIcon(h.hub_type)}</div>
                <span class="pill">${esc(typeLabel(h.hub_type))}</span>
              </div>
              <h3>${esc(h.name)}</h3>
              <p>${esc(h.description || h.slug)}</p>
              <button class="secondary" data-open="${esc(h.id)}">
                Open Hub →
              </button>
            </article>
          `).join("")
          : `
            <div class="empty">
              <div style="font-size:28px;margin-bottom:10px">✦</div>
              <strong>Henüz bir Hub oluşturmadın.</strong>
              <p>İlk çalışma alanını şimdi oluşturabilirsin.</p>
            </div>
          `}
      </div>

      <div class="section-head"><h2>Explore</h2></div>

      <div class="grid">
        <div class="feature-card">
          <div class="hub-symbol">▦</div>
          <h3>School Hub</h3>
          <p class="muted tiny">Sınıflar, ders programı, yoklama ve okul yönetimi.</p>
        </div>

        <div class="feature-card">
          <div class="hub-symbol">◈</div>
          <h3>Business Hub</h3>
          <p class="muted tiny">Ekipler, görevler, üyeler ve işletme yönetimi.</p>
        </div>

        <div class="feature-card">
          <div class="hub-symbol">✦</div>
          <h3>Personal / Custom</h3>
          <p class="muted tiny">Kendi rollerin ve modüllerinle kişisel alan.</p>
        </div>
      </div>`;

    document.getElementById("create-hub").onclick = showCreateHub;

    content.querySelectorAll("[data-open]").forEach(b => {
      b.onclick = () => {
        activeHub = hubs.find(h => h.id === b.dataset.open);
        renderHub();
      };
    });
  }

  function showCreateHub() {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";

    backdrop.innerHTML = `
      <section class="modal">
        <h2>Create a Hub</h2>
        <p class="muted tiny">
          Çalışma alanının temel bilgilerini gir.
        </p>

        <form id="hub-form">
          <div class="field">
            <label>Hub type</label>
            <select id="hub-type">
              <option value="school">School Hub</option>
              <option value="business">Business Hub</option>
              <option value="personal">Personal Hub</option>
              <option value="custom">Custom Hub</option>
            </select>
          </div>

          <div class="field">
            <label>Hub name</label>
            <input id="hub-name" required maxlength="70"
              placeholder="Örn. Northstar Academy">
          </div>

          <div class="field">
            <label>Unique URL name (slug)</label>
            <input id="hub-slug" required
              pattern="[a-z0-9-]+" maxlength="40"
              placeholder="northstar-academy">
          </div>

          <div class="field">
            <label>Description (optional)</label>
            <textarea id="hub-description" rows="3"
              placeholder="Bu Hub ne için kullanılacak?"></textarea>
          </div>

          <div id="hub-msg" class="message"></div>

          <div class="modal-actions">
            <button type="button" class="ghost" id="cancel-hub">
              Cancel
            </button>
            <button class="primary">Create Hub</button>
          </div>
        </form>
      </section>`;

    root.appendChild(backdrop);

    backdrop.querySelector("#cancel-hub").onclick =
      () => backdrop.remove();

    const name = backdrop.querySelector("#hub-name");
    const slug = backdrop.querySelector("#hub-slug");

    name.addEventListener("input", () => {
      if (!slug.dataset.edited) {
        slug.value = name.value
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      }
    });

    slug.addEventListener("input", () => {
      slug.dataset.edited = "1";
    });

    backdrop.querySelector("#hub-form").onsubmit = async e => {
      e.preventDefault();

      const btn = backdrop.querySelector("button.primary");
      const msg = backdrop.querySelector("#hub-msg");

      btn.disabled = true;

      try {
        const { data: userData, error: userError } =
          await db.auth.getUser();

        if (userError) throw userError;

        const user = userData.user;

        if (!user) {
          throw new Error("Oturum bulunamadı. Tekrar giriş yap.");
        }

        const payload = {
          name: name.value.trim(),
          slug: slug.value.trim().toLowerCase(),
          hub_type: backdrop.querySelector("#hub-type").value,
          description:
            backdrop.querySelector("#hub-description").value.trim() || null,
          created_by: user.id
        };

        const { data, error } = await db
          .from("hubs")
          .insert(payload)
          .select()
          .single();

        if (error) throw error;

        const { error: memberError } = await db
          .from("hub_members")
          .insert({
            hub_id: data.id,
            user_id: user.id,
            role_name: "Owner"
          });

        if (memberError) {
          throw new Error(
            "Hub oluşturuldu fakat Owner üyeliği eklenemedi: " +
            memberError.message
          );
        }

        const { error: roleError } = await db
          .from("hub_roles")
          .insert({
            hub_id: data.id,
            name: "Owner",
            permissions: { all: true }
          });

        if (roleError) {
          console.warn("Owner role error:", roleError.message);
        }

        backdrop.remove();
        await renderDashboard();

      } catch (error) {
        flash(msg, error.message, "error");
        btn.disabled = false;
      }
    };
  }

  async function renderHub() {
    document.getElementById("page-title").textContent = activeHub.name;

    document.querySelectorAll("[data-page]")
      .forEach(x => x.classList.remove("active"));

    const content = document.getElementById("page-content");

    content.innerHTML = `
      <div class="toolbar" style="margin-bottom:18px">
        <button class="ghost" id="back-hubs">← My Hubs</button>
        <span class="pill">${esc(typeLabel(activeHub.hub_type))}</span>
      </div>

      <section class="welcome">
        <div class="eyebrow">${esc(activeHub.slug)}</div>
        <h2>${esc(activeHub.name)}</h2>
        <p>${esc(activeHub.description || "Your workspace is ready.")}</p>
      </section>

      <div class="section-head">
        <h2>Community Forum</h2>
        <button class="primary" id="new-topic">＋ New topic</button>
      </div>

      <section class="content-panel">
        <div id="topics">
          <p class="muted">Forum konuları yükleniyor…</p>
        </div>
      </section>`;

    document.getElementById("back-hubs").onclick = () => {
      activeHub = null;
      renderHome();
    };

    document.getElementById("new-topic").onclick = showNewTopic;

    await loadTopics();
  }

  async function loadTopics() {
    const box = document.getElementById("topics");
    if (!box) return;

    const { data, error } = await db
      .from("forum_topics")
      .select("id,title,content,created_at,author_id")
      .eq("hub_id", activeHub.id)
      .order("created_at", { ascending: false });

    if (error) {
      box.innerHTML = `<p class="muted">${esc(error.message)}</p>`;
      return;
    }

    box.innerHTML = data.length
      ? data.map(t => `
        <article class="topic">
          <h3>${esc(t.title)}</h3>
          <p>${esc(t.content)}</p>
          <div class="muted tiny" style="margin-top:8px">
            ${new Date(t.created_at).toLocaleString("tr-TR")}
          </div>
        </article>
      `).join("")
      : `<div class="empty">Henüz konu yok. İlk konuyu sen başlat.</div>`;
  }

  function showNewTopic() {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";

    backdrop.innerHTML = `
      <section class="modal">
        <h2>New forum topic</h2>

        <form id="topic-form">
          <div class="field">
            <label>Title</label>
            <input id="topic-title" required maxlength="140"
              placeholder="Konu başlığı">
          </div>

          <div class="field">
            <label>Message</label>
            <textarea id="topic-content" rows="5" required
              placeholder="Mesajını yaz…"></textarea>
          </div>

          <div id="topic-msg" class="message"></div>

          <div class="modal-actions">
            <button type="button" class="ghost" id="cancel-topic">
              Cancel
            </button>
            <button class="primary">Publish topic</button>
          </div>
        </form>
      </section>`;

    root.appendChild(backdrop);

    backdrop.querySelector("#cancel-topic").onclick =
      () => backdrop.remove();

    backdrop.querySelector("#topic-form").onsubmit = async e => {
      e.preventDefault();

      const msg = backdrop.querySelector("#topic-msg");
      const btn = backdrop.querySelector("button.primary");

      btn.disabled = true;

      try {
        const { data: userData, error: userError } =
          await db.auth.getUser();

        if (userError) throw userError;
        if (!userData.user) throw new Error("Tekrar giriş yapmalısın.");

        const { error } = await db.from("forum_topics").insert({
          hub_id: activeHub.id,
          author_id: userData.user.id,
          title: backdrop.querySelector("#topic-title").value.trim(),
          content: backdrop.querySelector("#topic-content").value.trim()
        });

        if (error) throw error;

        backdrop.remove();
        await loadTopics();

      } catch (error) {
        flash(msg, error.message, "error");
        btn.disabled = false;
      }
    };
  }

  function renderForumHome() {
    document.getElementById("page-title").textContent = "Forum";

    document.getElementById("page-content").innerHTML = `
      <section class="welcome">
        <h2>Hub Forumları</h2>
        <p>Bir Hub seçerek o çalışma alanının forumuna git.</p>
      </section>

      <div class="grid">
        ${hubs.length
          ? hubs.map(h => `
            <article class="hub-card">
              <div class="hub-symbol">◎</div>
              <h3>${esc(h.name)}</h3>
              <p>${esc(typeLabel(h.hub_type))}</p>
              <button class="secondary" data-forum="${esc(h.id)}">
                Open forum →
              </button>
            </article>
          `).join("")
          : `<div class="empty">Önce bir Hub oluşturmalısın.</div>`
        }
      </div>`;

    document.querySelectorAll("[data-forum]").forEach(b => {
      b.onclick = () => {
        activeHub = hubs.find(h => h.id === b.dataset.forum);
        renderHub();
      };
    });
  }

  init();
})();
