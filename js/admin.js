/* Painel do administrador */
const TABLE_LABELS = { users: "Usuários", lessons: "Aulas", messages: "Mensagens", requests: "Solicitações", activities: "Atividades", groups: "Grupos", posts: "Publicações", reports: "Denúncias", withdrawals: "Saques", sos: "Socorro Acadêmico", contacts: "Contatos" };

function pageAdmin(section) {
  const me_ = guard("admin");
  if (!me_) return null;
  let inner;
  if (section === "usuarios") inner = adminUsers(me_);
  else if (section === "verificacoes") inner = adminVerifications();
  else if (section === "financeiro") inner = adminFinance();
  else if (section === "moderacao") inner = adminModeration();
  else if (section === "banco") inner = adminDatabase();
  else if (section === "perfil") inner = profileHtml();
  else inner = adminOverview();
  return dashShell("admin", section, inner);
}
function adminStats() {
  const users = db.all("users"), lessons = db.all("lessons"), month = monthKey(todayISO());
  const done = lessons.filter((l) => l.status === "concluida"), cancelled = lessons.filter((l) => l.status === "cancelada");
  const monthDone = done.filter((l) => monthKey(l.date) === month);
  return {
    users: users, lessons: lessons, done: done, cancelled: cancelled, month: month,
    gross: done.reduce((s, l) => s + l.price, 0), monthCommission: monthDone.reduce((s, l) => s + l.price, 0) * COMMISSION,
    pendingTutors: users.filter((u) => u.role === "tutor" && u.status === "em_analise"),
    openReports: db.all("reports").filter((r) => r.status === "aberta"),
  };
}
const adminStatusBadge = (u) => { const s = STATUS_LABEL[u.status]; return badge(s[0], s[1]); };

function usersTable(rows, withActions, selfId) {
  return '<div class="table-wrap"><table><thead><tr><th>Usuário</th><th>Perfil</th><th>Instituição</th><th>Status</th><th>Cadastro</th>' + (withActions ? "<th></th>" : "") + "</tr></thead><tbody>" +
    rows.map((u) => '<tr><td><div class="row gap-3">' + avatar(u.name, u.tone, "sm") + '<div><p class="bold">' + esc(u.name) + '</p><p class="xs muted">' + esc(u.email) + "</p></div></div></td><td>" + ROLE_LABEL[u.role] + "</td><td>" + esc((u.institution.match(/\((.*)\)/) || [0, u.institution || "—"])[1]) + "</td><td>" + adminStatusBadge(u) + "</td><td>" + dayLabel(u.createdAt) + "</td>" +
      (withActions ? '<td><div class="row gap-2 end">' + (u.id === selfId ? "" : (u.status === "suspenso" ? '<button class="mini green" data-action="setUserStatus" data-id="' + u.id + '" data-status="ativo">Reativar</button>' : '<button class="mini amber" data-action="setUserStatus" data-id="' + u.id + '" data-status="suspenso">Suspender</button>') + '<button class="mini red" data-action="askDelete" data-id="' + u.id + '" aria-label="Excluir ' + esc(u.name) + '">' + icon("trash", 15) + "</button>") + "</div></td>" : "") + "</tr>").join("") + "</tbody></table></div>";
}
function adminOverview() {
  const a = adminStats(), n = a.users.length;
  const growth = lastMonths(9).map((m) => ({ label: m[1], total: a.users.filter((u) => monthKey(u.createdAt) <= m[0]).length }));
  const stats = [["Usuários ativos", a.users.filter((u) => u.status === "ativo").length, a.users.filter((u) => monthKey(u.createdAt) === a.month).length + " novos este mês"], ["Aulas concluídas", a.done.length, a.lessons.filter((l) => l.status === "agendada").length + " agendadas"], ["Receita mensal", brl(a.monthCommission), "Comissão de " + COMMISSION * 100 + "% sobre as aulas"], ["Taxa de conclusão", (a.done.length + a.cancelled.length ? ((a.done.length / (a.done.length + a.cancelled.length)) * 100).toFixed(1).replace(".", ",") : "100") + "%", a.cancelled.length + " cancelada(s)"]];
  const pend = [["Verificações de tutores", a.pendingTutors.length, "shield", "verificacoes"], ["Denúncias da comunidade", a.openReports.length, "message", "moderacao"], ["Pedidos de Socorro Acadêmico", db.all("sos").length, "community", "moderacao"]];
  const recent = a.users.slice().sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 5);
  return heading("CENTRAL DE OPERAÇÕES", "Visão geral da plataforma", "Dados em tempo real do banco local · " + n + " contas cadastradas.") +
    '<div class="grid cols-4 mt-6">' + stats.map((s) => '<div class="card-sm"><p class="small muted">' + s[0] + '</p><p class="stat-n mt-2">' + s[1] + '</p><p class="xs bold green-t mt-2">' + s[2] + "</p></div>").join("") + "</div>" +
    '<div class="dash-grid mt-5"><section class="card"><h2 class="h-sm">Crescimento da plataforma</h2><p class="small muted">Total de usuários cadastrados por mês</p>' + barChart(growth.map((g) => g.total), growth.map((g) => g.label), { tall: true, showValues: true }) + "</section>" +
    '<section class="card"><div class="between"><h2 class="h-sm">Pendências</h2>' + badge(pend.reduce((s, p) => s + p[1], 0) + " abertas", "red") + "</div>" + pend.map((p) => '<a class="pend" href="#/admin/' + p[3] + '"><span class="blue">' + icon(p[2]) + '</span><span class="grow small bold">' + p[0] + "</span><strong>" + p[1] + "</strong>" + icon("chevron", 15) + "</a>").join("") + "</section></div>" +
    '<section class="card flush mt-5"><div class="between pad"><h2 class="h-sm">Cadastros recentes</h2><a class="link small" href="#/admin/usuarios">Ver todos</a></div>' + usersTable(recent, false) + "</section>";
}
function filteredUsers() {
  const q = (S.userQ || "").toLowerCase();
  return db.all("users").filter((u) => (!S.userRole || u.role === S.userRole) && [u.name, u.email, u.institution].join(" ").toLowerCase().indexOf(q) >= 0);
}
function usersTableBlock() {
  const rows = filteredUsers();
  return usersTable(rows, true, me().id) + (rows.length ? "" : '<p class="center small muted pad">Nenhum usuário encontrado.</p>');
}
function adminUsers() {
  return '<div class="between wrap gap-4">' + heading("USUÁRIOS", "Gerenciar usuários", db.all("users").length + " contas cadastradas.") + btn(icon("plus", 16) + " Novo usuário", { action: "newUser" }) + "</div>" +
    '<div class="row wrap gap-3 mt-5"><input class="input grow" data-input="userQ" aria-label="Buscar usuário" placeholder="Buscar por nome, e-mail ou instituição" value="' + esc(S.userQ || "") + '"><select class="input sort" aria-label="Filtrar por perfil" data-input="userRole"><option value="">Todos os perfis</option><option value="student"' + (S.userRole === "student" ? " selected" : "") + '>Estudantes</option><option value="tutor"' + (S.userRole === "tutor" ? " selected" : "") + '>Tutores</option><option value="admin"' + (S.userRole === "admin" ? " selected" : "") + '>Administradores</option></select></div>' +
    '<section class="card flush mt-5" id="users-block">' + usersTableBlock() + "</section>";
}
inputs.userQ = (el) => { S.userQ = el.value; $("#users-block").innerHTML = usersTableBlock(); };
inputs.userRole = (el) => { S.userRole = el.value; $("#users-block").innerHTML = usersTableBlock(); };

function setUserStatus(u, status, msg) {
  db.update("users", u.id, Object.assign({ status: status }, u.role === "tutor" ? { verified: status === "ativo" } : {})); toast(msg); render();
}
actions.setUserStatus = (el) => {
  const u = db.get("users", el.dataset.id), st = el.dataset.status;
  setUserStatus(u, st, u.name + (st === "ativo" ? " reativado(a)." : " suspenso(a)."));
};
actions.askDelete = (el) => {
  const id = el.dataset.id;
  showModal(() => { const u = db.get("users", id); return { title: "Excluir usuário", body: '<p class="small muted lh">Excluir <strong>' + esc(u.name) + '</strong> remove a conta permanentemente. Aulas e mensagens ligadas a ela permanecem no histórico.</p><div class="row gap-2 mt-5">' + btn("Cancelar", { variant: "secondary", action: "closeModal", cls: "grow" }) + btn("Excluir", { variant: "danger", action: "confirmDelete", data: { id: id }, cls: "grow" }) + "</div>" }; });
};
actions.confirmDelete = (el) => { db.remove("users", el.dataset.id); closeModal(); toast("Usuário excluído."); render(); };

actions.newUser = () => showModal(() => ({ title: "Novo usuário", body: '<form class="stack" data-form="newUser"><label class="field">Nome completo<input class="input" name="name" required autofocus></label><label class="field">E-mail<input class="input" type="email" name="email" required></label><label class="field">Senha inicial<input class="input" type="password" name="password" required></label><label class="field">Perfil<select class="input" name="role"><option value="student">Estudante</option><option value="tutor">Tutor</option><option value="admin">Administrador</option></select></label><p id="nu-error" class="notice red hidden"></p>' + btn("Criar usuário", { type: "submit", cls: "w-full" }) + "</form>" }));
forms.newUser = (f) => {
  const email = f.email.value.trim().toLowerCase(), role = f.role.value;
  if (f.password.value.length < 6) { showError("nu-error", "A senha precisa ter pelo menos 6 caracteres."); return; }
  if (db.all("users").some((u) => u.email.toLowerCase() === email)) { showError("nu-error", "Já existe uma conta com esse e-mail."); return; }
  const base = { role: role, name: f.name.value.trim(), email: email, password: f.password.value, phone: "", city: "Aracaju, SE", institution: "", course: "", bio: "", status: "ativo", createdAt: todayISO(), tone: "slate" };
  const extra = role === "tutor" ? { headline: "Novo tutor", subjects: [], levels: ["Graduação"], price: 40, rating: 0, reviews: 0, online: true, verified: true, lessonsGiven: 0, pixKey: "", testimonials: [], availability: { days: ["Seg", "Ter", "Qua", "Qui", "Sex"], start: "08:00", end: "18:00" } }
    : role === "student" ? { weeklyGoal: 5, streak: 0, progress: {}, studyMinutes: [0, 0, 0, 0, 0, 0, 0], favorites: [] } : { jobTitle: "Administrador" };
  db.insert("users", Object.assign(base, extra)); closeModal(); toast("Usuário criado."); render();
};

function adminVerifications() {
  const a = adminStats(), verified = a.users.filter((u) => u.role === "tutor" && u.verified);
  return heading("VERIFICAÇÕES", "Aprovação de tutores", "Revise os cadastros antes de liberar o perfil na busca.") +
    '<section class="card mt-6"><h2 class="h-sm">Aguardando análise (' + a.pendingTutors.length + ")</h2>" + (a.pendingTutors.length ? "" : '<p class="notice mt-5">Nenhum tutor aguardando verificação.</p>') +
    a.pendingTutors.map((t) => '<div class="list-row row wrap gap-4">' + avatar(t.name, t.tone, "sm") + '<div class="grow"><p class="bold">' + esc(t.name) + '</p><p class="xs muted">' + esc(t.institution) + " · " + esc(t.course || "formação não informada") + " · " + esc((t.subjects || []).join(", ") || "sem disciplinas") + '</p><p class="xs muted">' + esc(t.email) + '</p></div><div class="row gap-2">' + btn("Aprovar", { action: "setTutorStatus", data: { id: t.id, status: "ativo" } }) + btn("Recusar", { variant: "secondary", action: "setTutorStatus", data: { id: t.id, status: "suspenso" } }) + "</div></div>").join("") + "</section>" +
    '<section class="card mt-5"><h2 class="h-sm">Tutores verificados</h2>' + verified.map((t) => '<div class="list-row row gap-3">' + avatar(t.name, t.tone, "sm") + '<div class="grow"><p class="small bold">' + esc(t.name) + '</p><p class="xs muted">' + esc(t.institution) + "</p></div>" + badge("Verificado", "green") + '<button class="link-btn muted xs" data-action="setTutorStatus" data-id="' + t.id + '" data-status="em_analise">Revogar</button></div>').join("") + "</section>";
}
actions.setTutorStatus = (el) => {
  const t = db.get("users", el.dataset.id), st = el.dataset.status;
  setUserStatus(t, st, st === "ativo" ? t.name + " aprovado(a) e verificado(a)." : st === "suspenso" ? "Cadastro de " + t.name + " recusado." : t.name + " voltou para análise.");
};

function adminFinance() {
  const a = adminStats(), wd = db.all("withdrawals").reduce((s, w) => s + w.amount, 0);
  const rows = a.done.slice().sort((x, y) => y.date.localeCompare(x.date)).slice(0, 10);
  return heading("FINANCEIRO", "Receita e repasses", "Valores calculados a partir das aulas concluídas.") +
    '<div class="grid cols-4 mt-6">' + [["Volume bruto", brl(a.gross)], ["Receita (comissão)", brl(a.gross * COMMISSION)], ["Receita do mês", brl(a.monthCommission)], ["Sacado por tutores", brl(wd)]].map((x) => '<div class="card-sm"><p class="small muted">' + x[0] + '</p><p class="stat-n mt-2">' + x[1] + "</p></div>").join("") + "</div>" +
    '<section class="card flush mt-5"><h2 class="h-sm pad">Últimas aulas concluídas</h2><div class="table-wrap"><table><thead><tr><th>Data</th><th>Tutor</th><th>Aluno</th><th>Valor</th><th>Comissão</th></tr></thead><tbody>' +
    rows.map((l) => "<tr><td>" + dayLabel(l.date) + '</td><td class="bold">' + esc(userById(l.tutorId).name) + "</td><td>" + esc(userById(l.studentId).name) + "</td><td>" + brl(l.price) + '</td><td class="green-t">' + brl(l.price * COMMISSION) + "</td></tr>").join("") + "</tbody></table></div></section>";
}
function adminModeration() {
  const reports = db.all("reports"), open = reports.filter((r) => r.status === "aberta"), sos = db.all("sos"), contacts = db.all("contacts");
  return heading("MODERAÇÃO", "Comunidade e atendimento", "Denúncias, pedidos de socorro e mensagens de contato.") +
    '<section class="card mt-6"><div class="between"><h2 class="h-sm">Denúncias</h2>' + badge(open.length + " aberta(s)", open.length ? "red" : "green") + "</div>" + (reports.length ? "" : '<p class="small muted mt-5">Nenhuma denúncia.</p>') +
    reports.slice().sort((a, b) => b.at.localeCompare(a.at)).map((r) => '<div class="list-row row wrap gap-3"><div class="grow"><p class="small bold">' + esc(r.target) + '</p><p class="xs muted">' + esc(r.reason) + " · por " + esc(r.reporter) + " · " + timeAgo(r.at) + "</p></div>" +
      (r.status === "aberta" ? '<div class="row gap-2">' + btn("Manter", { variant: "secondary", action: "resolveReport", data: { id: r.id, status: "resolvida" } }) + btn("Remover", { variant: "danger", action: "resolveReport", data: { id: r.id, status: "removida" } }) + "</div>" : badge(r.status === "removida" ? "Removido" : "Resolvida", r.status === "removida" ? "red" : "green")) + "</div>").join("") + "</section>" +
    '<div class="two-col mt-5"><section class="card"><h2 class="h-sm">Socorro Acadêmico (' + sos.length + ")</h2>" + (sos.length ? "" : '<p class="small muted mt-5">Nenhum pedido ainda.</p>') + sos.slice().reverse().map((s) => '<div class="list-row"><p class="small bold">' + esc(s.subject) + '</p><p class="xs muted">' + esc(s.course) + " · " + timeAgo(s.at) + '</p><p class="small mt-1">' + esc(s.text) + "</p></div>").join("") + "</section>" +
    '<section class="card"><h2 class="h-sm">Mensagens de contato (' + contacts.length + ")</h2>" + (contacts.length ? "" : '<p class="small muted mt-5">Nenhuma mensagem ainda.</p>') + contacts.slice().reverse().map((c) => '<div class="list-row"><p class="small bold">' + esc(c.name) + ' <span class="normal muted">· ' + esc(c.email) + '</span></p><p class="small mt-1">' + esc(c.text) + '</p><button class="link-btn muted xs mt-2" data-action="archiveContact" data-id="' + c.id + '">Arquivar</button></div>').join("") + "</section></div>";
}
actions.resolveReport = (el) => { db.update("reports", el.dataset.id, { status: el.dataset.status }); toast(el.dataset.status === "removida" ? "Conteúdo removido." : "Denúncia resolvida sem remoção."); render(); };
actions.archiveContact = (el) => { db.remove("contacts", el.dataset.id); render(); };

function adminDatabase() {
  const snap = db.snapshot();
  return heading("BANCO DE DADOS", "Dados da plataforma", "Banco local persistido no navegador (localStorage). Exporte um backup ou restaure os dados de demonstração.") +
    '<div class="grid cols-4 mt-6">' + TABLES.map((k) => '<div class="card-sm"><p class="small muted">' + TABLE_LABELS[k] + '</p><p class="stat-n">' + snap[k].length + '</p><p class="xs muted">tabela “' + k + "”</p></div>").join("") + "</div>" +
    '<div class="row wrap gap-3 mt-5">' + btn("Exportar JSON", { action: "exportDb" }) + btn("Restaurar dados de demonstração", { variant: "danger", action: "askReset" }) + "</div>";
}
actions.exportDb = () => { downloadText("aprender-backup-" + todayISO() + ".json", JSON.stringify(db.snapshot(), null, 2), "application/json"); toast("Backup exportado."); };
actions.askReset = () => showModal(() => ({ title: "Restaurar dados de demonstração", body: '<p class="small muted lh">Isso apaga todos os dados atuais (contas criadas, aulas, mensagens...) e volta ao estado inicial. Sua sessão será encerrada.</p><div class="row gap-2 mt-5">' + btn("Cancelar", { variant: "secondary", action: "closeModal", cls: "grow" }) + btn("Restaurar", { variant: "danger", action: "confirmReset", cls: "grow" }) + "</div>" }));
actions.confirmReset = () => { db.reset(); logout(); closeModal(); toast("Dados restaurados."); navigate("/entrar"); };
