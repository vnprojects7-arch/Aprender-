/* Painel do tutor */
const earn = (l) => Math.round(l.price * (1 - COMMISSION) * 100) / 100;
const DAYS_ORDER = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

/* ----- Dados (Supabase) ----- */
function mapRequest(r) {
  return { id: r.id, studentId: r.student_id, tutorId: r.tutor_id, subject: r.subject || "", perWeek: r.per_week || 1, status: r.status };
}
function mapWithdrawal(w) {
  return { id: w.id, tutorId: w.tutor_id, amount: Number(w.amount) || 0, at: w.created_at || new Date().toISOString() };
}
async function fetchTutorPanel() {
  const u = me();
  const [ls, wd, rq] = await Promise.all([
    supabaseClient.from("lessons").select("*").eq("tutor_id", u.id),
    supabaseClient.from("withdrawals").select("*").eq("tutor_id", u.id),
    supabaseClient.from("requests").select("*").eq("tutor_id", u.id).eq("status", "pendente"),
  ]);
  const lessons = (must(ls) || []).map(mapLesson), withdrawals = (must(wd) || []).map(mapWithdrawal);
  let requests = [];
  if (rq.error) console.error("Erro ao carregar solicitações:", rq.error);
  else requests = (rq.data || []).map(mapRequest);
  await loadProfiles(lessons.map((l) => l.studentId).concat(requests.map((r) => r.studentId)));
  return { lessons: lessons, withdrawals: withdrawals, requests: requests };
}
function tutorPanel() { return need("tutor", fetchTutorPanel, { lessons: [], withdrawals: [], requests: [] }); }
function tutorMsgs() { return need("messages", () => fetchMyMessages(), []); }
function findTLesson(id) { const p = DATA.tutor; return p ? p.lessons.find((l) => l.id === id) : null; }
/* Espera um dado carregar (para ações que abrem modais) */
async function ensureData(key, loader, fallback) {
  if (need(key, loader, fallback) === undefined && LOADING[key]) await LOADING[key];
  return DATA[key];
}

function tutorData(u) {
  const p = DATA.tutor || { lessons: [], withdrawals: [], requests: [] };
  const mine = p.lessons, today = todayISO(), month = monthKey(today);
  const done = mine.filter((l) => l.status === "concluida"), wd = p.withdrawals;
  const totalEarn = done.reduce((s, l) => s + earn(l), 0), withdrawn = wd.reduce((s, w) => s + w.amount, 0);
  const studentIds = [];
  mine.filter((l) => l.status !== "cancelada").forEach((l) => { if (studentIds.indexOf(l.studentId) < 0) studentIds.push(l.studentId); });
  return {
    mine: mine, done: done, today: today, month: month, wd: wd, studentIds: studentIds,
    cancelled: mine.filter((l) => l.status === "cancelada"),
    upcoming: mine.filter((l) => l.status === "agendada").sort(lessonOrder),
    todays: mine.filter((l) => l.date === today && l.status !== "cancelada").sort(lessonOrder),
    monthLessons: mine.filter((l) => monthKey(l.date) === month && l.status !== "cancelada"),
    monthEarn: done.filter((l) => monthKey(l.date) === month).reduce((s, l) => s + earn(l), 0),
    totalEarn: totalEarn, withdrawn: withdrawn, balance: Math.max(0, Math.round((totalEarn - withdrawn) * 100) / 100),
    requests: p.requests.filter((r) => r.status === "pendente"),
    perMonth: (n) => lastMonths(n).map((m) => { const ls = done.filter((l) => monthKey(l.date) === m[0]); return { label: m[1], count: ls.length, value: ls.reduce((s, l) => s + earn(l), 0) }; }),
  };
}
function pageTutorPanel(section) {
  const u = guard("tutor");
  if (!u) return null;
  if (section === "perfil") return dashShell("tutor", section, profileHtml());
  if (tutorPanel() === undefined || (section === "alunos" && tutorMsgs() === undefined)) return dashShell("tutor", section, loadingBlock());
  const d = tutorData(u);
  const warn = u.status === "em_analise" ? '<p class="notice amber mb-4">Seu perfil está em análise pela equipe. Você aparecerá na busca assim que for verificado.</p>' : "";
  let inner;
  if (section === "agenda") inner = warn + tutorAgenda(u, d);
  else if (section === "alunos") inner = warn + tutorStudents(u, d);
  else if (section === "desempenho") inner = warn + tutorPerformance(u, d);
  else if (section === "financeiro") inner = warn + tutorFinance(u, d);
  else inner = warn + tutorOverview(u, d);
  return dashShell("tutor", section, inner);
}

function tutorOverview(u, d) {
  const stats = [["Aulas este mês", String(d.monthLessons.length), d.upcoming.length + " agendadas", "calendar", "agenda"], ["Ganhos no mês", brl(d.monthEarn), "após comissão de 10%", "wallet", "financeiro"], ["Avaliação média", u.reviews ? Number(u.rating).toFixed(1).replace(".", ",") : "—", u.reviews + " avaliações", "star", "desempenho"], ["Alunos", String(d.studentIds.length), d.studentIds.filter((id) => !d.mine.some((l) => l.studentId === id && monthKey(l.date) < d.month)).length + " novos este mês", "community", "alunos"]];
  const pm = d.perMonth(6);
  return heading("PAINEL DO TUTOR", "Olá, " + esc(firstName(u.name)), "Você tem " + d.todays.filter((l) => l.status === "agendada").length + " aula(s) hoje e " + d.requests.length + " nova(s) solicitação(ões).") +
    '<div class="grid cols-4 mt-6">' + stats.map((s) => '<a class="card-sm hoverable stat-card" href="#/painel-tutor/' + s[4] + '"><span class="step-ic soft">' + icon(s[3]) + '</span><p class="small muted mt-4">' + s[0] + '</p><p class="stat-n">' + s[1] + '</p><p class="xs bold green-t mt-1">' + s[2] + "</p></a>").join("") + "</div>" +
    '<div class="dash-grid mt-5"><section class="card"><div class="between gap-3"><h2 class="h-sm">Agenda de hoje</h2>' + btn("Configurar agenda", { variant: "secondary", action: "openAvailability" }) + "</div>" +
    (d.todays.length ? "" : '<p class="notice mt-5">Nenhuma aula hoje.</p>') +
    d.todays.map((l) => '<button class="list-row lesson-row" data-action="openTClass" data-id="' + l.id + '"><span class="time">' + l.time + '</span><span class="side-bar on' + (l.status === "concluida" ? " ok" : "") + '"></span><div class="grow"><p class="bold">' + esc(l.subject) + '</p><p class="xs muted">' + esc(userById(l.studentId).name) + " · Online</p></div>" + badge(l.status === "concluida" ? "Concluída" : "Confirmada", l.status === "concluida" ? "green" : "blue") + icon("chevron", 15) + "</button>").join("") + "</section>" +
    '<a href="#/painel-tutor/desempenho" class="card block hoverable"><h2 class="h-sm">Meu desempenho</h2><p class="small muted mt-1">Ganhos nos últimos 6 meses</p>' + barChart(pm.map((m) => m.value), pm.map((m) => m.label)) + "</a></div>";
}
function tutorAgenda(u, d) {
  const av = u.availability || { days: [], start: "08:00", end: "18:00" };
  let days = "";
  for (let i = 0; i < 5; i++) {
    const dt = addDays(new Date(), i), iso = toISO(dt), ls = d.mine.filter((l) => l.date === iso && l.status === "agendada").sort(lessonOrder), open = av.days.indexOf(WEEKDAYS[dt.getDay()]) >= 0;
    days += '<div class="card"><div class="between"><h2 class="bold">' + dayLabel(iso) + ' <span class="small normal muted">· ' + WEEKDAYS[dt.getDay()] + " " + dt.getDate() + "</span></h2>" + (open ? badge(av.start + "–" + av.end, "green") : badge("Indisponível")) + '</div><div class="stack-s mt-4">' +
      ls.map((l) => '<button class="slot-row" data-action="openTClass" data-id="' + l.id + '"><strong class="blue">' + l.time + '</strong><span class="grow small bold">' + esc(userById(l.studentId).name) + " · " + esc(l.subject) + "</span>" + icon("chevron", 17) + "</button>").join("") +
      (open ? '<button class="slot-row free" data-action="openAvailability"><span class="grow small bold blue">' + (ls.length ? "Ajustar horários livres" : "Horário livre — ajustar disponibilidade") + "</span>" + icon("calendar", 17) + "</button>" : "") +
      (!open && !ls.length ? '<p class="small muted">Sem aulas neste dia.</p>' : "") + "</div></div>";
  }
  return heading("MINHA AGENDA", "Organize seus horários", "Abra disponibilidades e gerencie suas próximas aulas.") +
    '<div class="row wrap gap-3 mt-5">' + btn(icon("calendar", 17) + " Editar disponibilidade", { action: "openAvailability" }) + btn(u.calendarSynced ? "✓ Sincronizado" : "Sincronizar calendário", { variant: "secondary", action: "syncCalendar" }) + '</div><div class="stack mt-5">' + days + "</div>";
}
function tutorStudents(u, d) {
  const msgs = DATA.messages || [];
  return heading("ALUNOS E SOLICITAÇÕES", "Seus alunos", "Acompanhe alunos ativos e responda a novos pedidos.") +
    '<div class="two-col mt-6"><section class="card"><h2 class="h-sm">Novas solicitações</h2>' + (d.requests.length ? "" : '<p class="notice mt-5">Todas as solicitações foram respondidas.</p>') +
    d.requests.map((r) => { const s = userById(r.studentId); return '<div class="list-row"><div class="row gap-3">' + avatar(s.name, s.tone, "sm") + '<div class="grow"><p class="bold">' + esc(s.name) + '</p><p class="xs muted">' + esc(r.subject) + " · " + r.perWeek + ' aulas/semana</p></div></div><div class="row gap-2 mt-4">' + btn("Aceitar", { action: "acceptRequest", data: { id: r.id } }) + btn("Recusar", { variant: "secondary", action: "declineRequest", data: { id: r.id } }) + "</div></div>"; }).join("") + "</section>" +
    '<section class="card"><h2 class="h-sm">Alunos ativos</h2>' + (d.studentIds.length ? "" : '<p class="small muted mt-5">Você ainda não tem alunos.</p>') +
    d.studentIds.map((id) => {
      const s = userById(id), n = d.mine.filter((l) => l.studentId === id && l.status === "concluida").length, subj = d.mine.find((l) => l.studentId === id).subject, unread = msgs.filter((m) => m.fromId === id && m.toId === u.id && !m.read).length;
      return '<button class="list-row act-row" data-action="openStudent" data-id="' + id + '">' + avatar(s.name, s.tone, "sm") + '<div class="grow"><p class="bold">' + esc(s.name) + '</p><p class="xs muted">' + esc(subj) + " · " + n + " aulas</p></div>" + (unread ? badge(unread + " nova(s)", "blue") : "") + '<span class="blue">' + icon("message", 17) + "</span></button>";
    }).join("") + "</section></div>";
}
function tutorPerformance(u, d) {
  S.months = S.months || 6;
  const pm = d.perMonth(S.months), tot = d.done.length + d.cancelled.length;
  const completion = tot ? Math.round((d.done.length / tot) * 100) : 100;
  const recurring = d.studentIds.length ? Math.round((d.studentIds.filter((id) => d.done.filter((l) => l.studentId === id).length >= 2).length / d.studentIds.length) * 100) : 0;
  return heading("MEU DESEMPENHO", "Resultados que mostram sua evolução", "Acompanhe aulas, faturamento e a experiência dos estudantes.") +
    '<div class="grid cols-3 mt-6">' + [[completion + "%", "Taxa de conclusão"], [u.reviews ? Number(u.rating).toFixed(1).replace(".", ",") : "—", "Avaliação média"], [recurring + "%", "Alunos recorrentes"]].map((x) => '<div class="card-sm"><p class="stat-n big">' + x[0] + '</p><p class="small muted bold mt-2">' + x[1] + "</p></div>").join("") + "</div>" +
    '<section class="card mt-5"><div class="between"><div><h2 class="h-sm">Aulas realizadas</h2><p class="small muted">Últimos ' + S.months + ' meses</p></div><select class="input sort" aria-label="Período" data-input="months"><option value="6"' + (S.months === 6 ? " selected" : "") + '>6 meses</option><option value="12"' + (S.months === 12 ? " selected" : "") + ">12 meses</option></select></div>" + barChart(pm.map((m) => m.count), pm.map((m) => m.label), { tall: true, showValues: true }) + "</section>";
}
inputs.months = (el) => { S.months = Number(el.value); render(); };
function tutorFinance(u, d) {
  const entries = d.done.map((l) => ({ k: l.id, title: "Aula com " + firstName(userById(l.studentId).name), amount: earn(l), date: l.date })).concat(d.wd.map((w) => ({ k: w.id, title: "Saque via Pix", amount: -w.amount, date: w.at.slice(0, 10) }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  return heading("FINANCEIRO", "Seus ganhos", "Consulte repasses, histórico e solicite saques.") +
    '<div class="fin-grid mt-6"><section class="balance-card"><p class="small light-70">Saldo disponível</p><p class="balance">' + brl(d.balance) + '</p><p class="xs light-70 mt-2">Já sacado: ' + brl(d.withdrawn) + " · Total ganho: " + brl(d.totalEarn) + "</p>" + btn("Solicitar saque", { variant: "yellow", action: "openWithdraw", cls: "w-full mt-5", disabled: d.balance <= 0 }) + "</section>" +
    '<section class="card"><h2 class="h-sm">Últimos lançamentos</h2>' + (entries.length ? "" : '<p class="small muted mt-5">Sem lançamentos ainda.</p>') + entries.map((e) => '<div class="list-row between"><div><p class="small bold">' + esc(e.title) + '</p><p class="xs muted">' + dayLabel(e.date) + '</p></div><strong class="' + (e.amount > 0 ? "green-t" : "") + '">' + (e.amount > 0 ? "+ " : "− ") + brl(Math.abs(e.amount)) + "</strong></div>").join("") + "</section></div>";
}

/* ----- Ações ----- */
/* Executa uma ação de escrita evitando cliques duplos */
async function tutorBusy(fn) {
  if (S.saving) return;
  S.saving = true;
  try { await fn(); } finally { S.saving = false; }
}
actions.syncCalendar = () => tutorBusy(async () => {
  const on = !me().calendarSynced;
  const r = await updateProfile({ calendarSynced: on });
  if (!r.ok) { toast("Não foi possível atualizar a sincronização."); return; }
  toast(on ? "Calendário sincronizado (simulado)." : "Sincronização desativada."); render();
});
actions.acceptRequest = (el) => tutorBusy(async () => {
  const u = me(), r = (DATA.tutor ? DATA.tutor.requests : []).find((x) => x.id === el.dataset.id);
  if (!r) return;
  const { error } = await supabaseClient.from("requests").update({ status: "aceita" }).eq("id", r.id).eq("tutor_id", u.id);
  if (error) { console.error("Erro ao aceitar solicitação:", error); toast("Não foi possível aceitar a solicitação: " + error.message); return; }
  let busy = [];
  try { busy = await fetchBusyLessons(u.id); } catch (err) { console.error("Erro ao carregar horários ocupados:", err); }
  const slot = getSlots(u, busy, null, 1)[0];
  if (slot) {
    const res = await safeInsert("lessons", { student_id: r.studentId, tutor_id: u.id, subject: r.subject, modality: "Aula individual · Online", date: slot.date, time: slot.times[0], price: u.price, status: "agendada" });
    if (res.error) toast("Solicitação aceita, mas não foi possível marcar a primeira aula. Combine o horário por mensagem.");
    else toast("Solicitação aceita. Primeira aula marcada: " + dayLabel(slot.date).toLowerCase() + ", " + slot.times[0] + ".");
  } else toast("Solicitação aceita. Combine o horário por mensagem.");
  await refresh("tutor");
});
actions.declineRequest = (el) => tutorBusy(async () => {
  const { error } = await supabaseClient.from("requests").update({ status: "recusada" }).eq("id", el.dataset.id).eq("tutor_id", me().id);
  if (error) { console.error("Erro ao recusar solicitação:", error); toast("Não foi possível recusar a solicitação: " + error.message); return; }
  toast("Solicitação recusada.");
  await refresh("tutor");
});

actions.openAvailability = () => showModal(() => {
  const av = me().availability || { days: [], start: "08:00", end: "18:00" };
  return { title: "Editar disponibilidade", body: '<form data-form="availability"><p class="small bold">Dias disponíveis</p><div class="days-row mt-3">' + DAYS_ORDER.map((x) => '<label class="check-chip"><input type="checkbox" name="day" value="' + x + '"' + (av.days.indexOf(x) >= 0 ? " checked" : "") + "><span>" + x + "</span></label>").join("") + '</div><label class="field mt-4">Horário inicial<input class="input" type="time" name="start" value="' + av.start + '" required></label><label class="field mt-4">Horário final<input class="input" type="time" name="end" value="' + av.end + '" required></label><p id="av-error" class="notice red hidden mt-3"></p>' + btn("Salvar disponibilidade", { type: "submit", cls: "w-full mt-5" }) + "</form>" };
});
forms.availability = async (f) => {
  const fd = new FormData(f), days = fd.getAll("day"), start = fd.get("start"), end = fd.get("end");
  if (!days.length || end <= start) { showError("av-error", "Escolha ao menos um dia e um horário final maior que o inicial."); return; }
  const r = await updateProfile({ availability: { days: days, start: start, end: end } });
  if (!r.ok) { showError("av-error", r.error || "Não foi possível salvar a disponibilidade."); return; }
  closeModal(); toast("Disponibilidade salva."); render();
};

actions.openWithdraw = () => {
  showModal(() => {
    const u = me(), d = tutorData(u);
    return { title: "Solicitar saque", body: '<form data-form="withdraw"><div class="info-box"><p class="small muted">Disponível</p><p class="stat-n">' + brl(d.balance) + '</p></div><label class="field mt-4">Valor do saque (R$)<input class="input" name="value" inputmode="decimal" value="' + String(d.balance).replace(".", ",") + '" required></label><p class="xs muted mt-3">Recebimento via Pix: ' + esc(u.pixKey || "não cadastrado") + '.</p><p id="wd-error" class="notice red hidden mt-3"></p>' + btn("Confirmar saque", { type: "submit", cls: "w-full mt-5" }) + "</form>" };
  });
};
forms.withdraw = async (f) => {
  const u = me(), amount = Number(f.value.value.replace(/\./g, "").replace(",", "."));
  // Confere o saldo com os dados mais recentes do banco
  try { DATA.tutor = await fetchTutorPanel(); } catch (err) { console.error("Erro ao atualizar saldo:", err); showError("wd-error", "Não foi possível conferir seu saldo. Tente novamente."); return; }
  const d = tutorData(u);
  const err = !u.pixKey ? "Cadastre sua chave Pix em Meu perfil para sacar." : !amount || amount <= 0 ? "Informe um valor válido." : amount > d.balance ? "Valor maior que o saldo disponível." : "";
  if (err) { showError("wd-error", err); return; }
  const res = await safeInsert("withdrawals", { tutor_id: u.id, amount: amount });
  if (res.error) { showError("wd-error", "Não foi possível solicitar o saque: " + res.error.message); return; }
  closeModal(); toast("Saque solicitado! O valor chega em até 1 dia útil.");
  await refresh("tutor");
};

actions.openTClass = (el) => showModal(() => {
  const l = findTLesson(el.dataset.id);
  if (!l) return { title: "Detalhes da aula", body: '<p class="small muted">Aula não encontrada.</p>' };
  const s = userById(l.studentId);
  return { title: "Detalhes da aula", body: '<div class="info-blue"><p class="xs bold blue upper">' + lessonWhen(l) + '</p><h3 class="h-md mt-2">' + esc(l.subject) + " com " + esc(s.name) + '</h3><p class="small muted mt-1">' + esc(l.modality) + " · você recebe " + brl(earn(l)) + "</p></div>" +
    (l.status === "agendada" ? '<div class="grid cols-2 gap-2 mt-4">' + btn("Entrar na sala", { action: "joinRoom" }) + btn("Marcar concluída", { variant: "secondary", action: "finishLesson", data: { id: l.id }, disabled: S.saving }) + btn("Reagendar", { variant: "secondary", action: "tReschedule", data: { id: l.id } }) + btn("Cancelar", { variant: "ghost", action: "tCancel", data: { id: l.id }, disabled: S.saving }) + "</div>" : '<p class="small muted mt-4">Esta aula está ' + (l.status === "concluida" ? "concluída" : "cancelada") + ".</p>") +
    btn(icon("message", 17) + " Enviar mensagem", { variant: "ghost", action: "openStudent", data: { id: l.studentId }, cls: "w-full mt-2" }) };
});
function setLessonStatus(id, status, okMsg) {
  return tutorBusy(async () => {
    const { error } = await supabaseClient.from("lessons").update({ status: status }).eq("id", id).eq("tutor_id", me().id);
    if (error) { console.error("Erro ao atualizar aula:", error); toast("Não foi possível atualizar a aula: " + error.message); return; }
    closeModal(); toast(okMsg);
    await refresh("tutor");
  });
}
actions.finishLesson = (el) => setLessonStatus(el.dataset.id, "concluida", "Aula marcada como concluída. Valor creditado no financeiro.");
actions.tCancel = (el) => setLessonStatus(el.dataset.id, "cancelada", "Aula cancelada.");
actions.tReschedule = async (el) => {
  const l = findTLesson(el.dataset.id), u = me();
  if (!l) return;
  S.slot = null; S.slotTutor = u.id; S.slotIgnore = l.id; S.slotLessons = [];
  try { S.slotLessons = await fetchBusyLessons(u.id); } catch (err) { console.error("Erro ao carregar horários ocupados:", err); }
  showModal(() => ({ title: "Reagendar aula", body: slotPicker(u, l.id) + btn("Confirmar novo horário", { action: "tConfirmReschedule", data: { id: l.id }, cls: "w-full mt-5", disabled: !S.slot || S.saving }) }));
};
actions.tConfirmReschedule = (el) => {
  if (!S.slot) return;
  return tutorBusy(async () => {
    const u = me(), id = el.dataset.id;
    refreshModal();
    try {
      // Confere de novo no banco se o horário continua livre
      S.slotLessons = await fetchBusyLessons(u.id);
      if (S.slotLessons.some((x) => x.id !== id && x.date === S.slot.date && x.time === S.slot.time)) {
        toast("Esse horário acabou de ser reservado. Escolha outro."); S.slot = null; return;
      }
      const { error } = await supabaseClient.from("lessons").update({ date: S.slot.date, time: S.slot.time }).eq("id", id).eq("tutor_id", u.id);
      if (error) { console.error("Erro ao reagendar aula:", error); toast("Não foi possível reagendar: " + error.message); return; }
      closeModal(); toast("Aula reagendada.");
      await refresh("tutor");
    } finally { refreshModal(); }
  });
};

actions.openStudent = async (el) => {
  const id = el.dataset.id;
  await loadProfiles([id]);
  const msgs = await ensureData("messages", () => fetchMyMessages(), []);
  markThreadRead(msgs || [], id);
  showModal(() => {
    const u = me(), s = userById(id), ls = (DATA.tutor ? DATA.tutor.lessons : []).filter((l) => l.studentId === id);
    const thread = (DATA.messages || []).filter((m) => (m.fromId === id && m.toId === u.id) || (m.fromId === u.id && m.toId === id));
    return { title: s.name, body: '<p class="small muted">' + esc(s.course || "") + " · " + esc(s.institution || "") + '</p><p class="xs muted mt-1">' + ls.filter((l) => l.status === "concluida").length + " aula(s) concluída(s) · " + ls.filter((l) => l.status === "agendada").length + ' agendada(s)</p><div class="thread small-thread mt-4" id="modal-thread">' + (thread.length ? "" : '<p class="center small muted">Sem mensagens ainda.</p>') + thread.map((m) => '<div class="bubble ' + (m.fromId === u.id ? "me" : "them") + '">' + esc(m.text) + "<small>" + timeAgo(m.at) + "</small></div>").join("") + '</div><form class="chat-form" data-form="tutorMsg" data-id="' + id + '"><input class="input plain" name="text" aria-label="Mensagem" placeholder="Escreva uma mensagem..." autocomplete="off" autofocus>' + btn(icon("arrow", 17), { type: "submit" }) + "</form>" };
  }, true);
  const th = $("#modal-thread"); if (th) th.scrollTop = th.scrollHeight;
};
forms.tutorMsg = async (f) => {
  const text = f.text.value.trim();
  if (!text) return;
  const res = await sendMessage(f.dataset.id, text);
  if (res.error) { toast("Não foi possível enviar a mensagem: " + res.error.message); return; }
  await refresh("messages");
  refreshModal(); toast("Mensagem enviada.");
  const th = $("#modal-thread"); if (th) th.scrollTop = th.scrollHeight;
};
