# Montana Residencial — Site + Painel Admin

## Instalação

**1.** Instale o Node.js em [nodejs.org](https://nodejs.org) (versão 18 ou superior)

**2.** Extraia a pasta `montana` em qualquer lugar do computador

**3.** Abra o terminal (CMD ou PowerShell) dentro da pasta `montana` e execute:
```
npm install
```

**4.** Inicie o servidor:
```
npm start
```

**5.** Acesse no navegador:
- **Site:** http://localhost:3000
- **Painel admin:** http://localhost:3000/admin

---

## Credenciais padrão

| Usuário | Senha |
|---------|-------|
| admin | montana2026 |
| sindica | sindica2026 |

---

## Configurar e-mail de contato (.env)

Edite o arquivo `.env`:
```
MAILGUN_API_KEY=sua_chave_aqui
EMAIL_DESTINO=email@dominio.com
```

---

## Estrutura de pastas

```
montana/
├── server.js        ← servidor
├── package.json
├── .env             ← configurações
├── db.json          ← banco (criado automaticamente)
├── uploads/         ← PDFs e fotos
└── public/
    ├── index.html   ← site
    └── admin.html   ← painel
```

---

## Rodar automaticamente (Windows)

Instale o PM2:
```
npm install -g pm2
pm2 start server.js --name montana
pm2 startup
pm2 save
```
