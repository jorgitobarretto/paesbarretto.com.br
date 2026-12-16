# Biblioteca do site ligada ao Google Drive

A página **Biblioteca** do site (`/biblioteca/`) mostra os arquivos de uma pasta do seu Google Drive. Para isso, um pequeno programa do Google, o **Apps Script**, lê a pasta e entrega a lista ao site.

Depois de instalado, você não mexe mais no site: **coloca o arquivo na pasta do Drive e ele aparece na Biblioteca em até 10 minutos.**

```
Pasta do Drive  →  Apps Script (só leitura)  →  Página Biblioteca do site
```

A instalação leva uns 15 minutos e é feita uma vez só.

---

## 1. Organize a pasta

Use a pasta **Biblioteca**, que fica em *Paes Barretto Advocacia e Consultoria*, ou crie uma nova. Siga estas regras:

| Na pasta do Drive | No site |
|---|---|
| Cada **subpasta** (ex.: `Trabalhista`, `Previdenciário`) | Vira uma **área** com botão de filtro |
| Uma subpasta dentro da área (ex.: `Trabalhista/Rescisão`) | Vira o **tema**, mostrado ao lado da área |
| Arquivos soltos na pasta principal | Ficam na área **Geral** |
| O **mesmo nome** em formatos diferentes (ex.: `Justa causa.pdf` e `Justa causa.docx`) | Um único material, com um botão de download para cada formato |
| Uma imagem chamada **`Capa - <nome do material>`** (ex.: `Capa - Hipóteses de Justa Causa.png`) | Vira a **capa** daquele material. Sem essa imagem, o site mostra a 1ª página do PDF ou uma capa desenhada com o título |
| A **descrição** do arquivo no Drive (botão direito → *Informações do arquivo* → *Detalhes* → *Descrição*) | Aparece como **resumo** |
| Arquivo marcado com **estrela** no Drive | Aparece **primeiro**, com o selo *Destaque* |
| Arquivo adicionado há menos de 30 dias | Ganha o selo *Novo* |

Formatos aceitos: PDF, Word, Google Docs, Google Planilhas, Google Apresentações, Excel, PowerPoint, EPUB, imagens, áudio, vídeo e ZIP. Atalhos e formulários do Google não entram.

> **Tudo o que estiver dentro da pasta fica público.** Deixe rascunhos e documentos de clientes fora dela. Publique só materiais que você pode compartilhar: textos próprios ou de autores que autorizaram, e atos oficiais (leis, decisões judiciais), que não têm proteção de direito autoral (Lei 9.610/98, art. 8º, IV).

## 2. Compartilhe a pasta

1. No Drive, clique com o botão direito na pasta → **Compartilhar** → **Compartilhar**.
2. Em **Acesso geral**, escolha **Qualquer pessoa com o link** e deixe como **Leitor**.
3. Clique em **Concluído**.

Sem isso, o visitante vê a lista, mas o Google pede login quando ele tenta abrir um arquivo.

## 3. Crie o Apps Script

1. Abra **https://script.google.com** com a conta dona da pasta e clique em **Novo projeto**.
2. Clique em *Projeto sem título*, no alto, e renomeie para **Biblioteca do site**.
3. Apague todo o conteúdo do arquivo `Código.gs` e cole o conteúdo de [`biblioteca.gs`](biblioteca.gs).
4. Na linha `var PASTA_ID = 'COLE_AQUI_O_ID_DA_PASTA';`, troque o texto entre aspas pelo código da pasta. Ele é o trecho do endereço da pasta que vem depois de `/folders/`.
5. Clique no disquete (**Salvar**).

## 4. Limite o script a "somente leitura" (recomendado)

1. No menu da esquerda, clique na engrenagem (**Configurações do projeto**).
2. Marque **Mostrar arquivo de manifesto "appsscript.json" no editor**.
3. Volte ao editor (ícone `< >`), abra o `appsscript.json` e troque todo o conteúdo pelo do arquivo [`appsscript.json`](appsscript.json) desta pasta.
4. Salve.

## 5. Teste e autorize

1. No alto do editor, escolha a função **testar** e clique em **Executar**.
2. Clique em **Revisar permissões** e escolha a sua conta.
3. Vai aparecer **"O Google não verificou este app"**. Isso é normal, porque o app é seu e não foi publicado para outras pessoas. Clique em **Avançado** → **Acessar Biblioteca do site (não seguro)** → **Permitir**.
4. O registro de execução, embaixo, lista os arquivos encontrados. Se aparecer erro, confira o `PASTA_ID`.

O Google descreve a permissão como "ver todos os arquivos do Drive", porque não consegue limitar o acesso a uma pasta só. O código acima, curto e aberto, só lê a pasta do `PASTA_ID` e não altera nada.

## 6. Publique o script

1. Clique em **Implantar** → **Nova implantação**.
2. Na engrenagem ao lado de *Selecionar tipo*, escolha **App da Web**.
3. Em *Descrição*, escreva `Biblioteca do site`. Em **Executar como**, escolha **Eu**. Em **Quem pode acessar**, escolha **Qualquer pessoa**.
4. Clique em **Implantar** e copie o **URL do app da Web**. Ele termina em `/exec`.

Para conferir, abra esse endereço no navegador. Deve aparecer um texto que começa com `{"versao":1,...`.

## 7. Ligue o site ao script

Mande o endereço `/exec` para o Claude, ou cole você mesmo em `site/assets/js/site.js`:

```js
bibliotecaApi: 'https://script.google.com/macros/s/.../exec'
```

Depois, publique a alteração no GitHub. A Biblioteca passa a mostrar os arquivos da pasta.

---

## No dia a dia

- **Publicar um material:** coloque o arquivo na pasta ou na subpasta da área. Ele aparece em até 10 minutos.
- **Tirar do ar:** tire o arquivo da pasta ou mande para a lixeira.
- **Atualizar a lista na hora:** abra o endereço `/exec` com `?atualizar=1` no final.
- **Link direto para um material:** na janela de leitura, use **Copiar link** ou **Enviar** (WhatsApp).

## Se precisar mudar o script

Edite, salve e vá em **Implantar** → **Gerenciar implantações** → lápis → **Versão: Nova versão** → **Implantar**. Assim o endereço `/exec` continua o mesmo. Se você criar uma *nova implantação*, o endereço muda e precisa ser trocado no site.

## Problemas comuns

| O que aparece | O que fazer |
|---|---|
| "A biblioteca está sendo organizada" | O `bibliotecaApi` está vazio no `site.js`, ou a pasta está vazia |
| "Não foi possível abrir a biblioteca agora" | Abra o endereço `/exec` no navegador. Se mostrar `{"erro":...}`, confira o `PASTA_ID`. Se pedir login, refaça o passo 6 com **Quem pode acessar: Qualquer pessoa** |
| O visitante vê o material, mas não consegue abrir | A pasta não está compartilhada com **Qualquer pessoa com o link** (passo 2) |
| Arquivo novo não apareceu | Espere 10 minutos ou use `?atualizar=1`. Confira se não é um atalho |
| A capa não aparece | O nome da imagem precisa ser `Capa - ` seguido do nome exato do material (maiúsculas e acentos não importam), e ela precisa estar na mesma subpasta |
