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
│   ├── biblioteca/
│   │   └── index.html         ← biblioteca ligada ao Google Drive
│   ├── ferramentas/
│   │   ├── calculadora-rescisao.html
│   │   └── escala-5x2.html    ← gerador de escala 5x2 (EC 141/2026)
│   ├── assets/
│   │   ├── css/site.css       ← cores, fontes e visual
│   │   ├── js/site.js         ← menu, tema escuro, formulário e configurações
│   │   ├── js/calculadora.js  ← regras da calculadora
│   │   ├── js/escala-motor.js ← regras e montagem da escala 5x2
│   │   ├── js/escala.js       ← telas do gerador de escala
│   │   ├── js/biblioteca.js   ← cartões, busca e leitor da biblioteca
│   │   └── img/               ← ícones, favicon e imagem de compartilhamento
│   ├── sitemap.xml · robots.txt · site.webmanifest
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

> Abrir o `index.html` com dois cliques não funciona por completo (os ícones e a biblioteca precisam de um servidor). Use o comando acima.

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
| Regras da escala 5x2 (datas da EC 141/2026, feriados, limites de horas, textos dos alertas) | `site/assets/js/escala-motor.js` (as datas ficam em `INICIO_42` e `INICIO_40`; os feriados nacionais em `feriadosDoAno`) |
| Textos e passos do gerador de escala | `site/ferramentas/escala-5x2.html` e `site/assets/js/escala.js` |
| Foto do advogado | Salve a foto como `site/assets/img/foto-advogado.jpg` e siga o comentário `FOTO:` em `site/index.html` |

---

## Publicar na Biblioteca

Não é preciso mexer no site: coloque o arquivo na pasta do Google Drive ligada à Biblioteca. Ele aparece em até 10 minutos. As regras da pasta (áreas, capas, resumos e destaques) e a instalação estão em [`integracoes/google-drive/LEIA-ME.md`](integracoes/google-drive/LEIA-ME.md).

> Revise cada material antes de colocar na pasta: o que está na Biblioteca aparece ao lado do seu nome e da sua inscrição na OAB.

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
5. **DNS** (no Registro.br, que é onde fica a zona do domínio): troque só os registros do site.

   **Apague** os que apontam para o Netlify:

| Tipo | Nome | Valor atual |
|---|---|---|
| A | @ | 75.2.60.5 |
| CNAME | www | apex-loadbalancer.netlify.com |

   **Crie** os do GitHub Pages:

| Tipo | Nome | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | jorgitobarretto.github.io |
| TXT | _github-pages-challenge-jorgitobarretto | d4264dc71b946ae6ef916ce33f53d0 |

   O TXT verifica o domínio na conta do GitHub (*Settings da conta → Pages → Verified domains*): depois
   da propagação, clique em **Verify** lá. Isso impede que outra conta publique um site com este domínio.

   **Não mexa** nos registros do e-mail (Zoho): MX `mx.zoho.com`, `mx2.zoho.com` e `mx3.zoho.com`,
   o TXT do SPF (`v=spf1 include:zohomail.com ~all`), os TXT de verificação da Zoho e qualquer `_domainkey`.
   Apagá-los faz o e-mail do escritório parar.

A propagação leva de minutos a 24 h. Enquanto isso, o site antigo continua no ar.
Quando *Settings → Pages* mostrar a verificação de DNS concluída, marque **Enforce HTTPS**
(o certificado pode levar até 1 h para sair). Depois que o novo estiver funcionando, o site antigo
no Netlify pode ser desativado.

## Atualizações seguintes

Edite os arquivos, abra o GitHub Desktop, escreva um resumo da mudança e clique em **Commit** e depois **Push**.
O site é republicado sozinho em cerca de 1 minuto.

---

## Cuidados com a publicidade na advocacia

O conteúdo segue o Provimento nº 205/2021 do CFOAB: tom informativo, sem valores de honorários, sem promessa de resultado e sem captação indevida. Ao acrescentar textos, mantenha esse padrão.
