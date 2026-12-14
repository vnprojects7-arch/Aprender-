/* Layout dos painéis (aluno, tutor, admin) e formulário de perfil compartilhado */
const NAV = {
  student: [["visao-geral", "Visão geral", "home"], ["aulas", "Minhas aulas", "calendar"], ["progresso", "Progresso", "chart"], ["mensagens", "Mensagens", "message"], ["comunidade", "Comunidade", "community", "/comunidade"], ["perfil", "Meu perfil", "user"]],
  tutor: [["visao-geral", "Visão geral", "home"], ["agenda", "Minha agenda", "calendar"], ["alunos", "Alunos", "community"], ["desempenho", "Meu desempenho", "chart"], ["financeiro", "Financeiro", "wallet"], ["perfil", "Meu perfil", "user"]],
  admin: [["visao-geral", "Visão geral", "home"], ["usuarios", "Usuários", "community"], ["verificacoes", "Verificações", "shield"], ["financeiro", "Financeiro", "wallet"], ["moderacao", "Moderação", "message"], ["banco", "Banco de dados", "database"], ["perfil", "Meu perfil", "user"]],
};
const DASH_TITLE = { student: "Área do estudante", tutor: "Painel do tutor", admin: "Administração" };
const MSG_SLUG = { student: "mensagens", tutor: "alunos", admin: "moderacao" };

function dashShell(role, section, inner) {
  const u = me();
  const unread = need("unread", fetchUnreadCount, 0) || 0;
  const link = (it, cls) => {
    const href = it[3] || (it[0] === "visao-geral" ? BASE[role] : BASE[role] + "/" + it[0]);
    return '<a href="#' + href + '" class="' + cls + (section === it[0] ? " active" : "") + '">' + icon(it[2], 18) + "<span>" + it[1] + "</span></a>";
  };
  return '<div class="dash"><aside class="sidebar">' + logo(true) +
    '<nav class="side-nav">' + NAV[role].map((it) => link(it, "side-link")).join("") + "</nav>" +
    '<a href="#/" class="side-foot">← Voltar ao site</a>' +
    '<button class="side-foot" data-action="logout">' + icon("logout", 16) + " Sair da conta</button></aside>" +
    '<div class="dash-main"><header class="dash-top"><div class="dash-mobile-logo">' + logo(false) + "</div>" +
    '<div class="dash-who"><p class="xs muted">' + esc(u.name) + '</p><p class="bold">' + DASH_TITLE[role] + "</p></div>" +
    '<div class="row gap-3"><a href="#' + BASE[role] + "/" + MSG_SLUG[role] + '" class="icon-btn" aria-label="Mensagens">' + icon("message", 18) + (unread ? '<i class="dot"></i>' : "") + "</a>" +
    '<a href="#' + BASE[role] + '/perfil" aria-label="Abrir meu perfil">' + avatar(u.name, u.tone, "sm") + "</a>" +
    '<button class="icon-btn mobile-only" data-action="logout" aria-label="Sair">' + icon("logout", 18) + "</button></div></header>" +
    '<main class="dash-content">' + inner + "</main></div>" +
    '<nav class="mobile-nav">' + NAV[role].map((it) => link(it, "m-link")).join("") + "</nav></div>";
}
/* ---------- Cache de perfis (compartilhado por aluno, tutor e admin) ---------- */
const PROFILE_CACHE = {};

function cacheProfiles(rows) {
  (rows || []).forEach((r) => { if (r && r.id) PROFILE_CACHE[r.id] = mapProfile(r); });
}

/* Busca no Supabase os perfis ainda não carregados. Chame antes de render(). */
async function loadProfiles(ids) {
  const missing = (ids || []).filter((id, i, arr) => id && arr.indexOf(id) === i && !PROFILE_CACHE[id] && !(currentUser && currentUser.id === id));
  if (!missing.length) return;
  const { data, error } = await supabaseClient.from("profiles").select("*").in("id", missing);
  if (error) { console.error("Erro ao carregar perfis:", error); return; }
  cacheProfiles(data);
}

function userById(id) {
  if (currentUser && id === currentUser.id) return currentUser;
  if (PROFILE_CACHE[id]) return PROFILE_CACHE[id];
  // Transição: telas ainda não migradas usam ids do db.js (removido na Etapa 6)
  const legacy = typeof db !== "undefined" ? db.get("users", id) : null;
  if (legacy) return legacy;
  return { id: id, name: "Usuário", tone: "slate", subjects: [], levels: [], favorites: [] };
}

/* ---------- Mensagens (compartilhado por aluno e tutor) ---------- */
async function fetchUnreadCount() {
  const u = me();
  if (!u) return 0;
  const { count, error } = await supabaseClient.from("messages").select("id", { count: "exact", head: true }).eq("to_id", u.id).eq("read", false);
  if (error) { console.error("Erro ao contar mensagens não lidas:", error); return 0; }
  return count || 0;
}
/* Todas as conversas do usuário logado (ordenadas da mais antiga para a mais nova) */
async function fetchMyMessages(extraIds) {
  const u = me();
  if (!u) return [];
  const rows = must(await supabaseClient.from("messages").select("*").or("from_id.eq." + u.id + ",to_id.eq." + u.id));
  const msgs = (rows || []).map(mapMessage).sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")));
  await loadProfiles(msgs.map((m) => (m.fromId === u.id ? m.toId : m.fromId)).concat(extraIds || []));
  return msgs;
}
async function sendMessage(toId, text) {
  const u = me();
  return safeInsert("messages", { from_id: u.id, to_id: toId, text: text, read: false });
}
/* Marca como lidas as mensagens recebidas de uma pessoa (uma tentativa por conversa) */
function markThreadRead(msgs, fromId) {
  const u = me();
  S.readTried = S.readTried || {};
  if (S.readTried[fromId] || !msgs.some((m) => m.fromId === fromId && m.toId === u.id && !m.read)) return;
  S.readTried[fromId] = true;
  supabaseClient.from("messages").update({ read: true }).eq("to_id", u.id).eq("from_id", fromId).eq("read", false)
    .then((res) => {
      if (res.error) { console.error("Erro ao marcar mensagens como lidas:", res.error); return; }
      refresh("messages", "unread");
    });
}

actions.joinRoom = () => toast("Sala virtual demonstrativa aberta (simulado).");

function heading(eyebrow, title, text) {
  return '<div><p class="eyebrow blue">' + eyebrow + '</p><h1 class="dash-h1">' + title + "</h1>" + (text ? '<p class="muted mt-2">' + text + "</p>" : "") + "</div>";
}

/* ---------- Perfil (usado pelos 3 perfis) ---------- */
const LEVELS = ["Ensino fundamental", "Ensino médio", "Graduação", "Pós-graduação"];
const INSTITUTIONS = ["Universidade Federal de Sergipe (UFS)", "Universidade Tiradentes (UNIT)", "Instituto Federal de Sergipe (IFS)", "Outra instituição"];
const ROLE_LABEL = { admin: "Administrador", student: "Estudante", tutor: "Tutor" };
const STATUS_LABEL = { ativo: ["Ativo", "green"], em_analise: ["Em análise", "amber"], suspenso: ["Suspenso", "red"] };

function profileHtml() {
  const u = me();
  const isTutor = u.role === "tutor", isStudent = u.role === "student", isAdmin = u.role === "admin";
  const st = STATUS_LABEL[u.status];
  const f = (label, name, value, extra) => '<label class="field">' + label + '<input class="input" name="' + name + '" value="' + esc(value || "") + '" ' + (extra || "") + "></label>";
  const insts = INSTITUTIONS.slice(); if (u.institution && insts.indexOf(u.institution) < 0) insts.unshift(u.institution);
  let html = heading("MEU PERFIL", "Seus dados e preferências", "Mantenha suas informações atualizadas.") +
    '<div class="profile-grid mt-6"><aside class="card center profile-side">' + '<div class="flex-center">' + avatar(u.name, u.tone, "lg") + "</div>" +
    '<h2 class="mt-4">' + esc(u.name) + '</h2><p class="muted small">' + esc(u.email) + "</p>" +
    '<div class="row wrap gap-2 center-row mt-4">' + badge(ROLE_LABEL[u.role], "blue") + badge(st[0], st[1]) + (isTutor && u.verified ? badge("Verificado", "green") : "") + "</div>" +
    '<p class="xs muted mt-4">Membro desde ' + String(u.createdAt || "").slice(0, 10).split("-").reverse().join("/") + "</p>" +
    (isTutor && u.status === "em_analise" ? '<p class="notice amber mt-4">Seu perfil está em análise. Assim que a equipe verificar, você aparece na busca.</p>' : "") + "</aside>" +
    '<div class="stack"><form data-form="profile" class="stack">' +
    '<section class="card"><h2 class="h-sm">Dados pessoais</h2><div class="form-grid mt-4">' +
    f("Nome completo", "name", u.name, "required") + f("E-mail", "email", u.email, 'type="email" readonly title="O e-mail de acesso não pode ser alterado por aqui."') +
    f("Telefone", "phone", u.phone, 'placeholder="(79) 90000-0000"') + f("Cidade", "city", u.city) +
    (isAdmin ? f("Cargo", "jobTitle", u.jobTitle)
      : '<label class="field">Instituição<select class="input" name="institution">' + insts.map((i) => "<option" + (i === u.institution ? " selected" : "") + ">" + esc(i) + "</option>").join("") + "</select></label>" + f("Curso / formação", "course", u.course)) +
    '<label class="field full">Sobre você<textarea class="input" name="bio" rows="3">' + esc(u.bio) + "</textarea></label></div></section>";
  if (isStudent) html += '<section class="card"><h2 class="h-sm">Objetivos de estudo</h2><div class="form-grid mt-4"><label class="field full">Meu objetivo<textarea class="input" name="goal" rows="2">' + esc(u.goal) + "</textarea></label>" + f("Meta semanal (aulas)", "weeklyGoal", u.weeklyGoal || 5, 'type="number" min="1" max="20"') + "</div></section>";
  if (isTutor) html += '<section class="card"><h2 class="h-sm">Perfil público de tutor</h2><div class="form-grid mt-4">' +
    '<div class="full">' + f("Título do perfil", "headline", u.headline, 'placeholder="Ex.: Mestranda em Matemática · UFS"') + "</div>" +
    '<div class="full"><label class="field">Disciplinas<input class="input" name="subjects" value="' + esc((u.subjects || []).join(", ")) + '" placeholder="Cálculo, Álgebra"><span class="hint">Separe por vírgula.</span></label></div>' +
    f("Valor por hora (R$)", "price", u.price, 'type="number" min="10"') + f("Chave Pix para repasses", "pixKey", u.pixKey) +
    '<div class="full"><p class="bold small">Níveis de ensino</p><div class="row wrap gap-2 mt-2">' + LEVELS.map((l) => '<label class="check-chip"><input type="checkbox" name="levels" value="' + l + '"' + ((u.levels || []).indexOf(l) >= 0 ? " checked" : "") + "><span>" + l + "</span></label>").join("") + "</div></div>" +
    '<label class="switch-row full">Atendo online<input type="checkbox" name="online"' + (u.online ? " checked" : "") + "></label>" +
    '<p class="xs muted full">A plataforma retém 10% de comissão sobre cada aula.</p></div></section>';
  if (isAdmin) html += '<section class="card"><h2 class="h-sm">Permissões</h2><div class="row wrap gap-2 mt-4">' + ["Gerenciar usuários", "Verificar tutores", "Moderar comunidade", "Ver financeiro", "Gerenciar banco de dados"].map((p) => badge(p, "green")).join("") + "</div></section>";
  html += '<p id="profile-error" class="notice red hidden" role="alert"></p>' + btn("Salvar alterações", { type: "submit", cls: "px" }) + "</form>" +
    '<form data-form="password" class="card"><h2 class="h-sm">Segurança</h2><div class="form-grid three mt-4">' +
    f("Senha atual", "current", "", 'type="password" required autocomplete="current-password"') + f("Nova senha", "next", "", 'type="password" required autocomplete="new-password"') + f("Confirmar nova senha", "confirm", "", 'type="password" required autocomplete="new-password"') +
    '</div><p id="password-error" class="notice red hidden mt-4" role="alert"></p>' + btn("Alterar senha", { type: "submit", variant: "secondary", cls: "mt-4" }) + "</form></div></div>";
  return html;
}
function showError(id, msg) { const el = $("#" + id); el.textContent = msg; el.classList.toggle("hidden", !msg); }

forms.profile = async (f) => {
  const u = me(), fd = new FormData(f), g = (k) => String(fd.get(k) || "");
  const patch = { name: g("name"), phone: g("phone"), city: g("city"), bio: g("bio") };
  if (u.role !== "admin") { patch.institution = g("institution"); patch.course = g("course"); } else patch.jobTitle = g("jobTitle");
  if (u.role === "student") { patch.goal = g("goal"); patch.weeklyGoal = Math.max(1, Number(g("weeklyGoal")) || 1); }
  if (u.role === "tutor") {
    const price = Number(g("price"));
    if (!price || price < 10) { showError("profile-error", "Informe um valor por hora válido (mínimo R$ 10)."); return; }
    Object.assign(patch, { headline: g("headline"), subjects: g("subjects").split(",").map((s) => s.trim()).filter(Boolean), price: price, levels: fd.getAll("levels"), online: fd.get("online") === "on", pixKey: g("pixKey") });
  }
  const r = await updateProfile(patch);
  if (!r.ok) { showError("profile-error", r.error); return; }
  toast("Perfil atualizado com sucesso.");
  render();
};
forms.password = async (f) => {
  const fd = new FormData(f);
  if (fd.get("next") !== fd.get("confirm")) { showError("password-error", "A confirmação não confere com a nova senha."); return; }
  const r = await changePassword(String(fd.get("current")), String(fd.get("next")));
  if (!r.ok) { showError("password-error", r.error); return; }
  toast("Senha alterada."); f.reset(); showError("password-error", "");
};

/* Seletor de horários (agendar e reagendar), usa S.slot = {date,time}.
   S.slotLessons = aulas já agendadas do tutor (carregadas do Supabase). */
function slotLessons() {
  if (S.slotLessons) return S.slotLessons;
  return typeof db !== "undefined" ? db.all("lessons") : []; // transição: telas ainda não migradas
}
function slotPicker(tutor, ignoreId) {
  const days = getSlots(tutor, slotLessons(), ignoreId);
  if (!days.length) return '<p class="notice">Este tutor não tem horários livres nos próximos dias. Envie uma mensagem para combinar.</p>';
  const cur = days.find((d) => S.slot && d.date === S.slot.date);
  return '<div class="slot-days">' + days.map((d) => '<button type="button" class="slot-day' + (S.slot && S.slot.date === d.date ? " on" : "") + '" data-action="pickDay" data-date="' + d.date + '">' + d.label + "</button>").join("") + "</div>" +
    (cur ? '<div class="slot-times">' + cur.times.map((t) => '<button type="button" class="slot-time' + (S.slot.time === t ? " on" : "") + '" data-action="pickTime" data-time="' + t + '">' + t + "</button>").join("") + "</div>" : '<p class="muted small mt-4">Escolha um dia para ver os horários.</p>');
}
actions.pickDay = (el) => {
  const tutor = userById(S.slotTutor);
  const day = getSlots(tutor, slotLessons(), S.slotIgnore).find((d) => d.date === el.dataset.date);
  S.slot = { date: el.dataset.date, time: day.times[0] };
  refreshModal();
};
actions.pickTime = (el) => { S.slot.time = el.dataset.time; refreshModal(); };
