/* Painel do estudante */

/* ----- Dados do Supabase ----- */
function mapActivity(r) {
  return Object.assign({}, r, { studentId: r.student_id, done: !!r.done, due: r.due || r.due_date || r.date || todayISO() });
}
async function fetchStudentData() {
  const u = me();
  const [ls, acts] = await Promise.all([
    supabaseClient.from("lessons").select("*").eq("student_id", u.id),
    supabaseClient.from("activities").select("*").eq("student_id", u.id),
  ]);
  const lessons = (must(ls) || []).map(mapLesson);
  let activities = [];
  if (acts.error) console.error("Erro ao carregar atividades:", acts.error);
  else activities = (acts.data || []).map(mapActivity);
  await loadProfiles(lessons.map((l) => l.tutorId));
  return { lessons: lessons, activities: activities };
}
function studentData() { return need("student", fetchStudentData, { lessons: [], activities: [] }); }
function findLesson(id) { const d = DATA.student; return d ? d.lessons.find((l) => l.id === id) : null; }
function findActivity(id) { const d = DATA.student; return d ? d.activities.find((a) => a.id === id) : null; }
function studentMsgs() {
  if (S.com === undefined) S.com = route().query.get("com");
  return need("messages", () => fetchMyMessages(S.com ? [S.com] : []), []);
}

function pageStudent(section) {
  const u = guard("student");
  if (!u) return null;
  let inner;
  if (section === "perfil") inner = profileHtml();
  else if (section === "mensagens") inner = studentMsgs() === undefined ? loadingBlock() : studentMessages(u);
  else if (studentData() === undefined) inner = loadingBlock();
  else if (section === "aulas") inner = studentLessons(u);
  else if (section === "progresso") inner = studentProgress(u);
  else inner = studentOverview(u);
  return dashShell("student", section, inner);
}
function myLessons() { return (DATA.student && DATA.student.lessons) || []; }

function studentOverview(u) {
  const mine = myLessons(), upcoming = mine.filter((l) => l.status === "agendada").sort(lessonOrder);
  const next = upcoming[0], goal = u.weeklyGoal || 5, weekAgo = toISO(addDays(new Date(), -7));
  const done = mine.filter((l) => l.status === "concluida" && l.date >= weekAgo).length;
  const progress = u.progress || {}, favs = u.favorites || [];
  const acts = DATA.student.activities;
  const rec = (activeTutors() || []).filter((x) => !mine.some((l) => l.tutorId === x.id)).sort((a, b) => b.rating - a.rating)[0];
  const colors = ["blue", "violet", "emerald"];
  const avg = Object.keys(progress).length;
  return '<div class="between wrap gap-4">' + heading(longDate(), "Olá, " + esc(firstName(u.name)) + ". Vamos avançar?", done >= goal ? "Meta semanal cumprida. Parabéns!" : "Faltam " + (goal - done) + " aula(s) para concluir sua meta semanal.") + btn(icon("search", 17) + " Encontrar tutor", { to: "/buscar" }) + "</div>" +
    '<div class="dash-grid mt-6"><div class="stack">' +
    '<section class="next-card">' + (next
      ? '<div class="between"><div><p class="small light-70">Próxima aula</p><h2 class="h-xl">' + esc(next.subject) + " com " + esc(firstName(userById(next.tutorId).name)) + '</h2></div><span class="glass">' + icon("calendar") + '</span></div><div class="row wrap gap-5 mt-5 small"><span>' + dayLabel(next.date) + " · " + next.time + "–" + addHour(next.time) + "</span><span>" + esc((next.modality.split("·")[1] || "Online").trim()) + "</span>" + btn("Ver detalhes da aula", { variant: "yellow", action: "openClass", data: { id: next.id }, cls: "ml-auto" }) + "</div>"
      : '<div class="between wrap gap-4"><div><p class="small light-70">Próxima aula</p><h2 class="h-xl">Nenhuma aula agendada</h2></div>' + btn("Agendar agora", { to: "/buscar", variant: "yellow" }) + "</div>") + "</section>" +
    '<a href="#/aluno/progresso" class="card block hoverable"><div class="between"><h2 class="h-sm">Seu progresso</h2><span class="blue small bold">Ver relatório</span></div><div class="stack mt-5">' + (avg ? "" : '<p class="small muted">Conclua atividades para acompanhar sua evolução.</p>') +
    Object.keys(progress).map((k, i) => '<div><div class="between small mb-2"><span class="bold">' + esc(k) + '</span><span class="muted">' + progress[k] + '%</span></div><div class="track"><div class="fill ' + colors[i % 3] + '" style="width:' + progress[k] + '%"></div></div></div>').join("") + "</div></a>" +
    '<section class="card"><div class="between"><h2 class="h-sm">Atividades pendentes</h2><span class="xs muted bold">' + acts.filter((a) => !a.done).length + " abertas</span></div>" + (acts.length ? "" : '<p class="small muted mt-4">Nenhuma atividade por enquanto.</p>') +
    acts.map((a) => '<button class="list-row act-row" data-action="openActivity" data-id="' + a.id + '"><span class="checkbox' + (a.done ? " done" : "") + '">' + (a.done ? icon("check", 13) : "") + '</span><div class="grow"><p class="small bold' + (a.done ? " strike" : "") + '">' + esc(a.title) + '</p><p class="xs muted">' + esc(a.subject) + " · " + dayLabel(a.due).toLowerCase() + "</p></div>" + icon("chevron", 16) + "</button>").join("") + "</section></div>" +
    '<div class="stack"><a href="#/aluno/progresso" class="card block hoverable"><h2 class="h-sm">Meta da semana</h2><div class="row gap-5 mt-5"><div class="ring" style="background:conic-gradient(#2563eb ' + Math.min(100, (done / goal) * 100) + '%, #e2e8f0 0)"><span>' + done + "/" + goal + '</span></div><div><p class="bold">' + (done >= goal ? "Meta batida!" : "Você está quase lá") + '</p><p class="small muted mt-1">' + upcoming.length + ' aula(s) agendada(s)</p><p class="xs bold amber-t mt-3">' + icon("spark", 15) + " " + (u.streak || 0) + " dias de sequência</p></div></div></a>" +
    (rec ? '<section class="card"><div class="between"><h2 class="h-sm">Recomendado para você</h2><button class="star-btn' + (favs.indexOf(rec.id) >= 0 ? " on" : "") + '" data-action="toggleFav" data-id="' + rec.id + '" aria-label="Favoritar tutor" aria-pressed="' + (favs.indexOf(rec.id) >= 0) + '">★</button></div><div class="row gap-3 mt-5">' + avatar(rec.name, rec.tone) + "<div><p class=\"bold\">" + esc(rec.name) + '</p><p class="xs muted">' + esc((rec.subjects || [])[0]) + " · " + Number(rec.rating).toFixed(1) + '</p><a class="link xs mt-2" href="#/tutor/' + rec.id + '">Ver perfil</a></div></div></section>' : "") +
    '<button class="card amber-card" data-action="openReport"><span class="amber-ic">' + icon("spark") + '</span><h2 class="bold mt-4">Conquista desbloqueada</h2><p class="small mt-1">Você estudou por ' + (u.streak || 0) + " dias seguidos. Veja suas conquistas.</p></button></div></div>";
}
function studentLessons(u) {
  const mine = myLessons(), upcoming = mine.filter((l) => l.status === "agendada").sort(lessonOrder), history = mine.filter((l) => l.status !== "agendada").sort((a, b) => lessonOrder(b, a));
  return '<div class="between wrap gap-4">' + heading("MINHAS AULAS", "Sua agenda de aprendizado", "Acompanhe próximos encontros e reveja seu histórico.") + btn(icon("search", 17) + " Agendar nova aula", { to: "/buscar" }) + "</div>" +
    '<div class="two-col mt-6"><section class="card"><h2 class="h-sm">Próximas aulas</h2>' + (upcoming.length ? "" : '<p class="notice mt-5">Você não tem aulas agendadas. <a class="link" href="#/buscar">Encontre um tutor</a>.</p>') +
    upcoming.map((l, i) => '<button class="list-row lesson-row" data-action="openClass" data-id="' + l.id + '"><span class="side-bar' + (i === 0 ? " on" : "") + '"></span><div class="grow"><p class="xs bold blue">' + lessonWhen(l) + '</p><p class="bold mt-1">' + esc(l.subject) + '</p><p class="xs muted">com ' + esc(userById(l.tutorId).name) + "</p></div>" + badge("Confirmada", "green") + icon("chevron", 16) + "</button>").join("") + "</section>" +
    '<section class="card"><h2 class="h-sm">Histórico</h2>' + (history.length ? "" : '<p class="small muted mt-5">Seu histórico aparece aqui.</p>') +
    history.slice(0, 8).map((l) => '<div class="list-row"><div class="between gap-2"><div><p class="small bold">' + esc(l.subject) + '</p><p class="xs muted">' + dayLabel(l.date) + " · " + esc(userById(l.tutorId).name) + "</p></div>" +
      (l.status === "cancelada" ? badge("Cancelada", "red") : l.rated ? badge("Avaliada", "green") : '<button class="link-btn xs" data-action="openRate" data-id="' + l.id + '">Avaliar</button>') + "</div></div>").join("") + "</section></div>";
}
function studentProgress(u) {
  const mine = myLessons(), mins = u.studyMinutes || [0, 0, 0, 0, 0, 0, 0], total = mins.reduce((a, b) => a + b, 0), prog = u.progress || {};
  const ach = [["spark", "Foco total", (u.streak || 0) + " dias seguidos"], ["star", "Primeira meta", mine.filter((l) => l.status === "concluida").length + " aulas concluídas"], ["book", "Explorador", Object.keys(prog).length + " disciplinas ativas"]];
  return '<div class="between wrap gap-4">' + heading("PROGRESSO", "Sua evolução, de um jeito claro", "Relatórios ajudam você a reconhecer avanços e ajustar o foco.") + btn(icon("chart", 17) + " Ver relatório completo", { variant: "secondary", action: "openReport" }) + "</div>" +
    '<div class="grid cols-3 mt-6">' + [[(u.streak || 0) + " dias", "Sequência atual"], [Math.floor(total / 60) + "h " + pad2(total % 60) + "min", "Estudado na semana"], [String(mine.filter((l) => l.status === "concluida").length), "Aulas concluídas"]].map((x) => '<div class="card-sm"><p class="stat-n big">' + x[0] + '</p><p class="small muted bold mt-2">' + x[1] + "</p></div>").join("") + "</div>" +
    '<div class="two-col mt-5"><section class="card"><h2 class="h-sm">Ritmo de estudos</h2><p class="small muted">Minutos por dia nesta semana</p>' + barChart(mins, ["S", "T", "Q", "Q", "S", "S", "D"], { tall: true }) + "</section>" +
    '<section class="card"><h2 class="h-sm">Conquistas</h2>' + ach.map((a) => '<button class="list-row ach" data-action="achievement" data-name="' + a[1] + '"><span class="amber-ic sm">' + icon(a[0]) + '</span><span><strong class="small">' + a[1] + '</strong><span class="block xs muted">' + a[2] + "</span></span></button>").join("") + "</section></div>";
}

/* ----- Mensagens ----- */
function chatPartners(u) {
  const ids = [], msgs = DATA.messages || [];
  msgs.forEach((m) => { const o = m.fromId === u.id ? m.toId : m.toId === u.id ? m.fromId : null; if (o && ids.indexOf(o) < 0) ids.push(o); });
  if (S.com && ids.indexOf(S.com) < 0) ids.push(S.com);
  const last = (id) => msgs.filter((m) => (m.fromId === id && m.toId === u.id) || (m.fromId === u.id && m.toId === id)).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")))[0];
  const q = (S.chatSearch || "").toLowerCase();
  return ids.map(userById).filter((p) => p && p.name.toLowerCase().indexOf(q) >= 0).sort((a, b) => String((last(b.id) || {}).at || "").localeCompare(String((last(a.id) || {}).at || ""))).map((p) => ({ user: p, last: last(p.id) }));
}
function chatListHtml(u) {
  const list = chatPartners(u);
  if (!list.length) return '<p class="small muted mt-4">Nenhuma conversa ainda. Abra o perfil de um tutor e clique em “Enviar mensagem”.</p>';
  return list.map((p) => {
    const unread = (DATA.messages || []).filter((m) => m.fromId === p.user.id && m.toId === u.id && !m.read).length;
    return '<button class="chat-item' + (S.chatCur === p.user.id ? " on" : "") + '" data-action="openChat" data-id="' + p.user.id + '">' + avatar(p.user.name, p.user.tone, "sm") + '<div class="grow min0"><p class="small bold ellipsis">' + esc(p.user.name) + '</p><p class="xs muted ellipsis">' + esc(p.last ? p.last.text : "Nova conversa") + "</p></div>" + (unread ? '<span class="count">' + unread + "</span>" : "") + "</button>";
  }).join("");
}
function studentMessages(u) {
  if (S.com === undefined) S.com = route().query.get("com");
  const partners = chatPartners(u);
  S.chatCur = S.chat || S.com || (partners[0] && partners[0].user.id) || null;
  const cur = S.chatCur ? userById(S.chatCur) : null;
  let pane = '<div class="chat-empty">Selecione uma conversa.</div>';
  if (cur) {
    const msgs = DATA.messages || [];
    markThreadRead(msgs, cur.id);
    const thread = msgs.filter((m) => (m.fromId === cur.id && m.toId === u.id) || (m.fromId === u.id && m.toId === cur.id));
    pane = '<div class="chat-head">' + avatar(cur.name, cur.tone, "sm") + '<div><p class="small bold">' + esc(cur.name) + '</p><p class="xs ' + (cur.online ? "green-t" : "muted") + '">' + (cur.online ? "Online agora" : "Offline") + '</p></div><a class="icon-btn ml-auto" href="#/tutor/' + cur.id + '" aria-label="Ver perfil e agendar">' + icon("calendar", 18) + "</a></div>" +
      '<div class="thread" id="thread">' + (thread.length ? "" : '<p class="center small muted">Diga olá para começar a conversa.</p>') + thread.map((m) => '<div class="bubble ' + (m.fromId === u.id ? "me" : "them") + '">' + esc(m.text) + "<small>" + timeAgo(m.at) + "</small></div>").join("") + "</div>" +
      '<form class="chat-form" data-form="sendMsg"><input class="input plain" name="text" aria-label="Mensagem" placeholder="Escreva uma mensagem..." autocomplete="off" autofocus>' + btn(icon("arrow", 17), { type: "submit" }) + "</form>";
  }
  return heading("MENSAGENS", "Converse com seus tutores", "Tire dúvidas e combine detalhes das próximas aulas.") +
    '<div class="chat mt-6"><aside class="chat-side"><input class="input plain" data-input="chatSearch" aria-label="Buscar conversa" placeholder="Buscar conversa" value="' + esc(S.chatSearch || "") + '"><div id="chat-list">' + chatListHtml(u) + '</div></aside><section class="chat-main">' + pane + "</section></div>";
}
inputs.chatSearch = (el) => { S.chatSearch = el.value; $("#chat-list").innerHTML = chatListHtml(me()); };
actions.openChat = (el) => { S.chat = el.dataset.id; render(); };
forms.sendMsg = async (f) => {
  const text = f.text.value.trim();
  if (!text || !S.chatCur) return;
  const { error } = await sendMessage(S.chatCur, text);
  if (error) { toast("Não foi possível enviar a mensagem: " + error.message); return; }
  await refresh("messages");
};

/* ----- Ações e modais ----- */
actions.toggleFav = async (el) => {
  const u = me(), favs = u.favorites || [], id = el.dataset.id;
  const r = await updateProfile({ favorites: favs.indexOf(id) >= 0 ? favs.filter((f) => f !== id) : favs.concat([id]) });
  if (!r.ok) { toast("Não foi possível atualizar seus favoritos."); return; }
  render();
};
actions.achievement = (el) => toast(el.dataset.name + ": conquista adicionada ao seu perfil.");

function classModal(id) {
  return function () {
    const l = findLesson(id);
    if (!l) return null;
    const t = userById(l.tutorId);
    return { title: "Detalhes da aula", body: '<div class="info-blue"><p class="xs bold blue upper">' + lessonWhen(l) + '</p><h3 class="h-md mt-2">' + esc(l.subject) + " com " + esc(t.name) + '</h3><p class="small muted mt-1">' + esc(l.modality) + "</p></div>" +
      (l.status === "agendada"
        ? btn("Entrar na sala", { action: "joinRoom", cls: "w-full mt-5" }) + '<div class="grid cols-2 gap-2 mt-2">' + btn("Reagendar", { variant: "secondary", action: "openReschedule", data: { id: l.id } }) + btn("Cancelar aula", { variant: "ghost", action: "cancelLesson", data: { id: l.id } }) + '</div><a class="link center-block small mt-3" href="#/aluno/mensagens?com=' + t.id + '">Enviar mensagem ao tutor</a>'
        : '<p class="small muted mt-4">Esta aula está ' + (l.status === "concluida" ? "concluída" : "cancelada") + ".</p>") };
  };
}
actions.openClass = (el) => showModal(classModal(el.dataset.id));
actions.cancelLesson = async (el) => {
  if (S.saving) return;
  S.saving = true;
  try {
    const { error } = await supabaseClient.from("lessons").update({ status: "cancelada" }).eq("id", el.dataset.id).eq("student_id", me().id);
    if (error) { console.error("Erro ao cancelar aula:", error); toast("Não foi possível cancelar a aula: " + error.message); return; }
    closeModal(); toast("Aula cancelada.");
    await refresh("student");
  } finally { S.saving = false; }
};
function rescheduleModal(l) {
  return () => ({ title: "Reagendar aula", body: slotPicker(userById(l.tutorId), l.id) + btn("Confirmar novo horário", { action: "confirmReschedule", data: { id: l.id }, cls: "w-full mt-5", disabled: !S.slot || S.saving }) });
}
actions.openReschedule = async (el) => {
  const l = findLesson(el.dataset.id);
  if (!l) return;
  S.slot = null; S.slotTutor = l.tutorId; S.slotIgnore = l.id; S.slotLessons = [];
  try { S.slotLessons = await fetchBusyLessons(l.tutorId); } catch (err) { console.error("Erro ao carregar horários ocupados:", err); }
  showModal(rescheduleModal(l));
};
actions.confirmReschedule = async (el) => {
  if (!S.slot || S.saving) return;
  const l = findLesson(el.dataset.id);
  if (!l) return;
  S.saving = true; refreshModal();
  try {
    // Confere de novo no banco se o horário continua livre
    S.slotLessons = await fetchBusyLessons(l.tutorId);
    if (S.slotLessons.some((x) => x.id !== l.id && x.date === S.slot.date && x.time === S.slot.time)) {
      toast("Esse horário acabou de ser reservado. Escolha outro."); S.slot = null; return;
    }
    const { error } = await supabaseClient.from("lessons").update({ date: S.slot.date, time: S.slot.time }).eq("id", l.id).eq("student_id", me().id);
    if (error) { console.error("Erro ao reagendar aula:", error); toast("Não foi possível reagendar: " + error.message); return; }
    closeModal(); toast("Aula reagendada.");
    await refresh("student");
  } finally { S.saving = false; refreshModal(); }
};

actions.openRate = (el) => {
  const id = el.dataset.id; S.stars = 5;
  const l = findLesson(id);
  if (!l) return;
  showModal(() => ({ title: "Avaliar aula", body: '<p class="small muted">' + esc(l.subject) + " · " + dayLabel(l.date) + '</p><div class="stars-in mt-4">' + [1, 2, 3, 4, 5].map((n) => '<button type="button" class="' + (n <= S.stars ? "on" : "") + '" data-action="setStars" data-n="' + n + '" aria-label="' + n + ' estrelas">★</button>').join("") + '</div><form data-form="rate" data-id="' + id + '"><textarea class="input mt-4" name="text" rows="3" placeholder="Conte como foi (opcional)"></textarea>' + btn("Enviar avaliação", { type: "submit", cls: "w-full mt-4" }) + "</form>" }));
};
actions.setStars = (el) => { S.stars = Number(el.dataset.n); $$(".stars-in button").forEach((b) => b.classList.toggle("on", Number(b.dataset.n) <= S.stars)); };
/* A nota do tutor (rating/reviews/testimonials) é protegida pelo trigger
   profiles_protect; por isso a avaliação passa pela função RPC
   submit_lesson_review (SECURITY DEFINER), que também marca a aula como avaliada. */
forms.rate = async (f) => {
  const l = findLesson(f.dataset.id), text = f.text.value.trim();
  if (!l) return;
  const { error } = await supabaseClient.rpc("submit_lesson_review", { p_lesson_id: l.id, p_stars: S.stars, p_text: text || null });
  if (error && error.code === "PGRST202") {
    // A função ainda não foi criada no banco: registra só que a aula foi avaliada
    console.warn("RPC submit_lesson_review não existe; a nota do tutor não foi recalculada. Veja supabase/submit_lesson_review.sql.");
    const upd = await supabaseClient.from("lessons").update({ rated: true }).eq("id", l.id).eq("student_id", me().id);
    if (upd.error) { console.error("Erro ao avaliar aula:", upd.error); toast("Não foi possível enviar a avaliação: " + upd.error.message); return; }
  } else if (error) {
    console.error("Erro ao avaliar aula:", error); toast("Não foi possível enviar a avaliação: " + error.message); return;
  }
  closeModal(); toast("Avaliação enviada. Obrigado!");
  await refresh("student");
};

actions.openActivity = (el) => {
  const id = el.dataset.id;
  showModal(() => {
    const a = findActivity(id);
    if (!a) return null;
    return { title: "Atividade", body: '<p class="xs bold blue upper">' + esc(a.subject) + '</p><h3 class="h-md mt-2">' + esc(a.title) + '</h3><p class="small muted lh mt-3">Resolva os exercícios propostos pelo tutor. Entrega prevista: ' + dayLabel(a.due).toLowerCase() + '. Ao concluir, marque abaixo para atualizar sua meta.</p><div class="info-box mt-4 bold small">' + icon("book") + " Material da atividade · PDF demonstrativo</div>" + btn(a.done ? "Já concluída" : "Marcar como concluída", { action: "completeActivity", data: { id: id }, cls: "w-full mt-5", disabled: a.done || S.saving }) };
  });
};
actions.completeActivity = async (el) => {
  const u = me(), a = findActivity(el.dataset.id);
  if (!a || a.done || S.saving) return;
  S.saving = true;
  try {
    const { error } = await supabaseClient.from("activities").update({ done: true }).eq("id", a.id).eq("student_id", u.id);
    if (error) { console.error("Erro ao concluir atividade:", error); toast("Não foi possível concluir a atividade: " + error.message); return; }
    const mins = (u.studyMinutes || [0, 0, 0, 0, 0, 0, 0]).slice(), idx = (new Date().getDay() + 6) % 7;
    mins[idx] += 30;
    const prog = Object.assign({}, u.progress); prog[a.subject] = Math.min(100, (prog[a.subject] || 0) + 4);
    const r = await updateProfile({ progress: prog, studyMinutes: mins });
    if (!r.ok) console.error("Atividade concluída, mas o progresso não foi salvo:", r.error);
    closeModal(); toast("Atividade concluída. Seu progresso foi atualizado!");
    await refresh("student");
  } finally { S.saving = false; }
};
function reportText(u) {
  const prog = u.progress || {};
  return "Relatório de " + u.name + "\n\n" + Object.keys(prog).map((k) => k + ": " + prog[k] + "%").join("\n") + "\nSequência: " + (u.streak || 0) + " dias\n";
}
actions.openReport = () => showModal(() => {
  const u = me(), prog = u.progress || {}, keys = Object.keys(prog), avg = keys.length ? Math.round(keys.reduce((s, k) => s + prog[k], 0) / keys.length) : 0;
  return { title: "Relatório de evolução", body: '<div class="info-blue row gap-5"><div class="ring sm-ring"><span>' + avg + '%</span></div><div><p class="bold">Evolução média</p><p class="small muted mt-1">' + (u.streak || 0) + ' dias de sequência</p></div></div><div class="stack-s mt-5">' + keys.map((k) => '<p class="small row gap-2"><span class="green-t">' + icon("check", 17) + "</span>" + esc(k) + ": " + prog[k] + "% de domínio</p>").join("") + "</div>" + btn("Baixar relatório", { action: "downloadReport", cls: "w-full mt-5" }) };
});
actions.downloadReport = () => { downloadText("relatorio-aprender.txt", reportText(me())); toast("Relatório baixado."); closeModal(); };
