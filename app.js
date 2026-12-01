
(() => {
  const root = document.getElementById("app");
  const cfg = window.UNIVERSAL_HUB_CONFIG || {};

  const checks = {
    config: !!window.UNIVERSAL_HUB_CONFIG,
    url: !!cfg.supabaseUrl,
    key: typeof cfg.supabaseAnonKey === "string" &&
     cfg.supabaseAnonKey.trim().startsWith("sb_publishable_WOLrioKUnwrq57LpN4HjaQ_SrXpov8C") &&
     cfg.supabaseAnonKey.trim().length > 20,
    library: !!window.supabase,
    createClient: !!window.supabase?.createClient
  };

  const missing = Object.entries(checks)
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length) {
    root.innerHTML = `
      <section class="loading-panel">
        <div class="brand-mark">U</div>
        <h2>Bağlantı kontrolü</h2>
        <p>Eksik veya algılanamayan öğeler:</p>
        <pre style="white-space:pre-wrap">${missing.join("\n")}</pre>
        <p>Kontrol sonuçları:</p>
        <pre style="white-space:pre-wrap">${JSON.stringify(checks, null, 2)}</pre>
        <button onclick="location.reload()">Yeniden dene</button>
      </section>`;
    return;
  }

  const db = window.supabase.createClient(
    cfg.supabaseUrl,
    cfg.supabaseAnonKey
  );

  root.innerHTML = `
    <section class="loading-panel">
      <div class="brand-mark">U</div>
      <h2>Universal Hub</h2>
      <p>Supabase bağlantısı başlatılıyor...</p>
    </section>`;

  async function start() {
    try {
      const { data, error } = await db.auth.getSession();
      if (error) throw error;

      if (data.session) {
        root.innerHTML = `
          <section class="loading-panel">
            <h2>Bağlantı başarılı!</h2>
            <p>Oturum açıldı. Dashboard sistemi sonraki adımda bağlanacak.</p>
          </section>`;
      } else {
        root.innerHTML = `
          <section class="auth-wrap">
            <div class="auth-card">
              <div class="brand-mark">U</div>
              <h2>Universal Hub</h2>
              <p>Hesabını oluştur veya giriş yap.</p>
              <div class="tabs">
                <button id="signup-tab" class="active">Sign Up</button>
                <button id="signin-tab">Sign In</button>
              </div>
              <form id="auth-form">
                <div class="field" id="name-field">
                  <label>Ad Soyad</label>
                  <input id="full-name" required placeholder="Ad Soyad">
                </div>
                <div class="field">
                  <label>E-posta</label>
                  <input id="email" type="email" required placeholder="E-posta">
                </div>
                <div class="field">
                  <label>Şifre</label>
                  <input id="password" type="password" minlength="8" required placeholder="En az 8 karakter">
                </div>
                <button class="primary full" id="submit-btn">Hesap oluştur</button>
              </form>
              <div id="message" class="message"></div>
            </div>
          </section>`;

        let mode = "signup";

        const form = document.getElementById("auth-form");
        const message = document.getElementById("message");

        function setMode(next) {
          mode = next;
          document.getElementById("name-field").classList.toggle("hidden", mode === "signin");
          document.getElementById("full-name").required = mode === "signup";
          document.getElementById("submit-btn").textContent =
            mode === "signup" ? "Hesap oluştur" : "Sign In";
          message.textContent = "";
        }

        document.getElementById("signup-tab").onclick = () => setMode("signup");
        document.getElementById("signin-tab").onclick = () => setMode("signin");

        form.onsubmit = async event => {
          event.preventDefault();

          const button = document.getElementById("submit-btn");
          button.disabled = true;
          button.textContent = "Lütfen bekle...";

          try {
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;

            const result = mode === "signup"
              ? await db.auth.signUp({
                  email,
                  password,
                  options: {
                    data: {
                      full_name: document.getElementById("full-name").value.trim()
                    }
                  }
                })
              : await db.auth.signInWithPassword({ email, password });

            if (result.error) throw result.error;

            message.textContent = mode === "signup"
              ? "Kayıt oluşturuldu. E-posta doğrulaması gerekiyorsa gelen kutunu kontrol et."
              : "Giriş başarılı!";

            if (mode === "signin") {
              root.innerHTML = `
                <section class="loading-panel">
                  <h2>Giriş başarılı!</h2>
                  <p>${result.data.user.email}</p>
                  <button id="logout" class="secondary">Sign Out</button>
                </section>`;
              document.getElementById("logout").onclick =
                () => db.auth.signOut().then(() => location.reload());
            }
          } catch (error) {
            message.textContent = error.message;
          } finally {
            if (document.getElementById("submit-btn")) {
              button.disabled = false;
              button.textContent = mode === "signup" ? "Hesap oluştur" : "Sign In";
            }
          }
        };
      }
    } catch (error) {
      root.innerHTML = `
        <section class="loading-panel">
          <h2>Bağlantı hatası</h2>
          <p>${error.message}</p>
          <button onclick="location.reload()">Yeniden dene</button>
        </section>`;
    }
  }

  start();
})();
