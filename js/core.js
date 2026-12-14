/* Núcleo: sessão/login, roteador por hash, modais, toast e tratamento de eventos */

const SESSION_KEY = "aprender:vanilla:session";
const BASE = {
  student: "/aluno",
  tutor: "/painel-tutor",
  admin: "/admin",
};

const homeFor = (role) => BASE[role];
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) =>
  Array.prototype.slice.call((root || document).querySelectorAll(sel));

/* Estado temporário de interface */
let S = {};
const actions = {};
const forms = {};
const inputs = {};

/* ---------- Sessão Supabase ---------- */

let currentUser = null;

function mapProfile(profile, email) {
  if (!profile) return null;

  return {
    ...profile,
    id: profile.id,
    name: profile.name,
    email: email || "",
    role: profile.role,
    status: profile.status,
    tone: profile.tone,
    institution: profile.institution,
    course: profile.course,
    bio: profile.bio,
    headline: profile.headline,
    subjects: profile.subjects || [],
    levels: profile.levels || [],
    price: profile.price,
    rating: profile.rating || 0,
    reviews: profile.reviews || 0,
    verified: profile.verified,
    lessonsGiven: profile.lessons_given || 0,
    weeklyGoal: profile.weekly_goal || 5,
    studyMinutes: profile.study_minutes || [0, 0, 0, 0, 0, 0, 0],
    favorites: profile.favorites || [],
    online: !!profile.online,
    calendarSynced: !!profile.calendar_synced,
    phone: profile.phone || "",
    pixKey: profile.pix_key || "",
    createdAt: profile.created_at,
  };
}

/* ---------- Dados privados (profile_private: phone, pix_key) ----------
   A coluna que liga a linha ao usuário pode se chamar "id" ou "user_id";
   tentamos as duas e memorizamos a que funcionar. */

const PRIVATE_KEY_COLS = ["id", "user_id"];
let privateKeyCol = null;

function isMissingColumn(error) {
  return !!error && (error.code === "42703" || error.code === "PGRST204");
}

async function privateQuery(build) {
  const cols = privateKeyCol ? [privateKeyCol] : PRIVATE_KEY_COLS;
  let last = { data: null, error: null };

  for (const col of cols) {
    last = await build(col);

    if (!last.error) {
      privateKeyCol = col;
      return last;
    }

    if (!isMissingColumn(last.error)) return last;
  }

  return last;
}

async function loadPrivate(userId) {
  const { data, error } = await privateQuery((col) =>
    supabaseClient
      .from("profile_private")
      .select("phone, pix_key")
      .eq(col, userId)
      .maybeSingle()
  );

  if (error) {
    console.warn("Não foi possível carregar dados privados do perfil:", error);
    return {};
  }

  return data || {};
}

async function savePrivate(userId, fields) {
  const upd = await privateQuery((col) =>
    supabaseClient
      .from("profile_private")
      .update(fields)
      .eq(col, userId)
      .select(col)
  );

  if (upd.error) return upd.error;
  if (upd.data && upd.data.length) return null;

  // Ainda não existe linha para este usuário: cria
  const ins = await privateQuery((col) =>
    supabaseClient
      .from("profile_private")
      .insert(Object.assign({}, fields, { [col]: userId }))
  );

  return ins.error || null;
}

async function loadProfile(userId, email) {
  const [pub, priv] = await Promise.all([
    supabaseClient.from("profiles").select("*").eq("id", userId).single(),
    loadPrivate(userId),
  ]);

  if (pub.error || !pub.data) {
    console.error("Erro ao carregar perfil:", pub.error);
    return null;
  }

  currentUser = mapProfile(
    Object.assign({}, pub.data, { phone: priv.phone, pix_key: priv.pix_key }),
    email
  );
  return currentUser;
}

function me() {
  return currentUser && currentUser.status !== "suspenso" ? currentUser : null;
}

function setSession(id) {
  try {
    if (id) {
      localStorage.setItem(SESSION_KEY, id);
    } else {
      localStorage.removeItem(SESSION_KEY);
      currentUser = null;
    }
  } catch (e) {
    console.error("Erro ao atualizar sessão local:", e);
  }
}

async function login(email, password) {
  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    console.error("Erro no login:", error);
    return {
      ok: false,
      error: "E-mail ou senha incorretos.",
    };
  }

  const profile = await loadProfile(data.user.id, data.user.email);

  if (!profile) {
    await supabaseClient.auth.signOut();

    return {
      ok: false,
      error: "Não foi possível carregar seu perfil.",
    };
  }

  if (profile.status === "suspenso") {
    await supabaseClient.auth.signOut();
    currentUser = null;

    return {
      ok: false,
      error: "Esta conta está suspensa. Fale com o suporte.",
    };
  }

  setSession(data.user.id);

  return {
    ok: true,
    user: profile,
  };
}

async function register(d) {
  const email = d.email.trim().toLowerCase();

  if (!d.name.trim()) {
    return {
      ok: false,
      error: "Informe seu nome completo.",
    };
  }

  if (d.password.length < 6) {
    return {
      ok: false,
      error: "A senha precisa ter pelo menos 6 caracteres.",
    };
  }

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password: d.password,
    options: {
      data: {
        name: d.name.trim(),
        role: d.role === "tutor" ? "tutor" : "student",
        institution: d.institution || "",
      },
    },
  });

  if (error) {
    console.error("Erro no cadastro:", error);

    return {
      ok: false,
      error: error.message,
    };
  }

  if (!data.user) {
    return {
      ok: false,
      error: "Não foi possível criar sua conta.",
    };
  }

  if (!data.session) {
    return {
      ok: false,
      error: "Conta criada! Confirme seu e-mail antes de entrar.",
    };
  }

  const profile = await loadProfile(data.user.id, data.user.email);

  if (!profile) {
    return {
      ok: false,
      error: "Conta criada, mas não foi possível carregar seu perfil.",
    };
  }

  setSession(data.user.id);

  return {
    ok: true,
    user: profile,
  };
}

async function logout() {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    console.error("Erro ao sair:", error);
  }

  setSession(null);
}

async function updateProfile(patch) {
  const u = me();

  if (!u) {
    return {
      ok: false,
      error: "Sessão expirada.",
    };
  }

  const columns = {
    name: "name",
    institution: "institution",
    course: "course",
    bio: "bio",
    headline: "headline",
    city: "city",
    goal: "goal",
    weeklyGoal: "weekly_goal",
    tone: "tone",
    subjects: "subjects",
    levels: "levels",
    price: "price",
    availability: "availability",
    online: "online",
    favorites: "favorites",
    progress: "progress",
    studyMinutes: "study_minutes",
    calendarSynced: "calendar_synced",
  };

  const privateColumns = {
    phone: "phone",
    pixKey: "pix_key",
  };

  const payload = {};
  const privatePayload = {};

  Object.keys(patch).forEach((key) => {
    if (columns[key]) {
      payload[columns[key]] = patch[key];
    } else if (privateColumns[key]) {
      privatePayload[privateColumns[key]] = String(patch[key] || "").trim();
    }
  });

  if (payload.name !== undefined && !payload.name.trim()) {
    return {
      ok: false,
      error: "O nome não pode ficar vazio.",
    };
  }

  let row = null;

  if (Object.keys(payload).length) {
    const { data, error } = await supabaseClient
      .from("profiles")
      .update(payload)
      .eq("id", u.id)
      .select()
      .single();

    if (error) {
      console.error("Erro ao atualizar perfil:", error);

      return {
        ok: false,
        error: error.message,
      };
    }

    row = data;
  }

  // Campos privados: só grava o que realmente mudou
  const changedPrivate = {};
  if (privatePayload.phone !== undefined && privatePayload.phone !== (u.phone || "")) changedPrivate.phone = privatePayload.phone;
  if (privatePayload.pix_key !== undefined && privatePayload.pix_key !== (u.pixKey || "")) changedPrivate.pix_key = privatePayload.pix_key;

  let privateError = null;

  if (Object.keys(changedPrivate).length) {
    privateError = await savePrivate(u.id, changedPrivate);
    if (privateError) console.error("Erro ao salvar dados privados:", privateError);
  }

  const merged = Object.assign({}, row || {}, {
    phone: privateError || changedPrivate.phone === undefined ? u.phone : changedPrivate.phone,
    pix_key: privateError || changedPrivate.pix_key === undefined ? u.pixKey : changedPrivate.pix_key,
  });

  if (row) {
    currentUser = mapProfile(merged, u.email);
  } else {
    currentUser = Object.assign({}, u, { phone: merged.phone, pixKey: merged.pix_key });
  }

  if (privateError) {
    return {
      ok: false,
      error: "Seus dados foram salvos, mas não foi possível gravar telefone/chave Pix: " + privateError.message,
    };
  }

  return {
    ok: true,
  };
}

async function changePassword(current, next) {
  const u = me();

  if (!u) {
    return {
      ok: false,
      error: "Sessão expirada.",
    };
  }

  if (next.length < 6) {
    return {
      ok: false,
      error: "A nova senha precisa ter pelo menos 6 caracteres.",
    };
  }

  const { error: verifyError } = await supabaseClient.auth.signInWithPassword({
    email: u.email,
    password: current,
  });

  if (verifyError) {
    return {
      ok: false,
      error: "A senha atual está incorreta.",
    };
  }

  const { error } = await supabaseClient.auth.updateUser({
    password: next,
  });

  if (error) {
    console.error("Erro ao alterar senha:", error);

    return {
      ok: false,
      error: error.message,
    };
  }

  return {
    ok: true,
  };
}

/* Restaura a sessão ao abrir a aplicação */

async function initAuth() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error("Erro ao recuperar sessão:", error);
    currentUser = null;
    return;
  }

  if (!data.session) {
    currentUser = null;
    return;
  }

  const user = data.session.user;

  const profile = await loadProfile(user.id, user.email);

  if (!profile || profile.status === "suspenso") {
    await supabaseClient.auth.signOut();
    currentUser = null;
    return;
  }

  setSession(user.id);
}

/* Protege rotas de painel */

function guard(role) {
  const u = me();

  if (u && u.role === role) {
    return u;
  }

  navigate(u ? "/" : "/entrar?next=" + BASE[role]);
  return null;
}

/* ---------- Dados do Supabase (cache por tela) ----------
   need(chave, carregador, padrão): devolve os dados se já carregados; senão
   dispara a consulta, devolve undefined (a tela mostra "Carregando…") e chama
   render() quando a resposta chega. O cache é limpo a cada troca de rota. */

let DATA = {};
let LOADING = {};
const LOADERS = {};
let dataGen = 0;

function clearData() {
  DATA = {};
  LOADING = {};
  dataGen++;
}

function need(key, loader, fallback) {
  LOADERS[key] = loader;

  if (Object.prototype.hasOwnProperty.call(DATA, key)) return DATA[key];

  if (!LOADING[key]) {
    const gen = dataGen;

    LOADING[key] = (async () => {
      let value;

      try {
        value = await loader();
      } catch (err) {
        console.error('Erro ao carregar "' + key + '":', err);
        toast("Não foi possível carregar os dados. Tente novamente.");
        value = fallback;
      }

      if (gen !== dataGen) return;

      DATA[key] = value === undefined ? null : value;
      delete LOADING[key];
      render();
    })();
  }

  return undefined;
}

/* Recarrega dados já exibidos (sem mostrar "Carregando…") e redesenha */
async function refresh(...keys) {
  const gen = dataGen;

  await Promise.all(
    keys.map(async (k) => {
      if (!LOADERS[k]) return;

      try {
        const v = await LOADERS[k]();
        if (gen === dataGen) DATA[k] = v === undefined ? null : v;
      } catch (err) {
        console.error('Erro ao recarregar "' + k + '":', err);
      }
    })
  );

  if (gen === dataGen) render();
}

function loadingBlock(text) {
  return '<div class="container center empty"><p class="muted">' + esc(text || "Carregando…") + "</p></div>";
}

/* Lança o erro de uma resposta do Supabase, ou devolve os dados */
function must(res) {
  if (res.error) throw res.error;
  return res.data;
}

/* Insere uma linha; se o banco disser que uma coluna não existe, tenta de
   novo sem ela (avisando no console). */
async function safeInsert(table, row, returnRow) {
  const payload = Object.assign({}, row);

  for (let i = 0; i < 8; i++) {
    let q = supabaseClient.from(table).insert(payload);
    if (returnRow) q = q.select().single();

    const res = await q;
    if (!res.error) return res;

    const m = res.error.code === "PGRST204" && /'([^']+)' column/.exec(res.error.message || "");

    if (!m || !(m[1] in payload)) {
      console.error("Erro ao inserir em " + table + ":", res.error);
      return res;
    }

    console.warn('A coluna "' + m[1] + '" não existe em ' + table + "; enviando sem ela.");
    delete payload[m[1]];
  }

  return { data: null, error: { message: "Não foi possível salvar em " + table + "." } };
}

/* Conversores: linhas do banco (snake_case) -> objetos usados nas telas */
function mapLesson(r) {
  if (!r) return null;
  return Object.assign({}, r, {
    studentId: r.student_id,
    tutorId: r.tutor_id,
    modality: r.modality || "",
    time: String(r.time || "").slice(0, 5),
    price: Number(r.price) || 0,
    rated: !!r.rated,
    createdAt: r.created_at,
  });
}

function mapMessage(r) {
  if (!r) return null;
  return Object.assign({}, r, {
    fromId: r.from_id,
    toId: r.to_id,
    read: !!r.read,
    at: r.at || r.created_at,
  });
}

/* ---------- Toast ---------- */

let toastTimer;

function toast(msg) {
  const el = $("#toast");

  el.innerHTML =
    "<span>" +
    esc(msg) +
    "</span>" +
    '<button data-action="closeToast" aria-label="Fechar aviso">×</button>';

  el.className = "toast show";

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    el.className = "toast";
  }, 4000);
}

actions.closeToast = () => {
  $("#toast").className = "toast";
};

/* ---------- Modal ---------- */

let modalFn = null;
let modalWide = false;

function showModal(fn, wide) {
  modalFn = fn;
  modalWide = !!wide;
  paintModal();
}

function paintModal() {
  if (!modalFn) return;

  const m = modalFn();

  if (!m) {
    closeModal();
    return;
  }

  $("#modal").innerHTML =
    '<div class="modal-backdrop">' +
    '<div class="modal' +
    (modalWide ? " wide" : "") +
    '" role="dialog" aria-modal="true" aria-label="' +
    esc(m.title) +
    '">' +
    '<div class="modal-head">' +
    "<h2>" +
    esc(m.title) +
    "</h2>" +
    '<button class="x" data-action="closeModal" aria-label="Fechar">×</button>' +
    "</div>" +
    '<div class="modal-body">' +
    m.body +
    "</div>" +
    "</div>" +
    "</div>";

  const f = $("#modal [autofocus]");

  if (f) f.focus();
}

const refreshModal = paintModal;

function closeModal() {
  modalFn = null;
  $("#modal").innerHTML = "";
}

actions.closeModal = closeModal;

/* ---------- Roteador (hash) ---------- */

function route() {
  const h = location.hash.slice(1) || "/";
  const parts = h.split("?");

  return {
    segs: parts[0].split("/").filter(Boolean),
    query: new URLSearchParams(parts[1] || ""),
    hash: h,
  };
}

function navigate(to) {
  if ((location.hash.slice(1) || "/") === to) {
    window.scrollTo(0, 0);
    render();
    return;
  }

  location.hash = to;
}

actions.go = (el) => navigate(el.dataset.to);

actions.logout = async () => {
  await logout();
  navigate("/");
};

function render(scrollTop) {
  const r = route();
  const root = r.segs[0];
  const a = r.segs[1];

  let html;

  switch (root) {
    case undefined:
      html = pageHome();
      break;

    case "buscar":
      html = pageSearch(r.query.get("q") || "");
      break;

    case "tutor":
      html = pageTutor(a);
      break;

    case "entrar":
      html = pageAuth(false);
      break;

    case "cadastro":
      html = pageAuth(true);
      break;

    case "aluno":
      html = pageStudent(a || "visao-geral");
      break;

    case "painel-tutor":
      html = pageTutorPanel(a || "visao-geral");
      break;

    case "admin":
      html = pageAdmin(a || "visao-geral");
      break;

    case "universitario":
      html = pageUniversity();
      break;

    case "comunidade":
      html = pageCommunity();
      break;

    case "planos":
      html = pagePlans();
      break;

    case "social":
      html = pageSocial();
      break;

    case "sobre":
      html = pageInfo();
      break;

    default:
      html = pageHome();
  }

  if (html === null) return;

  $("#app").innerHTML = html;

  const target = r.query.get("ir");

  if (target) {
    setTimeout(() => {
      const el = document.getElementById(target);

      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }, 50);
  } else if (scrollTop) {
    window.scrollTo(0, 0);
  }

  const th = $("#thread");

  if (th) {
    th.scrollTop = th.scrollHeight;
  }

  const f = $("#app [autofocus]");

  if (f) f.focus();
}

window.addEventListener("hashchange", () => {
  S = {};
  clearData();
  closeModal();
  render(true);
});

/* ---------- Eventos (delegação) ---------- */

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");

  if (el && actions[el.dataset.action]) {
    const fail = (err) => {
      console.error('Erro na ação "' + el.dataset.action + '":', err);
      toast("Algo deu errado. Verifique sua conexão e tente novamente.");
    };

    try {
      const r = actions[el.dataset.action](el, e);
      if (r && typeof r.catch === "function") r.catch(fail);
    } catch (err) {
      fail(err);
    }
    return;
  }

  if (e.target.classList && e.target.classList.contains("modal-backdrop")) {
    closeModal();
  }

  if (!e.target.closest(".account")) {
    const m = $(".account-menu.open");

    if (m) {
      m.classList.remove("open");
    }
  }
});

document.addEventListener("submit", async (e) => {
  const f = e.target.closest("form[data-form]");

  if (!f) return;

  e.preventDefault();

  const handler = forms[f.dataset.form];

  if (!handler) return;

  // Evita duplo envio enquanto a requisição ao Supabase está em andamento
  const submitBtn = f.querySelector('[type="submit"]');

  if (submitBtn) {
    if (submitBtn.disabled) return;
    submitBtn.disabled = true;
  }

  try {
    await handler(f, e);
  } catch (err) {
    console.error('Erro ao enviar o formulário "' + f.dataset.form + '":', err);
    toast("Algo deu errado. Verifique sua conexão e tente novamente.");
  } finally {
    if (submitBtn && submitBtn.isConnected) {
      submitBtn.disabled = false;
    }
  }
});

document.addEventListener("input", (e) => {
  const el = e.target.closest("[data-input]");

  if (el && inputs[el.dataset.input]) {
    inputs[el.dataset.input](el, e);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal();
  }
});

/* ---------- Cabeçalho e rodapé públicos ---------- */

function header() {
  const u = me();

  const nav = [
    ["Início", "/"],
    ["Como funciona", "/?ir=como-funciona"],
    ["Encontrar tutor", "/buscar"],
    ["Universitário", "/universitario"],
    ["Comunidade", "/comunidade"],
    ["Planos", "/planos"],
  ];

  const right = u
    ? btn("Meu painel", {
        to: homeFor(u.role),
        variant: "secondary",
        cls: "hide-sm",
      }) +
      '<div class="account">' +
      '<button class="plain" data-action="toggleMenu" aria-label="Menu da conta">' +
      avatar(u.name, u.tone, "sm") +
      "</button>" +
      '<div class="account-menu">' +
      '<p class="small muted">' +
      esc(u.email) +
      "</p>" +
      '<a href="#' +
      homeFor(u.role) +
      '">Meu painel</a>' +
      '<a href="#' +
      homeFor(u.role) +
      '/perfil">Meu perfil</a>' +
      '<button data-action="logout" class="danger-link">Sair</button>' +
      "</div>" +
      "</div>"
    : btn("Entrar", {
        to: "/entrar",
        variant: "ghost",
        cls: "hide-sm",
      }) +
      btn("Criar conta", {
        to: "/cadastro",
      });

  return (
    '<header class="site-header">' +
    '<div class="container topbar">' +
    logo() +
    '<nav class="nav">' +
    nav.map((n) => '<a href="#' + n[1] + '">' + n[0] + "</a>").join("") +
    "</nav>" +
    '<div class="row gap-2">' +
    right +
    "</div>" +
    "</div>" +
    "</header>"
  );
}

actions.toggleMenu = (el) => {
  el.parentElement.querySelector(".account-menu").classList.toggle("open");
};

function footer() {
  const cols = [
    [
      "Plataforma",
      [
        ["Encontrar tutor", "/buscar"],
        ["Universitário", "/universitario"],
        ["Comunidade", "/comunidade"],
      ],
    ],
    [
      "Para você",
      [
        ["Quero ensinar", "/cadastro?perfil=tutor"],
        ["Planos", "/planos"],
        ["Impacto social", "/social"],
      ],
    ],
    [
      "Institucional",
      [
        ["Sobre nós", "/sobre"],
        ["Segurança", "/sobre?ir=seguranca"],
        ["Contato", "/sobre?ir=contato"],
      ],
    ],
  ];

  return (
    '<footer class="site-footer">' +
    '<div class="container foot-grid">' +
    "<div>" +
    logo(true) +
    '<p class="small foot-text">' +
    "Aprender melhor. Crescer juntos. Uma rede feita em Sergipe para transformar a educação em todo o Brasil." +
    "</p>" +
    "</div>" +
    cols
      .map(
        (c) =>
          "<div>" +
          "<h4>" +
          c[0] +
          "</h4>" +
          c[1].map((l) => '<a href="#' + l[1] + '">' + l[0] + "</a>").join("") +
          "</div>",
      )
      .join("") +
    "</div>" +
    '<div class="foot-bottom">' +
    "© " +
    new Date().getFullYear() +
    " Aprender+ · Protótipo demonstrativo · Aracaju, Sergipe" +
    "</div>" +
    "</footer>"
  );
}

const publicPage = (inner, cls) =>
  header() +
  '<main class="' +
  (cls || "") +
  '">' +
  inner +
  "</main>" +
  footer();
