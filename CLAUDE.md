# Site paesbarretto.com.br: instruções para o Claude

Site do escritório **Paes Barretto Advocacia e Consultoria**, de Antonio Jorge Paes Barretto (OAB/PE 35.286-D), em Igarassu/PE. Fale sempre em português do Brasil, com linguagem simples: quem pede as mudanças é o advogado, não um programador.

## Como o site é feito
- `site/` é exatamente o que vai ao ar. São páginas HTML, CSS e JavaScript estáticos, sem etapa de build e com caminhos relativos.
- Comuns a todas as páginas: `site/assets/css/site.css` e `site/assets/js/site.js`. Cabeçalho, menu e rodapé se repetem em cada HTML. Ao mudar um deles, mude em todas as páginas.
- Ferramentas:
  - `site/ferramentas/calculadora-rescisao.html` (`assets/js/calculadora.js`);
  - `site/ferramentas/escala-5x2.html`, com as regras em `assets/js/escala-motor.js` (roda no Node, sem navegador) e a tela em `assets/js/escala.js`.
- Biblioteca: `site/biblioteca/` lê uma pasta do Google Drive por um Apps Script somente leitura (`integracoes/google-drive/`). O endereço `/exec` fica em `bibliotecaApi`, no `site.js`. O ID da pasta não entra no repositório. Para publicar um material, basta colocar o arquivo na pasta do Drive, sem mexer em código.
- `site/financeiro/` é só um atalho para o controle financeiro interno, que roda no Claude e exige login. O único acesso pelo site é o botão discreto "Área restrita", no rodapé de todas as páginas (pedido do advogado em 28/12/2026). Fica fora do menu, do sitemap e do Google. Nunca coloque dados de clientes nessa página nem torne o controle público.
- `PROJETO.md` tem o histórico e as próximas fases. `README.md` explica a publicação e o DNS.

## Publicação
- Todo push na branch `main` publica `site/` no GitHub Pages, pelo workflow `.github/workflows/publicar-site.yml`, em https://paesbarretto.com.br. O HTTPS é obrigatório, e o www e o github.io redirecionam para esse endereço.
- Faça as mudanças numa branch e abra um pull request para o advogado aprovar antes de ir para `main`, a menos que ele peça para publicar direto.
- Ao criar ou remover uma página, atualize `site/sitemap.xml`. Mantenha `site/privacidade.html` fiel ao que o site faz com dados e a qualquer serviço de terceiros que for incluído.
- Antes de propor, abra as páginas alteradas no navegador, no celular e no computador.
- Não mexa no DNS (Registro.br) nem no e-mail (Zoho: MX, SPF, DKIM) sem pedido expresso.

## Regras de conteúdo (OAB)
- Provimento 205/2021 do CFOAB:
  - nada de preços ou honorários, promessa de resultado, depoimentos de clientes, comparação com outros escritórios ou chamadas mercantis ("contrate já", "última chance");
  - "gratuito" só pode se referir a ferramentas informativas, nunca a consultas.
- As ferramentas jurídicas trazem aviso de que são informativas e não substituem a análise do caso.
- Ao mexer em regra legal, confira a fonte primária e diga o que ficou sem confirmação. Exemplo: escala 5x2, EC 141/2026, cautelar do STF nas ADIs 8.041 e 8.042.
- Nome e OAB do advogado sempre visíveis no rodapé.

## Segurança e privacidade
- O repositório é público: nunca grave tokens, senhas, IDs privados ou dados de clientes.
- O que o visitante digita nas ferramentas fica só no navegador dele (localStorage). Os formulários abrem o WhatsApp ou o e-mail do próprio visitante, sem passar por servidor.
- Commits usam o e-mail público do escritório.

## Escopo
- Este projeto serve para **editar e melhorar o site**: textos, páginas, visual, ferramentas e novas funções. Redes sociais e Instagram ficam de fora.
- **Estatísticas de visitas:** o advogado pediu em 17/12/2026 o GoatCounter, sem cookies. O script fica no próprio site (`site/assets/js/goatcounter.js`, cópia de gc.zgo.at/count.js) e é carregado pelo `site.js` a partir de `goatcounter` no CONFIG; vazio desliga. Não acrescente outra ferramenta de medição (Google Analytics, pixels) sem pedido expresso, e mantenha a seção correspondente de `privacidade.html` fiel ao que é coletado.
