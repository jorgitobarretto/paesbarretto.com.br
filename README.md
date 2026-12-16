# Site Paes Barretto · Advocacia e Consultoria

Código do site **paesbarretto.com.br**, pronto para ser publicado no **GitHub Pages**.
Toda alteração enviada ao GitHub é publicada sozinha em cerca de 1 minuto.

---

## Estrutura

```
projeto-site/
├── site/                      ← tudo o que vai para o ar
│   ├── index.html             ← página inicial
│   ├── privacidade.html       ← política de privacidade (LGPD)
│   ├── 404.html               ← página de “não encontrado”
│   ├── artigos/
│   │   ├── index.html         ← lista de artigos (busca e filtros)
│   │   ├── data.json          ← cadastro dos artigos e manuais
│   │   └── *.html             ← um arquivo por artigo
│   ├── biblioteca/
│   │   └── index.html         ← biblioteca ligada ao Google Drive
│   ├── ferramentas/
│   │   └── calculadora-rescisao.html
│   ├── assets/
│   │   ├── css/site.css       ← cores, fontes e visual
│   │   ├── js/site.js         ← menu, tema escuro, formulário, artigos
│   │   ├── js/calculadora.js  ← regras da calculadora
│   │   ├── js/biblioteca.js   ← cartões, busca e leitor da biblioteca
│   │   └── img/               ← ícones, favicon e imagem de compartilhamento
│   ├── sitemap.xml · robots.txt · site.webmanifest
├── modelos/artigo.html        ← modelo para novos artigos
├── integracoes/google-drive/  ← script do Google que lê a pasta da biblioteca
├── .github/workflows/         ← publicação automática no GitHub Pages
├── README.md                  ← este guia
└── PROJETO.md                 ← o que mudou e próximos passos
```

---

## Ver o site no computador

Abra o PowerShell na pasta `projeto-site` e rode:

```powershell
python -m http.server 8080 --directory site
```

Depois acesse **http://localhost:8080** no navegador. Para parar, feche a janela ou aperte `Ctrl + C`.

> Abrir o `index.html` com dois cliques não funciona por completo (os ícones e os artigos precisam de um servidor). Use o comando acima.

---

## Editar o conteúdo

| O que mudar | Onde |
|---|---|
| Textos da página inicial | `site/index.html` (cada seção tem um comentário com o nome, ex.: `ÁREAS DE ATUAÇÃO`) |
| Detalhes de cada área (janelas) | `site/index.html`, no bloco `JANELAS: DETALHES DAS ÁREAS` |
| Perguntas frequentes | `site/index.html`, seção `DÚVIDAS` — e repita a mesma pergunta no bloco `FAQPage` do topo (ajuda no Google) |
| Telefone, WhatsApp e e-mail | Procure e substitua em todos os arquivos `.html` e em `CONFIG`, no topo de `site/assets/js/site.js` |
| Cores e fontes | Variáveis no topo de `site/assets/css/site.css` |
| Materiais da Biblioteca | Na **pasta do Google Drive**: não é preciso mexer no site. Instalação e regras em [`integracoes/google-drive/LEIA-ME.md`](integracoes/google-drive/LEIA-ME.md) |
| Endereço da ponte com o Drive | `bibliotecaApi`, em `CONFIG`, no topo de `site/assets/js/site.js` |
| Foto do advogado | Salve a foto como `site/assets/img/foto-advogado.jpg` e siga o comentário `FOTO:` em `site/index.html` |

---

## Publicar um novo artigo

1. Copie `modelos/artigo.html` para `site/artigos/` com um nome curto, sem acentos, com hífens
   (ex.: `guarda-compartilhada.html`).
2. Troque tudo o que estiver entre `[COLCHETES]` e escreva o texto.
3. Cadastre o artigo em `site/artigos/data.json`, copiando um bloco existente:

```json
{
  "titulo": "Guarda compartilhada: como funciona",
  "area": "Direito de Família",
  "data": "2027-01-15",
  "leitura": "5 min",
  "resumo": "Resumo de uma ou duas frases.",
  "arquivo": "guarda-compartilhada.html",
  "destaque": false,
  "publicado": true
}
```

4. Acrescente o endereço em `site/sitemap.xml`.

O artigo aparece sozinho na página inicial (3 mais recentes), na lista de artigos e no “Leia também”.
Para esconder um artigo sem apagá-lo, use `"publicado": false`.

> Revise cada texto antes de publicar: os artigos levam seu nome e sua inscrição na OAB.

---

## Colocar o site no GitHub (primeira vez)

O GitHub Pages gratuito exige **repositório público**. Por isso, nunca coloque senhas ou tokens nos arquivos (o `.gitignore` já bloqueia os casos mais comuns).

1. **Crie o repositório** em github.com → *New repository* (ex.: `paesbarretto.com.br`). Pode ser o que você já tem.
2. **Envie os arquivos** desta pasta (`projeto-site`). O jeito mais simples é o **GitHub Desktop**:
   *File → Add local repository* → escolha `projeto-site` → *Publish repository*.
3. **Ative o Pages**: no repositório, *Settings → Pages → Build and deployment → Source:* **GitHub Actions**.
   A primeira publicação acontece em seguida (acompanhe na aba *Actions*).
4. **Domínio próprio**: em *Settings → Pages → Custom domain*, digite `paesbarretto.com.br` e salve.
   Marque *Enforce HTTPS* quando a opção ficar disponível.
5. **DNS** (no painel onde o domínio foi registrado, ex.: Registro.br), troque os registros atuais por:

| Tipo | Nome | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | `SEU-USUARIO.github.io` |

A propagação leva de minutos a 24 h. Enquanto isso, o site antigo continua no ar.
Depois que o novo estiver funcionando, o site antigo no Netlify pode ser desativado.

> Recomendado: verifique o domínio na sua conta (*Settings da conta → Pages → Add a domain*), para que ninguém mais possa usá-lo no GitHub.

## Atualizações seguintes

Edite os arquivos, abra o GitHub Desktop, escreva um resumo da mudança e clique em **Commit** e depois **Push**.
O site é republicado sozinho em cerca de 1 minuto.

---

## Cuidados com a publicidade na advocacia

O conteúdo segue o Provimento nº 205/2021 do CFOAB: tom informativo, sem valores de honorários, sem promessa de resultado e sem captação indevida. Ao acrescentar textos, mantenha esse padrão.
