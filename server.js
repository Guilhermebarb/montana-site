require('dotenv').config();
const express  = require('express');
const session  = require('express-session');
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const bcrypt   = require('bcryptjs');
const axios    = require('axios');
const low      = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── PASTAS ────────────────────────────────────────────────────
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const PUBLIC_DIR  = path.join(__dirname, 'public');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);
if (!fs.existsSync(PUBLIC_DIR))  fs.mkdirSync(PUBLIC_DIR);

// ─── BANCO (JSON via lowdb) ────────────────────────────────────
const adapter = new FileSync(path.join(__dirname, 'db.json'));
const db = low(adapter);

db.defaults({
  usuarios: [],
  avisos: [],
  documentos: [],
  galeria: [],
  configuracoes: {}
}).write();

// ─── SEED ──────────────────────────────────────────────────────
function seed() {
  // Admin
  if (!db.get('usuarios').find({ login: process.env.ADMIN_USER || 'admin' }).value()) {
    db.get('usuarios').push({
      id: Date.now(),
      nome: 'Administrador',
      login: process.env.ADMIN_USER || 'admin',
      senha: bcrypt.hashSync(process.env.ADMIN_SENHA || 'montana2026', 10)
    }).write();
    console.log('✅ Usuário admin criado');
  }

  // Síndica
  if (!db.get('usuarios').find({ login: 'sindica' }).value()) {
    db.get('usuarios').push({
      id: Date.now() + 1,
      nome: 'Rosilene Martins',
      login: 'sindica',
      senha: bcrypt.hashSync('sindica2026', 10)
    }).write();
  }

  // Configurações
  const cfg = db.get('configuracoes').value();
  if (!cfg.sindica) {
    db.set('configuracoes', {
      sindica: 'Rosilene Martins',
      sindica_sub: 'Responsável pela administração geral',
      subsindico: 'Simon Pontes',
      subsindico_sub: 'Apoio à administração',
      horario: 'Seg – Sex · 08h às 18h',
      horario_sub: 'Sábados: 09h às 12h',
      empresa: 'Focus Gestão Condominial',
      empresa_tel: '(61) 3037-0700',
      empresa_email1: 'sac@focuscondominios.com.br',
      empresa_email2: 'suporte.ti@focuscondominios.com.br',
      empresa_horario: 'Seg – Sex · 08h15 às 12h00 | 13h20 às 17h00'
    }).write();
  }

  // Avisos de exemplo
  if (!db.get('avisos').value().length) {
    db.get('avisos').push(
      { id: 1, titulo: 'Criação do Espaço Pet — Participe da Votação', badge: 'Votação em Aberto', urgente: true, destaque: true, resumo: 'Aprovado em Assembleia de 15/12/2025. Prazo aberto por 60 dias.', conteudo: 'Conforme aprovado na Assembleia de 15/12/2025, a pauta sobre a criação do Espaço Pet permanece aberta por 60 dias.\n\nComo votar:\n1. Acesse o app Condomob\n2. Assembleias Virtuais\n3. AGE → Item 3 → Votações\n4. Vote: APROVO ou NÃO APROVO', data: '2026-04-17' },
      { id: 2, titulo: 'Manutenção Preventiva — Elevadores Torre B', badge: 'Obras', urgente: false, destaque: false, resumo: 'Serviço programado para os próximos finais de semana.', conteudo: 'Manutenção preventiva nos elevadores da Torre B. Um elevador permanecerá em operação.', data: '2026-04-14' },
      { id: 3, titulo: 'Ata da Assembleia de Dezembro de 2025', badge: 'Assembleia', urgente: false, destaque: false, resumo: 'Disponível para consulta pelos moradores.', conteudo: 'A ata da AGO de 15/12/2025 está disponível. Deliberações: orçamento 2026, Espaço Pet e prestação de contas.', data: '2026-01-10' }
    ).write();
  }

  // Documentos de exemplo
  if (!db.get('documentos').value().length) {
    db.get('documentos').push(
      { id: 1, nome: 'Manual de Boas-Vindas', categoria: 'Documentos Essenciais', arquivo: '', tamanho: 'PDF' },
      { id: 2, nome: 'Convenção do Condomínio', categoria: 'Documentos Essenciais', arquivo: '', tamanho: 'PDF' },
      { id: 3, nome: 'Regimento Interno', categoria: 'Documentos Essenciais', arquivo: '', tamanho: 'PDF' },
      { id: 4, nome: 'Instruções para Reformas', categoria: 'Documentos Essenciais', arquivo: '', tamanho: 'PDF' },
      { id: 5, nome: 'Plantas das Unidades', categoria: 'Plantas e Vagas', arquivo: '', tamanho: 'PDF' },
      { id: 6, nome: 'Mapa de Vagas — Externas', categoria: 'Plantas e Vagas', arquivo: '', tamanho: 'PDF' },
      { id: 7, nome: 'Mapa de Vagas — Subsolo', categoria: 'Plantas e Vagas', arquivo: '', tamanho: 'PDF' }
    ).write();
  }
}
seed();

// ─── MIDDLEWARES ───────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(PUBLIC_DIR));
app.use('/uploads', express.static(UPLOADS_DIR));
app.use(session({
  secret: process.env.SESSION_SECRET || 'montana_secret_2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 8 * 60 * 60 * 1000 }
}));

// ─── MULTER ────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + '-' + Math.random().toString(36).slice(2) + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    cb(null, /jpeg|jpg|png|webp|pdf/i.test(path.extname(file.originalname)));
  }
});

// ─── AUTH MIDDLEWARE ───────────────────────────────────────────
function auth(req, res, next) {
  if (req.session.userId) return next();
  res.status(401).json({ erro: 'Não autorizado' });
}

function fmtBytes(b) {
  if (!b) return 'PDF';
  if (b < 1024*1024) return 'PDF · ' + (b/1024).toFixed(0) + ' KB';
  return 'PDF · ' + (b/(1024*1024)).toFixed(1) + ' MB';
}

// ═══════════════════════════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════════════════════════
app.post('/api/login', (req, res) => {
  const { login, senha } = req.body;
  const user = db.get('usuarios').find({ login }).value();
  if (!user || !bcrypt.compareSync(senha, user.senha))
    return res.status(401).json({ erro: 'Usuário ou senha incorretos' });
  req.session.userId = user.id;
  req.session.userName = user.nome;
  res.json({ ok: true, nome: user.nome });
});

app.post('/api/logout', (req, res) => { req.session.destroy(); res.json({ ok: true }); });

app.get('/api/me', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ ok: false });
  res.json({ ok: true, nome: req.session.userName, id: req.session.userId });
});

// ═══════════════════════════════════════════════════════════════
// AVISOS
// ═══════════════════════════════════════════════════════════════
app.get('/api/avisos', (req, res) => {
  const avisos = db.get('avisos').value();
  res.json([...avisos].sort((a,b) => (b.destaque?1:0)-(a.destaque?1:0) || b.id-a.id));
});

app.post('/api/avisos', auth, (req, res) => {
  const { titulo, badge, urgente, destaque, resumo, conteudo, data } = req.body;
  if (!titulo) return res.status(400).json({ erro: 'Título obrigatório' });
  const novo = { id: Date.now(), titulo, badge: badge||'Avisos', urgente:!!urgente, destaque:!!destaque, resumo:resumo||'', conteudo:conteudo||'', data:data||'' };
  db.get('avisos').push(novo).write();
  res.json({ ok: true, id: novo.id });
});

app.put('/api/avisos/:id', auth, (req, res) => {
  const id = parseInt(req.params.id);
  const { titulo, badge, urgente, destaque, resumo, conteudo, data } = req.body;
  db.get('avisos').find({ id }).assign({ titulo, badge, urgente:!!urgente, destaque:!!destaque, resumo, conteudo, data }).write();
  res.json({ ok: true });
});

app.delete('/api/avisos/:id', auth, (req, res) => {
  db.get('avisos').remove({ id: parseInt(req.params.id) }).write();
  res.json({ ok: true });
});

// ═══════════════════════════════════════════════════════════════
// DOCUMENTOS
// ═══════════════════════════════════════════════════════════════
app.get('/api/documentos', (req, res) => {
  res.json(db.get('documentos').value());
});

app.post('/api/documentos', auth, upload.single('arquivo'), (req, res) => {
  const { nome, categoria } = req.body;
  if (!nome) return res.status(400).json({ erro: 'Nome obrigatório' });
  const doc = { id: Date.now(), nome, categoria: categoria||'Documentos Essenciais', arquivo: req.file?.filename||'', tamanho: req.file ? fmtBytes(req.file.size) : 'PDF' };
  db.get('documentos').push(doc).write();
  res.json({ ok: true });
});

app.put('/api/documentos/:id', auth, upload.single('arquivo'), (req, res) => {
  const id = parseInt(req.params.id);
  const { nome, categoria } = req.body;
  const doc = db.get('documentos').find({ id }).value();
  if (!doc) return res.status(404).json({ erro: 'Não encontrado' });
  const upd = { nome, categoria };
  if (req.file) {
    if (doc.arquivo) { const f = path.join(UPLOADS_DIR, doc.arquivo); if (fs.existsSync(f)) fs.unlinkSync(f); }
    upd.arquivo = req.file.filename;
    upd.tamanho = fmtBytes(req.file.size);
  }
  db.get('documentos').find({ id }).assign(upd).write();
  res.json({ ok: true });
});

app.delete('/api/documentos/:id', auth, (req, res) => {
  const id = parseInt(req.params.id);
  const doc = db.get('documentos').find({ id }).value();
  if (doc?.arquivo) { const f = path.join(UPLOADS_DIR, doc.arquivo); if (fs.existsSync(f)) fs.unlinkSync(f); }
  db.get('documentos').remove({ id }).write();
  res.json({ ok: true });
});

// ═══════════════════════════════════════════════════════════════
// GALERIA
// ═══════════════════════════════════════════════════════════════
app.get('/api/galeria', (req, res) => {
  const fotos = db.get('galeria').value();
  res.json([...fotos].sort((a,b) => (b.destaque?1:0)-(a.destaque?1:0)));
});

app.post('/api/galeria', auth, upload.array('imagens', 20), (req, res) => {
  if (!req.files?.length) return res.status(400).json({ erro: 'Selecione ao menos uma imagem' });
  const { legenda, assunto, destaque } = req.body;
  const album = (assunto || legenda || 'Geral').trim();
  req.files.forEach((f, i) => {
    db.get('galeria').push({ id: Date.now()+i, arquivo: f.filename, legenda: legenda||f.originalname.replace(/\.[^.]+$/, ''), assunto: album, destaque: !!destaque && i===0 }).write();
  });
  res.json({ ok: true, total: req.files.length });
});

app.delete('/api/galeria/:id', auth, (req, res) => {
  const id = parseInt(req.params.id);
  const foto = db.get('galeria').find({ id }).value();
  if (foto?.arquivo) { const f = path.join(UPLOADS_DIR, foto.arquivo); if (fs.existsSync(f)) fs.unlinkSync(f); }
  db.get('galeria').remove({ id }).write();
  res.json({ ok: true });
});

// ═══════════════════════════════════════════════════════════════
// CONFIGURAÇÕES
// ═══════════════════════════════════════════════════════════════
app.get('/api/configuracoes', (req, res) => res.json(db.get('configuracoes').value()));

app.post('/api/configuracoes', auth, (req, res) => {
  db.set('configuracoes', { ...db.get('configuracoes').value(), ...req.body }).write();
  res.json({ ok: true });
});

app.post('/api/configuracoes/imagem', auth, upload.single('imagem'), (req, res) => {
  const { campo } = req.body;
  const campos = ['imagem_hero', 'imagem_docs', 'imagem_aviso'];
  if (!campos.includes(campo)) return res.status(400).json({ erro: 'Campo inválido' });
  if (!req.file) return res.status(400).json({ erro: 'Selecione uma imagem' });
  const cfg = db.get('configuracoes').value();
  // Remove arquivo antigo se existir
  if (cfg[campo]) { const f = path.join(UPLOADS_DIR, cfg[campo]); if (fs.existsSync(f)) fs.unlinkSync(f); }
  db.set(`configuracoes.${campo}`, req.file.filename).write();
  res.json({ ok: true, arquivo: req.file.filename });
});

// ═══════════════════════════════════════════════════════════════
// USUÁRIOS
// ═══════════════════════════════════════════════════════════════
app.get('/api/usuarios', auth, (req, res) => {
  res.json(db.get('usuarios').map(u => ({ id:u.id, nome:u.nome, login:u.login })).value());
});

app.post('/api/usuarios', auth, (req, res) => {
  const { nome, login, senha } = req.body;
  if (!nome||!login||!senha) return res.status(400).json({ erro: 'Preencha todos os campos' });
  if (db.get('usuarios').find({ login }).value()) return res.status(400).json({ erro: 'Login já existe' });
  db.get('usuarios').push({ id: Date.now(), nome, login, senha: bcrypt.hashSync(senha, 10) }).write();
  res.json({ ok: true });
});

app.delete('/api/usuarios/:id', auth, (req, res) => {
  const id = parseInt(req.params.id);
  if (id === req.session.userId) return res.status(400).json({ erro: 'Não pode excluir seu próprio usuário' });
  db.get('usuarios').remove({ id }).write();
  res.json({ ok: true });
});

// ═══════════════════════════════════════════════════════════════
// CONTATO
// ═══════════════════════════════════════════════════════════════
app.post('/api/contato', async (req, res) => {
  const { nome, unidade, email, assunto, mensagem } = req.body;
  if (!nome||!email||!mensagem) return res.status(400).json({ erro: 'Preencha os campos obrigatórios' });
  const cfg = db.get('configuracoes').value();
  const destino = process.env.EMAIL_DESTINO || cfg.empresa_email1;
  try {
    await axios.post(
      `https://api.mailgun.net/v3/${process.env.MAILGUN_DOMAIN}/messages`,
      new URLSearchParams({ from: `Montana Residencial <mailgun@${process.env.MAILGUN_DOMAIN}>`, to: destino, subject: `[Montana] ${assunto||'Contato'} — ${nome}`, text: `Nome: ${nome}\nUnidade: ${unidade||'—'}\nE-mail: ${email}\nAssunto: ${assunto||'—'}\n\n${mensagem}` }),
      { auth: { username: 'api', password: process.env.MAILGUN_API_KEY } }
    );
  } catch(e) { console.error('Mailgun:', e.message); }
  res.json({ ok: true });
});

// ═══════════════════════════════════════════════════════════════
// ROTAS HTML
// ═══════════════════════════════════════════════════════════════
app.get('/', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin.html')));
app.get('/admin.html', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin.html')));

app.listen(PORT, () => {
  console.log(`\n🏔️  Montana Residencial → http://localhost:${PORT}`);
  console.log(`📋 Painel admin      → http://localhost:${PORT}/admin`);
  console.log(`👤 Login: admin / montana2026\n`);
});
