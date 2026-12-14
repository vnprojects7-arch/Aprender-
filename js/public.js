/* Páginas públicas: início, busca, perfil do tutor, login/cadastro, universitário, comunidade, planos, social e sobre */

/* ================= TUTORES (Supabase) ================= */
/* Tutores ativos e verificados, visíveis na home e na busca */
async function fetchActiveTutors() {
  const rows = must(
    await supabaseClient
      .from("profiles")
      .select("*")
      .eq("role", "tutor")
      .eq("status", "ativo")
      .eq("verified", true),
  );
  cacheProfiles(rows);
  return (rows || []).map((r) => PROFILE_CACHE[r.id]);
}
function activeTutors() {
  return need("tutors", fetchActiveTutors, []);
}

/* ================= INÍCIO ================= */
function pageHome() {
  const tutors = activeTutors();
  const featured = (tutors || [])
    .slice()
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 4);
  const cats = [
    ["Matemática", "148 tutores", "∑", "blue"],
    ["Programação", "96 tutores", "</>", "violet"],
    ["Física", "74 tutores", "F", "cyan"],
    ["Química", "61 tutores", "Q", "emerald"],
    ["Redação", "89 tutores", "A", "amber"],
    ["Inglês", "105 tutores", "EN", "rose"],
  ];
  const steps = [
    [
      "search",
      "Encontre a pessoa certa",
      "Filtros inteligentes aproximam você de tutores que conhecem sua realidade e seu objetivo.",
    ],
    [
      "calendar",
      "Agende com liberdade",
      "Escolha formato, data e horário. Acompanhe tudo em um só lugar, sem complicação.",
    ],
    [
      "chart",
      "Evolua de verdade",
      "Metas, exercícios e relatórios mostram seu progresso e mantêm o foco no que importa.",
    ],
  ];
  const quotes = [
    [
      "“Eu travava em Cálculo I. Com duas semanas de monitoria, finalmente entendi a lógica e fui confiante para a prova.”",
      "Júlia, estudante da UFS",
    ],
    [
      "“Consigo compartilhar o que aprendi na graduação e ainda gerar uma renda que ajuda muito no meu dia a dia.”",
      "Pedro, tutor de programação",
    ],
    [
      "“Acompanhar a evolução do meu filho e falar com o tutor pelo mesmo lugar trouxe muita tranquilidade.”",
      "Renata, responsável",
    ],
  ];
  return publicPage(
    '<section class="hero"><div class="container hero-grid"><div>' +
      '<div class="pill">' +
      icon("spark", 16) +
      " Educação que aproxima e transforma</div>" +
      '<h1 class="hero-title">Seu próximo avanço começa com a <span class="hl">ajuda certa.</span></h1>' +
      '<p class="lead-lg">Encontre professores, monitores e veteranos que entendem seus desafios e ajudam você a evoluir do seu jeito.</p>' +
      '<div class="row wrap gap-3 mt-6">' +
      btn("Encontrar meu tutor " + icon("arrow"), {
        to: "/buscar",
        cls: "lg",
      }) +
      btn("Quero ensinar", {
        to: "/cadastro?perfil=tutor",
        variant: "secondary",
        cls: "lg",
      }) +
      "</div>" +
      '<div class="row gap-3 mt-6 small muted"><div class="avatar-stack">' +
      avatar("João Silva", "blue", "sm") +
      avatar("Ana Lima", "amber", "sm") +
      avatar("Maria Freire", "emerald", "sm") +
      '</div><div><strong class="dark">+2.400 estudantes</strong><br>já aprendem com a gente</div></div></div>' +
      '<div class="hero-art"><img src="img/aprender-hero.png" alt="Universitários estudando juntos em uma biblioteca">' +
      '<div class="float f1"><span class="ok-ic">' +
      icon("check") +
      '</span><div><p class="xs muted">Meta semanal</p><p class="bold">4 de 5 aulas concluídas</p></div></div>' +
      '<div class="float f2"><p class="xs">Tutoria recomendada</p><p class="bold">Cálculo I · hoje, 18h</p></div></div></div></section>' +
      '<section class="stats"><div class="container stats-grid">' +
      [
        ["2.400+", "estudantes ativos"],
        ["680+", "tutores verificados"],
        ["18 mil", "horas de aprendizado"],
        ["94%", "de satisfação"],
      ]
        .map(
          (s) =>
            '<div class="stat-c"><p class="stat-n">' +
            s[0] +
            '</p><p class="xs muted bold">' +
            s[1] +
            "</p></div>",
        )
        .join("") +
      "</div></section>" +
      '<section class="container section">' +
      sectionTitle(
        "Encontre seu caminho",
        "O que você quer aprender hoje?",
        "Do ensino fundamental à universidade, há alguém preparado para ajudar.",
        '<a href="#/buscar" class="link hide-sm">Ver todas ' +
          icon("arrow", 16) +
          "</a>",
      ) +
      '<div class="grid cat-grid">' +
      cats
        .map(
          (c) =>
            '<a class="cat" href="#/buscar?q=' +
            encodeURIComponent(c[0]) +
            '"><span class="cat-ic tone-' +
            c[3] +
            '">' +
            c[2] +
            '</span><p class="bold mt-4">' +
            c[0] +
            '</p><p class="xs muted mt-1">' +
            c[1] +
            "</p></a>",
        )
        .join("") +
      "</div></section>" +
      '<section id="como-funciona" class="band"><div class="container">' +
      sectionTitle(
        "Feito para você",
        "Aprender fica mais simples quando há conexão",
      ) +
      '<div class="grid cols-3">' +
      steps
        .map(
          (s, i) =>
            '<div class="card"><span class="step-ic">' +
            icon(s[0]) +
            '</span><p class="eyebrow mt-4">0' +
            (i + 1) +
            '</p><h3 class="h-md mt-2">' +
            s[1] +
            '</h3><p class="muted mt-3">' +
            s[2] +
            "</p></div>",
        )
        .join("") +
      "</div></div></section>" +
      '<section class="container section">' +
      sectionTitle(
        "Talentos de Sergipe",
        "Tutores que fazem a diferença",
        "Perfis verificados, avaliações reais e experiência para ensinar.",
        btn("Explorar tutores", { to: "/buscar", variant: "secondary" }),
      ) +
      (tutors === undefined
        ? '<p class="muted">Carregando tutores…</p>'
        : '<div class="grid cols-4">' +
          featured.map(tutorCard).join("") +
          "</div>") +
      "</section>" +
      '<section class="container pb"><div class="uni-banner"><div><span class="pill dark-pill">APRENDER+ UNIVERSITÁRIO</span><h2 class="mt-4 uni-title">A faculdade desafia. A comunidade apoia.</h2><p class="mt-4 uni-text">Encontre veteranos da UFS, UNIT e IFS, participe de monitorias e acione o Socorro Acadêmico antes da próxima prova.</p>' +
      btn("Conhecer a área universitária " + icon("arrow"), {
        to: "/universitario",
        variant: "yellow",
        cls: "mt-6",
      }) +
      "</div>" +
      '<div class="grid cols-2 gap-3">' +
      [
        ["UFS", "186 veteranos"],
        ["UNIT", "94 veteranos"],
        ["IFS", "72 veteranos"],
        ["24", "grupos ativos"],
      ]
        .map(
          (x) =>
            '<div class="uni-stat"><p class="uni-n">' +
            x[0] +
            '</p><p class="small">' +
            x[1] +
            "</p></div>",
        )
        .join("") +
      "</div></div></section>" +
      '<section class="band amber-band"><div class="container">' +
      sectionTitle(
        "Histórias reais, nomes demonstrativos",
        "Quem aprende, recomenda",
        "Depoimentos fictícios para ilustrar a experiência do protótipo.",
      ) +
      '<div class="grid cols-3">' +
      quotes
        .map(
          (q) =>
            '<blockquote class="card quote"><div class="stars">★★★★★</div><p class="mt-4">' +
            q[0] +
            '</p><footer class="bold small mt-4">' +
            q[1] +
            "</footer></blockquote>",
        )
        .join("") +
      "</div></div></section>",
  );
}

/* ================= BUSCA ================= */
const SUBJECT_ALIASES = {
  Matemática: ["matemática", "cálculo", "álgebra"],
  Programação: ["programação", "algoritmos", "python", "banco de dados"],
  Física: ["física"],
  Química: ["química"],
  Redação: ["redação"],
  Inglês: ["inglês"],
};
const SEARCH_LEVELS = [
  "Ensino fundamental",
  "Ensino médio",
  "Graduação",
  "Pós-graduação",
];
function searchDefaults() {
  return {
    subject: "",
    level: "",
    inst: "",
    max: 120,
    online: false,
    sort: "rec",
  };
}

function searchResultsHtml() {
  const q = (S.q || "").trim().toLowerCase(),
    f = S.f;
  const tutors = activeTutors();
  if (tutors === undefined)
    return '<p class="muted">Carregando tutores…</p>';
  const list = tutors
    .filter((t) => {
      if (f.online && !t.online) return false;
      if (Number(t.price) > f.max) return false;
      if (f.level && (t.levels || []).indexOf(f.level) < 0) return false;
      if (f.inst && (t.institution || "").indexOf("(" + f.inst + ")") < 0)
        return false;
      const subs = (t.subjects || []).map((s) => s.toLowerCase());
      if (
        f.subject &&
        !SUBJECT_ALIASES[f.subject].some((a) =>
          subs.some((s) => s.indexOf(a) >= 0),
        )
      )
        return false;
      if (q) {
        const hay = [t.name, t.institution, t.course, t.headline]
          .concat(subs)
          .join(" ")
          .toLowerCase();
        const key = Object.keys(SUBJECT_ALIASES).find(
          (k) => k.toLowerCase() === q,
        );
        const al = key ? SUBJECT_ALIASES[key] : null;
        if (
          hay.indexOf(q) < 0 &&
          !(al && al.some((a) => subs.some((s) => s.indexOf(a) >= 0)))
        )
          return false;
      }
      return true;
    })
    .sort((a, b) =>
      f.sort === "price"
        ? Number(a.price) - Number(b.price)
        : Number(b.rating) - Number(a.rating),
    );
  return (
    '<div class="between mb-4"><p><strong>' +
    list.length +
    "</strong> " +
    (list.length === 1 ? "tutor encontrado" : "tutores encontrados") +
    "</p></div>" +
    '<div class="grid cols-3">' +
    list.map(tutorCard).join("") +
    "</div>" +
    (list.length
      ? ""
      : '<div class="card center empty"><h3>Nenhum tutor encontrado</h3><p class="muted small mt-2">Tente buscar outra disciplina ou limpar os filtros.</p>' +
        btn("Limpar filtros", {
          variant: "secondary",
          action: "clearFilters",
          cls: "mt-4",
        }) +
        "</div>")
  );
}
function pageSearch(q) {
  if (S.q === undefined) S.q = q;
  if (!S.f) S.f = searchDefaults();
  const f = S.f;
  const sel = (key, label, opts) =>
    '<label class="field small-field">' +
    label +
    '<select class="input" data-input="filter" data-key="' +
    key +
    '"><option value="">Todas</option>' +
    opts
      .map(
        (o) =>
          "<option" + (f[key] === o ? " selected" : "") + ">" + o + "</option>",
      )
      .join("") +
    "</select></label>";
  return publicPage(
    '<div class="page-head"><div class="container"><p class="eyebrow blue">ENCONTRE SEU TUTOR</p><h1 class="page-title">Aprenda com quem entende você</h1>' +
      '<form data-form="search" class="searchbar">' +
      icon("search") +
      '<input name="q" data-input="q" value="' +
      esc(S.q) +
      '" aria-label="Buscar tutor" placeholder="Busque por disciplina, tutor ou instituição..." autocomplete="off">' +
      btn("Buscar", { type: "submit" }) +
      "</form></div></div>" +
      '<div class="container search-layout"><aside class="card filters"><div class="between"><h2 class="h-sm">Filtros</h2><button class="link-btn" data-action="clearFilters">Limpar</button></div>' +
      sel("subject", "Disciplina", Object.keys(SUBJECT_ALIASES)) +
      sel("level", "Nível de ensino", SEARCH_LEVELS) +
      sel("inst", "Instituição", ["UFS", "UNIT", "IFS"]) +
      '<div class="field small-field"><label for="price">Preço máximo por aula: <span id="price-val">R$ ' +
      f.max +
      '</span></label><input id="price" type="range" min="20" max="120" step="5" value="' +
      f.max +
      '" data-input="filter" data-key="max"><div class="between xs muted"><span>R$ 20</span><span>R$ 120</span></div></div>' +
      '<label class="switch-row">Somente online<input type="checkbox" data-input="filter" data-key="online"' +
      (f.online ? " checked" : "") +
      "></label></aside>" +
      '<section><div class="between mb-4"><span></span><select class="input sort" aria-label="Ordenar" data-input="filter" data-key="sort"><option value="rec"' +
      (f.sort === "rec" ? " selected" : "") +
      '>Mais recomendados</option><option value="price"' +
      (f.sort === "price" ? " selected" : "") +
      '>Menor preço</option></select></div><div id="results">' +
      searchResultsHtml() +
      "</div></section></div>",
    "bg-soft",
  );
}
inputs.q = (el) => {
  S.q = el.value;
  $("#results").innerHTML = searchResultsHtml();
};
forms.search = (f) => {
  S.q = f.q.value;
  $("#results").innerHTML = searchResultsHtml();
};
inputs.filter = (el) => {
  const k = el.dataset.key;
  S.f[k] =
    el.type === "checkbox"
      ? el.checked
      : k === "max"
        ? Number(el.value)
        : el.value;
  if (k === "max") $("#price-val").textContent = "R$ " + S.f.max;
  $("#results").innerHTML = searchResultsHtml();
};
actions.clearFilters = () => {
  S.q = "";
  S.f = searchDefaults();
  render();
};

/* ================= PERFIL DO TUTOR + AGENDAMENTO ================= */
const MODALITIES = [
  "Aula individual · Online",
  "Aula individual · Presencial",
  "Monitoria coletiva · Online",
];

/* Perfil do tutor + total de aulas concluídas */
async function fetchTutorPage(id) {
  const row = must(
    await supabaseClient.from("profiles").select("*").eq("id", id).maybeSingle(),
  );
  if (!row) return null;
  cacheProfiles([row]);
  let done = 0;
  if (me()) {
    // Visitantes anônimos não têm acesso à tabela lessons
    const c = await supabaseClient
      .from("lessons")
      .select("id", { count: "exact", head: true })
      .eq("tutor_id", id)
      .eq("status", "concluida");
    if (!c.error) done = c.count || 0;
  }
  return { tutor: PROFILE_CACHE[id], done: done };
}
/* Aulas agendadas do tutor (para bloquear horários ocupados) */
async function fetchBusyLessons(tutorId) {
  const rows = must(
    await supabaseClient
      .from("lessons")
      .select("id, tutor_id, student_id, date, time, status")
      .eq("tutor_id", tutorId)
      .eq("status", "agendada")
      .gte("date", todayISO()),
  );
  return (rows || []).map(mapLesson);
}

function pageTutor(id) {
  const data = need("tutor:" + id, () => fetchTutorPage(id), null);
  if (data === undefined) return publicPage(loadingBlock(), "bg-soft");
  const t = data && data.tutor;
  if (!t || t.role !== "tutor" || t.status === "suspenso")
    return publicPage(
      '<div class="container center empty"><h1>Tutor não encontrado</h1>' +
        btn("Voltar à busca", { to: "/buscar", cls: "mt-4" }) +
        "</div>",
      "bg-soft",
    );
  S.tutorId = t.id;
  const given = (t.lessonsGiven || 0) + data.done;
  const tests = t.testimonials || [];
  return publicPage(
    '<div class="container profile-page"><a href="#/buscar" class="back">‹ Voltar à busca</a><div class="tutor-layout"><section class="stack">' +
      '<div class="card"><div class="row gap-4 tutor-head">' +
      avatar(t.name, t.tone, "lg") +
      '<div class="grow"><div class="row wrap gap-2"><h1 class="h-xl">' +
      esc(t.name) +
      "</h1>" +
      (t.verified ? badge(icon("shield", 13) + " Verificado", "green") : "") +
      (t.status === "em_analise" ? badge("Em análise", "amber") : "") +
      "</div>" +
      '<p class="muted mt-2">' +
      esc(t.headline) +
      '</p><div class="row wrap gap-4 mt-4 small"><span class="bold"><span class="gold">★</span> ' +
      (t.reviews ? Number(t.rating).toFixed(1) : "Novo") +
      ' <span class="muted normal">(' +
      t.reviews +
      ' avaliações)</span></span><span class="muted">' +
      icon("clock", 16) +
      " " +
      given +
      ' aulas</span><span class="muted">' +
      esc(t.city) +
      "</span></div></div></div></div>" +
      '<div class="card"><h2 class="h-md">Sobre mim</h2><p class="muted mt-4 lh">' +
      esc(t.bio || "Este tutor ainda não escreveu uma apresentação.") +
      '</p><h3 class="bold mt-5">Especialidades</h3><div class="row wrap gap-2 mt-3">' +
      (t.subjects || [])
        .map((s) => '<span class="chip-b">' + esc(s) + "</span>")
        .join("") +
      "</div></div>" +
      '<div class="card"><h2 class="h-md">O que os alunos dizem</h2>' +
      (tests.length
        ? ""
        : '<p class="muted small mt-4">Ainda não há avaliações.</p>') +
      tests
        .map(
          (x) =>
            '<div class="list-row"><div class="between"><span class="bold">' +
            esc(x.author) +
            '</span><span class="gold">' +
            "★".repeat(x.stars) +
            '</span></div><p class="muted small mt-2">' +
            esc(x.text) +
            "</p></div>",
        )
        .join("") +
      "</div></section>" +
      '<aside><div class="card book-card"><p class="muted small">A partir de</p><p class="price-big">R$ ' +
      t.price +
      ' <span class="muted small normal">/ hora</span></p>' +
      '<div class="info-box mt-4"><strong>Modalidade</strong><p class="muted">' +
      (t.online ? "Online ou presencial" : "Presencial") +
      '</p></div><div class="info-box mt-3"><strong>Disponibilidade</strong><p class="green-t">' +
      esc(
        ((t.availability && t.availability.days) || []).join(", ") ||
          "A combinar",
      ) +
      " · " +
      (t.availability ? t.availability.start + "–" + t.availability.end : "") +
      "</p></div>" +
      btn("Agendar aula", {
        action: "openBooking",
        cls: "w-full lg mt-4",
        disabled: t.status !== "ativo",
      }) +
      btn(icon("message", 17) + " Enviar mensagem", {
        variant: "secondary",
        action: "openMessage",
        cls: "w-full mt-2",
      }) +
      "</div></aside></div></div>",
    "bg-soft",
  );
}
function requireStudent() {
  const u = me();
  if (!u) {
    navigate("/entrar?next=/tutor/" + S.tutorId);
    return null;
  }
  if (u.role !== "student") {
    toast("Entre com uma conta de estudante para agendar ou enviar mensagens.");
    return null;
  }
  return u;
}
function bookingModal() {
  const t = userById(S.tutorId),
    b = S.book;
  const price = b.modality === 2 ? 28 : t.price,
    fee = Math.round(price * COMMISSION * 100) / 100;
  if (b.confirmed)
    return {
      title: "Aula confirmada!",
      body:
        '<div class="center done-box"><span class="ok-big">' +
        icon("check", 32) +
        '</span><p class="bold mt-4">Tudo certo para ' +
        dayLabel(S.slot.date).toLowerCase() +
        ", " +
        S.slot.time +
        '</p><p class="muted small mt-2">A aula já aparece no seu painel e na agenda de ' +
        esc(firstName(t.name)) +
        ".</p>" +
        btn("Ir para minhas aulas", { to: "/aluno/aulas", cls: "mt-5" }) +
        "</div>",
    };
  const titles = ["Escolha sua aula", "Data e horário", "Resumo e pagamento"];
  let body = '<p class="eyebrow blue">ETAPA ' + b.step + " DE 3</p>";
  if (b.step === 1)
    body +=
      '<div class="stack-s">' +
      MODALITIES.map(
        (m, i) =>
          '<button type="button" class="opt' +
          (b.modality === i ? " on" : "") +
          '" data-action="bookModality" data-i="' +
          i +
          '"><strong>' +
          m +
          '</strong><span class="muted small">' +
          (i === 2 ? "R$ 28 por pessoa" : "R$ " + t.price + " por hora") +
          "</span></button>",
      ).join("") +
      "</div>";
  if (b.step === 2) body += slotPicker(t);
  if (b.step === 3)
    body +=
      '<div class="sum"><div class="between"><span>1h com ' +
      esc(firstName(t.name)) +
      "</span><strong>" +
      brl(price) +
      '</strong></div><p class="xs muted mt-1">' +
      MODALITIES[b.modality] +
      " · " +
      dayLabel(S.slot.date) +
      ", " +
      S.slot.time +
      '</p><div class="between small muted mt-3"><span>Taxa da plataforma</span><span>' +
      brl(fee) +
      '</span></div><div class="between total mt-4"><span>Total</span><span>' +
      brl(price + fee) +
      '</span></div></div><label class="field mt-4">Cartão demonstrativo<input class="input" value="4242 4242 4242 4242" readonly></label>';
  body +=
    '<div class="row gap-2 mt-5">' +
    (b.step > 1
      ? btn("Voltar", { variant: "secondary", action: "bookBack" })
      : "") +
    btn(
      (b.step < 3 ? "Continuar" : "Simular pagamento") +
        " " +
        icon("arrow", 17),
      {
        action: "bookNext",
        cls: "grow lg",
        disabled: b.saving || (b.step === 2 && !S.slot),
      },
    ) +
    "</div>";
  return { title: titles[b.step - 1], body: body };
}
actions.openBooking = async () => {
  if (!requireStudent()) return;
  S.book = { step: 1, modality: 0, confirmed: false, saving: false };
  S.slot = null;
  S.slotTutor = S.tutorId;
  S.slotIgnore = null;
  S.slotLessons = [];
  try {
    S.slotLessons = await fetchBusyLessons(S.tutorId);
  } catch (err) {
    console.error("Erro ao carregar horários ocupados:", err);
  }
  showModal(bookingModal);
};
actions.bookModality = (el) => {
  S.book.modality = Number(el.dataset.i);
  refreshModal();
};
actions.bookBack = () => {
  S.book.step--;
  refreshModal();
};
actions.bookNext = async () => {
  const b = S.book,
    u = requireStudent(),
    t = userById(S.tutorId);
  if (!u || b.saving) return;
  if (b.step === 2 && !S.slot) {
    toast("Escolha um dia e horário.");
    return;
  }
  if (b.step < 3) {
    b.step++;
    refreshModal();
    return;
  }
  b.saving = true;
  refreshModal();
  try {
    // Confere de novo no banco se o horário continua livre
    S.slotLessons = await fetchBusyLessons(t.id);
    if (
      S.slotLessons.some(
        (l) => l.date === S.slot.date && l.time === S.slot.time,
      )
    ) {
      toast("Esse horário acabou de ser reservado. Escolha outro.");
      b.step = 2;
      S.slot = null;
      return;
    }
    const { error } = await safeInsert("lessons", {
      student_id: u.id,
      tutor_id: t.id,
      subject: (t.subjects || [])[0] || "Aula",
      modality: MODALITIES[b.modality],
      date: S.slot.date,
      time: S.slot.time,
      price: b.modality === 2 ? 28 : Number(t.price),
      status: "agendada",
    });
    if (error) {
      toast("Não foi possível agendar a aula: " + error.message);
      return;
    }
    b.confirmed = true;
  } finally {
    b.saving = false;
    refreshModal();
  }
};
actions.openMessage = () => {
  if (!requireStudent()) return;
  const t = userById(S.tutorId);
  showModal(() => ({
    title: "Mensagem para " + firstName(t.name),
    body:
      '<form data-form="firstMessage"><textarea class="input" name="text" rows="5" placeholder="Olá! Gostaria de tirar uma dúvida sobre..." required autofocus></textarea>' +
      btn("Enviar", { type: "submit", cls: "w-full mt-4" }) +
      "</form>",
  }));
};
forms.firstMessage = async (f) => {
  const u = me(),
    text = f.text.value.trim();
  if (!u || !text) return;
  const { error } = await safeInsert("messages", {
    from_id: u.id,
    to_id: S.tutorId,
    text: text,
    read: false,
  });
  if (error) {
    toast("Não foi possível enviar a mensagem: " + error.message);
    return;
  }
  closeModal();
  toast("Mensagem enviada.");
  navigate("/aluno/mensagens?com=" + S.tutorId);
};

/* ================= LOGIN / CADASTRO ================= */
const DEMO = [
  ["Aluno demo", "joao@exemplo.com", "12345678"],
  ["Tutor demo", "marina@exemplo.com", "12345678"],
  ["Admin demo", "admin@aprender.com", "admin123"],
];
function pageAuth(signup) {
  const isTutorPref = route().query.get("perfil") === "tutor";
  S.role = S.role || (isTutorPref ? "tutor" : "student");
  const roles = [
    ["student", "Estudante", "user"],
    ["tutor", "Tutor", "book"],
  ];
  const field = (label, name, type, extra) =>
    '<label class="field">' +
    label +
    '<input class="input" name="' +
    name +
    '" type="' +
    type +
    '" ' +
    (extra || "") +
    "></label>";
  return (
    '<div class="auth"><div class="auth-side">' +
    logo(true) +
    '<div class="auth-copy"><p class="eyebrow gold-t">APRENDER MELHOR. CRESCER JUNTOS.</p><h1>' +
    (signup ? "Sua jornada começa aqui." : "Bom ter você de volta.") +
    '</h1><p>Conecte-se, evolua no seu ritmo e faça parte de uma rede que acredita no potencial de cada pessoa.</p></div><p class="xs auth-foot">Protótipo demonstrativo · Aprender+</p></div>' +
    '<main class="auth-main"><form class="card auth-card" data-form="' +
    (signup ? "signup" : "login") +
    '"><div class="mobile-only">' +
    logo(false) +
    '</div><h2 class="h-xl mt-4">' +
    (signup ? "Crie sua conta" : "Entre na sua conta") +
    '</h2><p class="muted small mt-2">' +
    (signup
      ? "Escolha como você quer participar."
      : "Use seu e-mail e senha, ou um acesso de demonstração abaixo.") +
    "</p>" +
    (signup
      ? '<input type="hidden" name="role" value="' +
        S.role +
        '"><div class="grid cols-2 gap-2 mt-5">' +
        roles
          .map(
            (r) =>
              '<button type="button" class="role-btn' +
              (S.role === r[0] ? " on" : "") +
              '" data-action="setRole" data-role="' +
              r[0] +
              '">' +
              icon(r[2], 19) +
              "<span>" +
              r[1] +
              "</span></button>",
          )
          .join("") +
        "</div>"
      : "") +
    '<div class="stack mt-5">' +
    (signup
      ? field(
          "Nome completo",
          "name",
          "text",
          'required placeholder="Seu nome" autocomplete="name"',
        )
      : "") +
    field(
      "E-mail",
      "email",
      "email",
      'required placeholder="voce@email.com" autocomplete="email"',
    ) +
    field(
      "Senha",
      "password",
      "password",
      "required " +
        (signup
          ? 'minlength="6" autocomplete="new-password"'
          : 'autocomplete="current-password"') +
        ' placeholder="••••••••"',
    ) +
    (signup
      ? '<label class="field"><span id="inst-label">' +
        (S.role === "tutor"
          ? "Formação ou instituição"
          : "Instituição de ensino") +
        '</span><select class="input" name="institution">' +
        INSTITUTIONS.map((i) => "<option>" + i + "</option>").join("") +
        "</select></label>"
      : "") +
    "</div>" +
    '<p id="auth-error" class="notice red hidden mt-4" role="alert"></p>' +
    (signup
      ? ""
      : '<button type="button" class="link-btn mt-3" data-action="forgot">Esqueci minha senha</button>') +
    btn((signup ? "Criar conta" : "Entrar") + " " + icon("arrow", 17), {
      type: "submit",
      cls: "w-full lg mt-5",
    }) +
    (signup
      ? ""
      : '<div class="demo"><p class="xs muted bold center">ACESSO DE DEMONSTRAÇÃO</p><div class="grid cols-3 gap-2 mt-3">' +
        DEMO.map(
          (d) =>
            '<button type="button" class="demo-btn" data-action="demoLogin" data-email="' +
            d[1] +
            '" data-pw="' +
            d[2] +
            '">' +
            d[0] +
            "</button>",
        ).join("") +
        "</div></div>") +
    '<p class="center small muted mt-5">' +
    (signup ? "Já tem conta? " : "Ainda não tem conta? ") +
    '<a class="link" href="#/' +
    (signup ? "entrar" : "cadastro") +
    '">' +
    (signup ? "Entrar" : "Criar conta") +
    "</a></p></form></main></div>"
  );
}
function afterAuth(user, welcome) {
  if (welcome) toast(welcome);
  const next = route().query.get("next");
  navigate(
    next &&
      next.charAt(0) === "/" &&
      (user.role === "student" || next.indexOf("/tutor/") === 0)
      ? next
      : homeFor(user.role),
  );
}
actions.setRole = (el) => {
  S.role = el.dataset.role;
  $$(".role-btn").forEach((b) => b.classList.toggle("on", b === el));
  $("input[name=role]").value = S.role;
  $("#inst-label").textContent =
    S.role === "tutor" ? "Formação ou instituição" : "Instituição de ensino";
};
forms.login = async (f) => {
  const r = await login(f.email.value, f.password.value);

  if (!r.ok) {
    showError("auth-error", r.error);
    return;
  }

  afterAuth(r.user);
};
forms.signup = async (f) => {
  const role = f.role.value === "tutor" ? "tutor" : "student";

  const r = await register({
    role,
    name: f.name.value,
    email: f.email.value,
    password: f.password.value,
    institution: f.institution.value,
  });

  if (!r.ok) {
    showError("auth-error", r.error);
    return;
  }

  if (r.needsConfirmation) {
    toast(
      "Conta criada! Confira seu e-mail para confirmar o cadastro e depois entre na plataforma.",
    );
    navigate("/entrar");
    return;
  }

  afterAuth(
    r.user,
    role === "tutor"
      ? "Conta criada! Seu perfil de tutor está em análise pela equipe."
      : "Conta criada! Bem-vindo(a) ao Aprender+.",
  );
};
actions.demoLogin = () => {
  toast("Acesse com uma conta cadastrada no Supabase.");
};
actions.forgot = () =>
  showModal(() => ({
    title: "Recuperar senha",
    body:
      '<p class="muted small">Informe seu e-mail. No protótipo o envio é simulado — em produção você receberia um link de redefinição.</p><form data-form="forgot"><label class="field mt-4">E-mail<input class="input" type="email" name="email" required autofocus></label>' +
      btn("Enviar instruções", { type: "submit", cls: "w-full mt-4" }) +
      "</form>",
  }));
forms.forgot = () => {
  closeModal();
  toast("Se o e-mail estiver cadastrado, enviaremos as instruções (simulado).");
};

/* ================= UNIVERSITÁRIO ================= */
const UNI_COURSES = [
  "UFS · Ciência da Computação",
  "UNIT · Engenharia Civil",
  "UFS · Engenharias",
  "IFS · Informática",
];
const UNI_SUBJECTS = [
  "Algoritmos e Estruturas de Dados",
  "Cálculo II",
  "Física I",
  "Banco de Dados",
];
function pageUniversity() {
  const opts = (list) => list.map((c) => "<option>" + c + "</option>").join("");
  const sos = S.sosSent
    ? '<div class="card mt-5"><div class="row gap-3 green-t">' +
      icon("check") +
      '<strong>Pedido enviado!</strong></div><p class="small muted mt-2">Registramos seu pedido. Veja já os tutores compatíveis.</p><div class="row gap-2 mt-4">' +
      btn("Ver recomendações", {
        action: "go",
        data: { to: "/buscar?q=" + encodeURIComponent(S.sosSent) },
      }) +
      btn("Novo pedido", { variant: "ghost", action: "newSos" }) +
      "</div></div>"
    : '<form class="stack-s mt-5" data-form="sos"><select class="input plain" name="course" aria-label="Curso">' +
      opts(UNI_COURSES) +
      '</select><select class="input plain" name="subject" aria-label="Disciplina">' +
      opts(UNI_SUBJECTS) +
      '</select><textarea class="input plain" name="text" rows="3" placeholder="Conte rapidamente sua dificuldade..." required></textarea>' +
      btn("Pedir socorro agora", { type: "submit", cls: "w-full" }) +
      "</form>";
  const feats = [
    [
      "community",
      "Grupos de estudo",
      "Encontre colegas do mesmo curso e período.",
      "/comunidade",
    ],
    [
      "calendar",
      "Revisões para provas",
      "Encontros focados nas próximas avaliações.",
      "/comunidade",
    ],
    [
      "book",
      "Materiais autorais",
      "Resumos e listas criados pela comunidade.",
      "/comunidade",
    ],
    [
      "user",
      "Mentoria com veteranos",
      "Orientação acadêmica de quem conhece o caminho.",
      "/buscar",
    ],
  ];
  return publicPage(
    '<section class="dark-hero"><div class="container hero-grid"><div><span class="pill dark-pill">APRENDER+ UNIVERSITÁRIO</span><h1 class="hero-title light mt-5">Apoio de quem já passou pelo que você está vivendo.</h1><p class="lead-lg light">Conecte-se com veteranos, monitorias e grupos da sua instituição. Porque ninguém precisa enfrentar a graduação sozinho.</p><div class="row wrap gap-3 mt-6">' +
      btn("Encontrar um veterano", { to: "/buscar", variant: "yellow" }) +
      btn("Ver grupos de estudo", { to: "/comunidade", cls: "outline-light" }) +
      '</div></div><div class="grid cols-3 gap-3 self-end">' +
      [
        ["UFS", "São Cristóvão"],
        ["UNIT", "Farolândia"],
        ["IFS", "Aracaju"],
      ]
        .map(
          (x) =>
            '<div class="uni-stat center"><p class="uni-n">' +
            x[0] +
            '</p><p class="xs">' +
            x[1] +
            "</p></div>",
        )
        .join("") +
      "</div></div></section>" +
      '<section class="container section"><div class="uni-grid"><div class="sos-card"><span class="sos-ic">' +
      icon("spark") +
      '</span><h2 class="h-xl mt-4">Socorro Acadêmico</h2><p class="mt-3">Conte onde está travando e receba uma recomendação de tutor, grupo ou revisão em poucos minutos.</p>' +
      sos +
      "</div>" +
      "<div>" +
      sectionTitle("Sua rede no campus", "Tudo para avançar no semestre") +
      '<div class="grid cols-2">' +
      feats
        .map(
          (f) =>
            '<a class="card-sm hoverable" href="#' +
            f[3] +
            '"><span class="blue">' +
            icon(f[0]) +
            '</span><h3 class="bold mt-4">' +
            f[1] +
            '</h3><p class="muted small mt-2">' +
            f[2] +
            "</p></a>",
        )
        .join("") +
      "</div></div></div></section>",
  );
}
forms.sos = async (f) => {
  const u = me();
  const { error } = await safeInsert("sos_requests", {
    user_id: u ? u.id : null,
    course: f.course.value,
    subject: f.subject.value,
    text: f.text.value.trim(),
  });
  if (error) {
    if (!u) {
      toast("Entre na sua conta para enviar o pedido de socorro.");
      navigate("/entrar?next=/universitario");
    } else toast("Não foi possível enviar o pedido: " + error.message);
    return;
  }
  S.sosSent = f.subject.value.split(" ")[0];
  render();
};
actions.newSos = () => {
  S.sosSent = null;
  render();
};

/* ================= COMUNIDADE ================= */
function postActions(p) {
  const u = me(),
    liked = u && p.likedBy.indexOf(u.id) >= 0;
  S.open = S.open || {};
  return (
    '<div class="post-actions"><button class="pill-btn' +
    (liked ? " on" : "") +
    '" data-action="like" data-id="' +
    p.id +
    '">★ ' +
    (p.likes + p.likedBy.length) +
    "</button>" +
    '<button class="pill-btn" data-action="toggleReplies" data-id="' +
    p.id +
    '">' +
    (p.baseReplies + p.replies.length) +
    " respostas</button>" +
    '<button class="pill-btn" data-action="replyTo" data-id="' +
    p.id +
    '">Responder</button><button class="link-btn muted ml-auto xs" data-action="reportPost" data-id="' +
    p.id +
    '">Denunciar</button>' +
    (S.open[p.id]
      ? '<div class="replies">' +
        (p.replies.length
          ? ""
          : '<p class="xs muted">Sem respostas detalhadas ainda. Seja o primeiro!</p>') +
        p.replies
          .map(
            (r) =>
              '<div class="reply"><p class="xs bold">' +
              esc(r.author) +
              ' <span class="normal muted">· ' +
              timeAgo(r.at) +
              '</span></p><p class="small mt-1">' +
              esc(r.text) +
              "</p></div>",
          )
          .join("") +
        "</div>"
      : "") +
    (S.replyTo === p.id
      ? '<form class="reply-form" data-form="reply" data-id="' +
        p.id +
        '"><input class="input plain" name="text" placeholder="Escreva sua resposta..." autocomplete="off" required autofocus>' +
        btn("Enviar", { type: "submit" }) +
        "</form>"
      : "") +
    "</div>"
  );
}
/* Carrega grupos, membros, publicações, curtidas e respostas */
async function fetchCommunity() {
  const [groups, members, posts, likes, replies] = await Promise.all([
    supabaseClient.from("groups").select("id, name, description, base_members, created_by").order("name"),
    supabaseClient.from("group_members").select("group_id, user_id"),
    supabaseClient.from("posts").select("*").order("created_at", { ascending: false }),
    supabaseClient.from("post_likes").select("post_id, user_id"),
    supabaseClient.from("post_replies").select("*").order("created_at", { ascending: true }),
  ]).then((all) => all.map(must));
  return {
    groups: (groups || []).map((g) => ({
      id: g.id,
      name: g.name,
      desc: g.description || "",
      baseMembers: g.base_members || 0,
      createdBy: g.created_by,
      members: (members || []).filter((m) => m.group_id === g.id).map((m) => m.user_id),
    })),
    posts: (posts || []).map((p) => ({
      id: p.id,
      author: p.author || "Membro",
      authorId: p.author_id,
      title: p.title || "",
      meta: p.meta || "",
      kind: p.kind,
      likes: p.base_likes || 0,
      likedBy: (likes || []).filter((l) => l.post_id === p.id).map((l) => l.user_id),
      baseReplies: p.base_replies || 0,
      replies: (replies || [])
        .filter((r) => r.post_id === p.id)
        .map((r) => ({ id: r.id, author: r.author || "Membro", text: r.text, at: r.created_at })),
      at: p.created_at,
    })),
  };
}
function communityData() {
  return need("community", fetchCommunity, { groups: [], posts: [] });
}
function findPost(id) {
  const c = DATA.community;
  return c ? c.posts.find((p) => p.id === id) : null;
}
function findGroup(id) {
  const c = DATA.community;
  return c ? c.groups.find((g) => g.id === id) : null;
}
/* Evita cliques repetidos enquanto uma ação da comunidade está salvando */
async function communityBusy(fn) {
  if (S.communityBusy) return;
  S.communityBusy = true;
  try {
    await fn();
  } finally {
    S.communityBusy = false;
  }
}

function pageCommunity() {
  const u = me(),
    data = communityData();
  if (data === undefined) return publicPage(loadingBlock(), "bg-soft");
  const groups = data.groups,
    posts = data.posts;
  const hero = posts.find((p) => p.kind === "duvida") || posts[0];
  const tones = ["violet", "blue", "amber"];
  return publicPage(
    '<div class="container section"><div class="between wrap gap-4"><div><p class="eyebrow blue">COMUNIDADE APRENDER+</p><h1 class="page-title">Aprender também é trocar</h1><p class="muted mt-2">Dúvidas, materiais e encontros com pessoas que estudam o mesmo que você.</p></div><div class="row gap-2">' +
      btn(icon("plus", 16) + " Nova publicação", {
        variant: "secondary",
        action: "newPost",
      }) +
      btn(icon("community") + " Criar grupo", { action: "newGroup" }) +
      "</div></div>" +
      '<div class="community-layout mt-6"><section class="stack">' +
      (hero
        ? '<div class="card featured-q"><p class="eyebrow blue">DÚVIDA DO DIA</p><h2 class="h-md mt-3">' +
          esc(hero.title) +
          '</h2><p class="small muted mt-3">Pergunta por ' +
          esc(hero.author) +
          " · " +
          esc(hero.meta) +
          "</p>" +
          postActions(hero) +
          "</div>"
        : "") +
      posts
        .filter((p) => !hero || p.id !== hero.id)
        .map(
          (p, i) =>
            '<article class="card"><div class="row gap-3">' +
            avatar(p.author, tones[i % 3], "sm") +
            '<div><p class="small bold">' +
            esc(p.author) +
            '</p><p class="xs muted">' +
            (p.kind === "duvida"
              ? "publicou uma dúvida"
              : p.kind === "material"
                ? "compartilhou um material"
                : "marcou um encontro") +
            " · " +
            timeAgo(p.at) +
            '</p></div></div><h3 class="h-md mt-4">' +
            esc(p.title) +
            '</h3><p class="small muted mt-1">' +
            esc(p.meta) +
            "</p>" +
            postActions(p) +
            "</article>",
        )
        .join("") +
      '</section><aside class="stack"><div class="card"><h2 class="h-sm">Grupos para você</h2>' +
      groups
        .map((g) => {
          const joined = u && g.members.indexOf(u.id) >= 0;
          return (
            '<div class="list-row"><p class="bold">' +
            esc(g.name) +
            '</p><p class="xs muted mt-1">' +
            esc(g.desc) +
            " · " +
            (g.baseMembers + g.members.length) +
            ' membros</p><button class="pill-btn mt-3' +
            (joined ? " on green" : "") +
            '" data-action="toggleGroup" data-id="' +
            g.id +
            '">' +
            (joined ? "✓ Participando (sair)" : "Participar do grupo") +
            "</button></div>"
          );
        })
        .join("") +
      '</div><div class="card navy"><span class="gold">' +
      icon("shield") +
      '</span><h2 class="bold mt-4">Comunidade segura</h2><p class="small mt-2 navy-text">Conteúdo moderado, materiais autorais e convivência respeitosa. Use “Denunciar” em qualquer publicação.</p></div></aside></div></div>',
    "bg-soft",
  );
}
function needLogin() {
  if (me()) return false;
  navigate("/entrar?next=/comunidade");
  return true;
}
actions.toggleGroup = (el) => {
  if (needLogin()) return;
  return communityBusy(async () => {
    const u = me(),
      g = findGroup(el.dataset.id);
    if (!g) return;
    const res =
      g.members.indexOf(u.id) >= 0
        ? await supabaseClient.from("group_members").delete().eq("group_id", g.id).eq("user_id", u.id)
        : await supabaseClient.from("group_members").insert({ group_id: g.id, user_id: u.id });
    if (res.error) {
      console.error("Erro ao atualizar grupo:", res.error);
      toast("Não foi possível atualizar sua participação no grupo.");
      return;
    }
    await refresh("community");
  });
};
actions.like = (el) => {
  if (needLogin()) return;
  return communityBusy(async () => {
    const u = me(),
      p = findPost(el.dataset.id);
    if (!p) return;
    const res =
      p.likedBy.indexOf(u.id) >= 0
        ? await supabaseClient.from("post_likes").delete().eq("post_id", p.id).eq("user_id", u.id)
        : await supabaseClient.from("post_likes").insert({ post_id: p.id, user_id: u.id });
    if (res.error) {
      console.error("Erro ao curtir:", res.error);
      toast("Não foi possível registrar sua curtida.");
      return;
    }
    await refresh("community");
  });
};
actions.toggleReplies = (el) => {
  S.open = S.open || {};
  S.open[el.dataset.id] = !S.open[el.dataset.id];
  render();
};
actions.replyTo = (el) => {
  if (needLogin()) return;
  S.replyTo = S.replyTo === el.dataset.id ? null : el.dataset.id;
  render();
};
forms.reply = async (f) => {
  const u = me(),
    p = findPost(f.dataset.id),
    text = f.text.value.trim();
  if (!u || !p || !text) return;
  const { error } = await safeInsert("post_replies", {
    post_id: p.id,
    author: u.name,
    author_id: u.id,
    text: text,
  });
  if (error) {
    toast("Não foi possível enviar sua resposta: " + error.message);
    return;
  }
  S.open = S.open || {};
  S.open[p.id] = true;
  S.replyTo = null;
  await refresh("community");
};
actions.reportPost = (el) => {
  if (needLogin()) return;
  return communityBusy(async () => {
    const u = me(),
      p = findPost(el.dataset.id);
    if (!p) return;
    const { error } = await safeInsert("reports", {
      post_id: p.id,
      target: "Publicação: " + p.title,
      reason: "Denunciada por um membro",
      reporter: u.name,
      reporter_id: u.id,
      status: "aberta",
    });
    if (error) {
      toast("Não foi possível enviar a denúncia: " + error.message);
      return;
    }
    toast("Denúncia enviada para a moderação.");
  });
};
actions.newGroup = () => {
  if (needLogin()) return;
  showModal(() => ({
    title: "Criar grupo de estudo",
    body:
      '<form data-form="newGroup"><input class="input" name="name" placeholder="Nome do grupo" required autofocus><input class="input mt-3" name="desc" placeholder="Curso ou tema (ex.: UFS · Física)">' +
      btn("Criar grupo", { type: "submit", cls: "w-full mt-4" }) +
      "</form>",
  }));
};
forms.newGroup = async (f) => {
  const u = me(),
    name = f.name.value.trim();
  if (!u || !name) return;
  const { data, error } = await safeInsert(
    "groups",
    {
      name: name,
      description: f.desc.value.trim() || "Grupo de estudos",
      base_members: 0,
      created_by: u.id,
    },
    true,
  );
  if (error) {
    toast("Não foi possível criar o grupo: " + error.message);
    return;
  }
  const join = await supabaseClient.from("group_members").insert({ group_id: data.id, user_id: u.id });
  if (join.error) console.error("Grupo criado, mas não foi possível entrar nele:", join.error);
  closeModal();
  toast("Grupo criado! Você já é o primeiro membro.");
  await refresh("community");
};
actions.newPost = () => {
  if (needLogin()) return;
  showModal(() => ({
    title: "Nova publicação",
    body:
      '<form data-form="newPost"><div class="row gap-2">' +
      [
        ["duvida", "Dúvida"],
        ["material", "Material"],
        ["evento", "Encontro"],
      ]
        .map(
          (k, i) =>
            '<label class="check-chip grow"><input type="radio" name="kind" value="' +
            k[0] +
            '"' +
            (i === 0 ? " checked" : "") +
            "><span>" +
            k[1] +
            "</span></label>",
        )
        .join("") +
      '</div><textarea class="input mt-3" name="title" rows="4" placeholder="Escreva sua publicação..." required autofocus></textarea>' +
      btn("Publicar", { type: "submit", cls: "w-full mt-4" }) +
      "</form>",
  }));
};
forms.newPost = async (f) => {
  const u = me(),
    title = f.title.value.trim();
  if (!u || !title) return;
  const { error } = await safeInsert("posts", {
    author: u.name,
    author_id: u.id,
    title: title,
    meta: u.institution || "Comunidade",
    kind: f.kind.value,
    base_likes: 0,
    base_replies: 0,
  });
  if (error) {
    toast("Não foi possível publicar: " + error.message);
    return;
  }
  closeModal();
  toast("Publicação criada.");
  await refresh("community");
};

/* ================= PLANOS / SOCIAL / SOBRE ================= */
function pagePlans() {
  const plans = [
    [
      "Gratuito",
      "R$ 0",
      "Começar agora",
      [
        "Busca e contratação de tutores",
        "Acesso à comunidade",
        "Metas básicas",
      ],
      "/cadastro",
    ],
    [
      "Estudante Premium",
      "R$ 24,90/mês",
      "Testar por 7 dias",
      [
        "Trilha personalizada",
        "Relatórios completos",
        "Assistente de estudos com IA",
        "Descontos em monitorias",
      ],
      "/cadastro",
    ],
    [
      "Tutor Premium",
      "R$ 39,90/mês",
      "Testar por 7 dias",
      [
        "Destaque nas buscas",
        "Agenda e gestão avançadas",
        "Relatório de ganhos",
        "Comissão reduzida",
      ],
      "/cadastro?perfil=tutor",
    ],
  ];
  return publicPage(
    '<section class="band center"><div class="container"><p class="eyebrow blue">PLANOS E PREÇOS</p><h1 class="page-title big">Escolha o apoio ideal para sua jornada</h1><p class="muted lead mx">Comece grátis. Evolua para o Premium quando quiser mais organização e recursos exclusivos.</p></div></section>' +
      '<section class="container section"><div class="grid cols-3">' +
      plans
        .map(
          (p, i) =>
            '<div class="card plan' +
            (i === 1 ? " hot" : "") +
            '">' +
            (i === 1 ? '<span class="plan-tag">MAIS ESCOLHIDO</span>' : "") +
            '<h2 class="h-md">' +
            p[0] +
            '</h2><p class="price-big mt-4">' +
            p[1] +
            "</p>" +
            btn(p[2], {
              to: p[4],
              variant: i === 1 ? "primary" : "secondary",
              cls: "w-full mt-5",
            }) +
            '<div class="stack-s mt-5">' +
            p[3]
              .map(
                (x) =>
                  '<p class="small muted row gap-2"><span class="green-t">' +
                  icon("check", 17) +
                  "</span>" +
                  x +
                  "</p>",
              )
              .join("") +
            "</div></div>",
        )
        .join("") +
      "</div></section>" +
      '<section class="navy-band"><div class="container">' +
      sectionTitle(
        "Modelo sustentável",
        "Educação acessível, impacto duradouro",
        "Comissões por aula, planos opcionais, monitorias coletivas, parcerias institucionais e marketplace de materiais mantêm a plataforma sustentável.",
      ) +
      '<div class="grid cols-5">' +
      [
        "Comissão por aula",
        "Planos Premium",
        "Monitorias coletivas",
        "Parcerias",
        "Materiais autorais",
      ]
        .map(
          (x, i) =>
            '<div class="uni-stat"><span class="uni-n">0' +
            (i + 1) +
            '</span><p class="small bold mt-3">' +
            x +
            "</p></div>",
        )
        .join("") +
      "</div></div></section>",
  );
}
function pageSocial() {
  return publicPage(
    '<section class="green-hero"><div class="container"><p class="eyebrow mint">APRENDER+ SOCIAL</p><h1 class="page-title big light">Talento existe em todo lugar. Oportunidade também deve existir.</h1><p class="lead-lg light">Bolsas, tutoria voluntária e vagas subsidiadas aproximam educação de qualidade de quem mais precisa.</p>' +
      btn("Solicitar apoio educacional", {
        to: "/cadastro",
        variant: "yellow",
        cls: "mt-6",
      }) +
      "</div></section>" +
      '<section class="container section"><div class="grid cols-3">' +
      [
        ["486", "estudantes atendidos"],
        ["3.840", "horas de ensino oferecidas"],
        ["218", "bolsas concedidas"],
      ]
        .map(
          (x) =>
            '<div class="card mint-card"><p class="stat-n big">' +
            x[0] +
            '</p><p class="bold mt-2">' +
            x[1] +
            "</p></div>",
        )
        .join("") +
      "</div>" +
      '<div class="grid cols-2 mt-8 gap-6"><div><h2 class="h-xl">Como funciona</h2>' +
      [
        "Cadastro e análise socioeducacional",
        "Critérios claros e revisão responsável",
        "Concessão conforme disponibilidade",
        "Acompanhamento da evolução",
      ]
        .map(
          (x, i) =>
            '<div class="row gap-4 mt-5"><span class="num-c">' +
            (i + 1) +
            '</span><p class="bold">' +
            x +
            "</p></div>",
        )
        .join("") +
      '</div><div class="card"><span class="green-t">' +
      icon("shield", 32) +
      '</span><h2 class="h-md mt-4">Transparência em primeiro lugar</h2><p class="muted mt-3 lh">Critérios de renda, vínculo escolar, disponibilidade de vagas e compromisso com o programa são avaliados por uma comissão. Relatórios agregados de impacto são publicados periodicamente.</p>' +
      btn("Conhecer os critérios", {
        variant: "secondary",
        action: "criteria",
        cls: "mt-5",
      }) +
      "</div></div></section>",
  );
}
actions.criteria = () =>
  showModal(() => ({
    title: "Critérios do programa",
    body:
      '<ul class="check-list">' +
      [
        "Renda familiar per capita de até 1,5 salário mínimo",
        "Vínculo com escola pública ou instituição federal/estadual",
        "Compromisso de frequência mínima de 75% nas aulas",
        "Relato da dificuldade acadêmica e do objetivo de estudo",
        "Análise por comissão e resposta em até 10 dias úteis",
      ]
        .map(
          (c) =>
            '<li><span class="green-t">' +
            icon("check", 17) +
            "</span>" +
            c +
            "</li>",
        )
        .join("") +
      '</ul><p class="xs muted mt-4">Critérios demonstrativos para o protótipo.</p>' +
      btn("Solicitar apoio", { to: "/cadastro", cls: "w-full mt-4" }),
  }));

function pageInfo() {
  return publicPage(
    '<section class="container narrow section"><p class="eyebrow blue">INSTITUCIONAL</p><h1 class="page-title big">Sobre o Aprender+</h1><p class="lead-lg muted">O Aprender+ conecta estudantes a tutores, monitores e veteranos de Sergipe. Nascemos para tornar o apoio acadêmico acessível, organizado e humano — da escola à universidade.</p>' +
      '<div id="seguranca" class="card soft mt-8"><span class="blue">' +
      icon("shield", 30) +
      '</span><h2 class="h-xl mt-4">Segurança</h2><ul class="check-list mt-4">' +
      [
        "Tutores passam por verificação de identidade e formação antes de aparecer na busca.",
        "Pagamentos intermediados pela plataforma, com repasse ao tutor após a aula.",
        "Comunidade moderada, com denúncia em qualquer publicação.",
        "Você controla seus dados e pode editar ou apagar seu perfil.",
      ]
        .map(
          (x) =>
            '<li><span class="green-t">' +
            icon("check", 18) +
            "</span>" +
            x +
            "</li>",
        )
        .join("") +
      "</ul></div>" +
      '<div id="contato" class="card mt-6"><h2 class="h-xl">Contato</h2><p class="muted mt-2">Dúvidas, parcerias ou sugestões? Escreva para a gente.</p><form class="form-grid mt-5" data-form="contact"><label class="field">Nome<input class="input" name="name" required></label><label class="field">E-mail<input class="input" type="email" name="email" required></label><label class="field full">Mensagem<textarea class="input" name="text" rows="4" required></textarea></label><div class="full">' +
      btn("Enviar mensagem", { type: "submit" }) +
      "</div></form></div></section>",
  );
}
forms.contact = async (f) => {
  const { error } = await safeInsert("contacts", {
    name: f.name.value.trim(),
    email: f.email.value.trim(),
    text: f.text.value.trim(),
  });
  if (error) {
    toast(
      me()
        ? "Não foi possível enviar a mensagem: " + error.message
        : "Não foi possível enviar. Entre na sua conta e tente novamente.",
    );
    return;
  }
  f.reset();
  toast("Mensagem enviada! Responderemos por e-mail.");
};
