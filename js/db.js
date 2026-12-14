/* Banco de dados simples em localStorage.
   Cada "tabela" é um array de objetos com id. API: db.all, get, insert, update, updateWhere, remove, reset, snapshot.
   Para usar um servidor de verdade no futuro, só este arquivo precisa mudar. */
const DB_KEY = "aprender:vanilla:v1";

function uid(prefix) { return prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function makeSeed() {
  const now = new Date();
  const day = (n) => toISO(addDays(now, n));
  const monthsAgo = (m, d) => toISO(new Date(now.getFullYear(), now.getMonth() - m, d || 10));
  const stamp = (min) => new Date(now.getTime() - min * 60000).toISOString();
  const weekdays = { days: ["Seg", "Ter", "Qua", "Qui", "Sex"], start: "08:00", end: "20:00" };

  const base = (u) => Object.assign({ phone: "", city: "Aracaju, SE", institution: "", course: "", bio: "", status: "ativo", createdAt: monthsAgo(1), tone: "blue" }, u);
  const student = (id, name, email, inst, course, extra) => base(Object.assign({
    id: id, role: "student", name: name, email: email, password: "12345678", institution: inst, course: course,
    goal: "Melhorar minhas notas e manter constância nos estudos.", weeklyGoal: 5, streak: 3, progress: {},
    studyMinutes: [0, 0, 0, 0, 0, 0, 0], favorites: [], tone: "sky",
  }, extra || {}));

  const UFS = "Universidade Federal de Sergipe (UFS)", UNIT = "Universidade Tiradentes (UNIT)", IFS = "Instituto Federal de Sergipe (IFS)";
  const users = [
    base({ id: "u-admin", role: "admin", name: "Administrador Aprender+", email: "admin@aprender.com", password: "admin123", institution: "Aprender+", jobTitle: "Coordenação da plataforma", createdAt: monthsAgo(8), tone: "slate", bio: "Responsável pela operação, verificações de tutores e moderação da comunidade." }),
    student("s-joao", "João Carvalho", "joao@exemplo.com", UFS, "Ciência da Computação", { createdAt: monthsAgo(4), streak: 12, phone: "(79) 99999-0001", progress: { "Cálculo I": 72, "Programação": 58, "Física": 84 }, studyMinutes: [42, 65, 38, 82, 74, 55, 90], goal: "Passar em Cálculo I e fechar o semestre com média acima de 8." }),
    student("s-beatriz", "Beatriz Nunes", "beatriz@exemplo.com", UFS, "Matemática", { createdAt: monthsAgo(6) }),
    student("s-guilherme", "Guilherme Silva", "guilherme@exemplo.com", UNIT, "Engenharia Civil", { createdAt: monthsAgo(5) }),
    student("s-camila", "Camila Ribeiro", "camila@exemplo.com", UFS, "Química", { createdAt: monthsAgo(3) }),
    student("s-amanda", "Amanda Freire", "amanda@exemplo.com", IFS, "Informática", { createdAt: monthsAgo(0, 2) }),
    student("s-daniel", "Daniel Costa", "daniel@exemplo.com", UNIT, "Engenharia de Produção", { createdAt: monthsAgo(0, 1) }),
    student("s-carlos", "Carlos Eduardo", "carlos@exemplo.com", UNIT, "Direito", { createdAt: monthsAgo(0, 1) }),
    base({ id: "t-marina", role: "tutor", name: "Marina Oliveira", email: "marina@exemplo.com", password: "12345678", institution: UFS, course: "Mestrado em Matemática", phone: "(79) 99999-0002",
      headline: "Mestranda em Matemática · UFS", subjects: ["Cálculo", "Álgebra", "Matemática básica"], levels: ["Ensino médio", "Graduação"], price: 48, rating: 4.9, reviews: 87, online: true, verified: true,
      lessonsGiven: 584, pixKey: "marina@exemplo.com", createdAt: monthsAgo(8), availability: { days: ["Seg", "Ter", "Qua", "Qui"], start: "08:00", end: "20:00" }, tone: "blue",
      bio: "Acredito que matemática não precisa ser um bicho de sete cabeças. Há quatro anos ajudo estudantes a construir confiança e entender os conceitos por trás das fórmulas, com exemplos práticos e um plano adaptado ao ritmo de cada pessoa.",
      testimonials: [{ author: "Camila R.", text: "Marina explica com muita calma e usa exemplos que fazem sentido.", stars: 5 }, { author: "Gustavo A.", text: "Consegui melhorar minha nota em Cálculo em um mês.", stars: 5 }] }),
    base({ id: "t-lucas", role: "tutor", name: "Lucas Santos", email: "lucas@exemplo.com", password: "12345678", institution: UFS, course: "Engenharia de Computação", headline: "Engenharia de Computação · UFS",
      subjects: ["Programação", "Algoritmos"], levels: ["Graduação"], price: 42, rating: 4.8, reviews: 64, online: true, verified: true, lessonsGiven: 310, pixKey: "lucas@exemplo.com", availability: weekdays, createdAt: monthsAgo(7), tone: "amber",
      bio: "Desenvolvedor e monitor de Algoritmos. Gosto de ensinar lógica de programação resolvendo problemas reais, passo a passo.", testimonials: [{ author: "Rafael M.", text: "Finalmente entendi recursão. Aulas muito práticas!", stars: 5 }] }),
    base({ id: "t-ana", role: "tutor", name: "Ana Beatriz", email: "ana@exemplo.com", password: "12345678", institution: IFS, course: "Licenciatura em Química", headline: "Licenciada em Química · IFS",
      subjects: ["Química", "Física"], levels: ["Ensino médio", "Graduação"], price: 55, rating: 5.0, reviews: 52, online: false, verified: true, lessonsGiven: 205, pixKey: "ana@exemplo.com",
      availability: { days: ["Ter", "Qui", "Sáb"], start: "09:00", end: "17:00" }, createdAt: monthsAgo(7), tone: "emerald",
      bio: "Professora de Química e Física com foco em ENEM e primeiros períodos de graduação.", testimonials: [{ author: "Lara M.", text: "Química virou minha matéria favorita.", stars: 5 }] }),
    base({ id: "t-rafael", role: "tutor", name: "Rafael Menezes", email: "rafael@exemplo.com", password: "12345678", institution: UNIT, course: "Ciência da Computação", headline: "Ciência da Computação · UNIT",
      subjects: ["Banco de Dados", "Python", "Programação"], levels: ["Graduação"], price: 46, rating: 4.9, reviews: 41, online: true, verified: true, lessonsGiven: 150, pixKey: "rafael@exemplo.com", availability: weekdays, createdAt: monthsAgo(6), tone: "violet",
      bio: "Apaixonado por dados. Ajudo com modelagem, SQL e Python para quem está começando ou precisa recuperar a matéria.", testimonials: [{ author: "Camila S.", text: "Normalização nunca mais será um problema!", stars: 5 }] }),
    base({ id: "t-livia", role: "tutor", name: "Lívia Rocha", email: "livia@exemplo.com", password: "12345678", institution: IFS, course: "Letras - Inglês", headline: "Letras Inglês · IFS",
      subjects: ["Inglês", "Redação"], levels: ["Ensino médio", "Graduação"], price: 38, rating: 4.7, reviews: 23, online: true, verified: true, lessonsGiven: 80, pixKey: "livia@exemplo.com", availability: weekdays, createdAt: monthsAgo(0, 3), tone: "rose",
      bio: "Conversação em inglês e correção de redações para ENEM e concursos.", testimonials: [] }),
    base({ id: "t-fernanda", role: "tutor", name: "Fernanda Lima", email: "fernanda@exemplo.com", password: "12345678", institution: UFS, course: "Física", status: "em_analise", verified: false,
      headline: "Física · UFS", subjects: ["Física"], levels: ["Graduação"], price: 40, rating: 0, reviews: 0, online: true, lessonsGiven: 0, pixKey: "", availability: weekdays, createdAt: monthsAgo(0, 1), tone: "cyan", bio: "Monitora de Física I e II.", testimonials: [] }),
  ];

  const lessons = []; let n = 0;
  const lesson = (studentId, tutorId, subject, date, time, price, status, extra) => {
    lessons.push(Object.assign({ id: "l-" + (++n), studentId: studentId, tutorId: tutorId, subject: subject, modality: "Aula individual · Online", date: date, time: time, price: price, status: status, createdAt: date }, extra || {}));
  };
  lesson("s-joao", "t-marina", "Cálculo I", day(0), "18:00", 48, "agendada");
  lesson("s-joao", "t-lucas", "Programação", day(2), "16:00", 42, "agendada");
  lesson("s-joao", "t-ana", "Física", day(4), "10:00", 55, "agendada");
  lesson("s-joao", "t-marina", "Álgebra Linear", day(-4), "15:00", 48, "concluida");
  lesson("s-joao", "t-marina", "Cálculo I", day(-7), "18:00", 48, "concluida", { rated: true });
  lesson("s-joao", "t-ana", "Física", day(-10), "10:00", 55, "concluida", { rated: true });
  lesson("s-joao", "t-lucas", "Programação", day(-2), "16:00", 42, "concluida", { rated: true });
  lesson("s-beatriz", "t-marina", "Álgebra Linear", day(0), "09:00", 48, "concluida");
  lesson("s-guilherme", "t-marina", "Cálculo II", day(0), "14:00", 48, "agendada");
  const pool = ["s-beatriz", "s-guilherme", "s-joao", "s-camila", "s-carlos"];
  [4, 5, 5, 7, 6, 8].forEach((count, idx) => {
    const m = 5 - idx;
    for (let i = 0; i < count; i++) {
      const d = m === 0 ? Math.min(i + 1, Math.max(1, now.getDate() - 1)) : 3 + i * 3;
      lesson(pool[(i + idx) % pool.length], "t-marina", i % 2 ? "Cálculo I" : "Álgebra Linear", monthsAgo(m, d), "10:00", 48, "concluida");
    }
  });
  [["t-lucas", "Programação", 42], ["t-rafael", "Banco de Dados", 46], ["t-ana", "Química", 55]].forEach((x, k) => {
    for (let m = 3; m >= 0; m--) lesson(pool[(k + m) % pool.length], x[0], x[1], monthsAgo(m, 4 + k), "11:00", x[2], "concluida");
  });
  lesson("s-camila", "t-lucas", "Algoritmos", monthsAgo(1, 20), "14:00", 42, "cancelada");

  return {
    users: users, lessons: lessons,
    messages: [
      { id: "m-1", fromId: "t-marina", toId: "s-joao", text: "Oi, João! Já deixei a lista de revisão disponível.", at: stamp(90), read: false },
      { id: "m-2", fromId: "t-lucas", toId: "s-joao", text: "Até quinta! Leve suas dúvidas de arrays.", at: stamp(600), read: true },
      { id: "m-3", fromId: "t-ana", toId: "s-joao", text: "Ótimo progresso nas últimas aulas!", at: stamp(1500), read: true },
    ],
    requests: [
      { id: "r-1", tutorId: "t-marina", studentId: "s-amanda", subject: "Cálculo I", perWeek: 2, status: "pendente" },
      { id: "r-2", tutorId: "t-marina", studentId: "s-daniel", subject: "Álgebra Linear", perWeek: 2, status: "pendente" },
    ],
    activities: [
      { id: "a-1", studentId: "s-joao", title: "Lista 04 — Limites", subject: "Cálculo I", due: day(1), done: false },
      { id: "a-2", studentId: "s-joao", title: "Desafio de arrays", subject: "Programação", due: day(3), done: false },
      { id: "a-3", studentId: "s-joao", title: "Revisão de cinemática", subject: "Física", due: day(5), done: false },
    ],
    groups: [
      { id: "g-1", name: "Cálculo sem Pânico", desc: "UFS · Engenharias", baseMembers: 184, members: [] },
      { id: "g-2", name: "Dev Sergipe", desc: "UFS + UNIT · Computação", baseMembers: 326, members: [] },
      { id: "g-3", name: "Revisão ENEM Aracaju", desc: "Ensino médio", baseMembers: 512, members: [] },
    ],
    posts: [
      { id: "p-1", author: "Lara M.", title: "Por que o limite de sen(x)/x é 1 quando x tende a zero?", meta: "Cálculo I · UFS", kind: "duvida", likes: 18, likedBy: [], baseReplies: 9, at: stamp(30), replies: [
        { id: "pr-1", author: "Marina Oliveira", text: "Pense no círculo unitário: para x pequeno, sen(x) e o arco x ficam quase iguais. O teorema do confronto formaliza isso.", at: stamp(20) },
        { id: "pr-2", author: "Rafael M.", text: "Dá para ver numericamente também: teste x = 0,1; 0,01; 0,001.", at: stamp(12) },
        { id: "pr-3", author: "Beatriz N.", text: "A prova usa a desigualdade sen(x) < x < tan(x).", at: stamp(5) } ] },
      { id: "p-2", author: "Rafael M.", title: "Como organizei meus estudos para a prova de Algoritmos", meta: "Material compartilhado", kind: "material", likes: 24, likedBy: [], baseReplies: 8, replies: [], at: stamp(120) },
      { id: "p-3", author: "Grupo Engenharias UFS", title: "Encontro de revisão — Física I", meta: "Quinta, 17h · Biblioteca Central", kind: "evento", likes: 11, likedBy: [], baseReplies: 3, replies: [], at: stamp(240) },
      { id: "p-4", author: "Camila S.", title: "Alguém consegue explicar normalização em BD?", meta: "Banco de Dados", kind: "duvida", likes: 4, likedBy: [], baseReplies: 7, replies: [], at: stamp(360) },
    ],
    reports: [
      { id: "rp-1", target: "Material: Resumo de Cálculo II", reason: "Possível cópia de material protegido", reporter: "Marina Oliveira", status: "aberta", at: stamp(300) },
      { id: "rp-2", target: "Comentário em Dev Sergipe", reason: "Linguagem inadequada", reporter: "Lucas Santos", status: "aberta", at: stamp(900) },
      { id: "rp-3", target: "Publicação: Vendo respostas de prova", reason: "Oferta de fraude acadêmica", reporter: "Camila Ribeiro", status: "aberta", at: stamp(1800) },
    ],
    withdrawals: [{ id: "w-1", tutorId: "t-marina", amount: 800, at: toISO(addDays(now, -15)) }],
    sos: [], contacts: [],
  };
}

const TABLES = ["users", "lessons", "messages", "requests", "activities", "groups", "posts", "reports", "withdrawals", "sos", "contacts"];

const db = (function () {
  let cache = load();
  function persist() { try { localStorage.setItem(DB_KEY, JSON.stringify(cache)); } catch (e) { /* segue em memória */ } }
  function load() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) { const p = JSON.parse(raw); if (p && Array.isArray(p.users)) { TABLES.forEach((t) => { if (!p[t]) p[t] = []; }); return p; } }
    } catch (e) { /* dados corrompidos: recria */ }
    const seed = makeSeed();
    try { localStorage.setItem(DB_KEY, JSON.stringify(seed)); } catch (e) { /* ignore */ }
    return seed;
  }
  return {
    all: (t) => cache[t],
    get: (t, id) => (id ? cache[t].find((r) => r.id === id) : undefined),
    insert(t, row) {
      const full = Object.assign({}, row, { id: row.id || uid(t.slice(0, 2)) });
      cache[t] = cache[t].concat([full]); persist(); return full;
    },
    update(t, id, patch) { cache[t] = cache[t].map((r) => (r.id === id ? Object.assign({}, r, patch) : r)); persist(); },
    updateWhere(t, pred, patch) { cache[t] = cache[t].map((r) => (pred(r) ? Object.assign({}, r, patch) : r)); persist(); },
    remove(t, id) { cache[t] = cache[t].filter((r) => r.id !== id); persist(); },
    snapshot: () => cache,
    reset() { cache = makeSeed(); persist(); },
  };
})();
