# Projeto de atualização do site — Paes Barretto

Dezembro de 2026

## 1. Diagnóstico do site anterior

O site antigo (uma única página no Netlify) tinha boa identidade visual, mas:

- a seção **Artigos** não funcionava no ar: o endereço `/artigos/` dava erro 404, porque a pasta nunca foi publicada;
- o manual “Guia Prático de Direitos Trabalhistas” estava cadastrado, mas o arquivo não existia;
- não havia favicon, imagem de compartilhamento, `sitemap.xml`, `robots.txt` nem dados estruturados para o Google;
- não havia política de privacidade, apesar de o formulário coletar dados (LGPD);
- o contato era só por WhatsApp, e a versão em inglês cobria apenas parte do conteúdo;
- tudo ficava em um único arquivo, o que dificultava acrescentar páginas.

## 2. O que mudou nesta versão

**Visual**
- Hero escuro com o monograma, tipografia maior e cartão do advogado com OAB e formas de atendimento.
- Cartões com ícones, cantos arredondados, animações suaves e cabeçalho fixo translúcido.
- **Tema escuro** opcional (botão de lua no topo), que fica salvo no navegador do visitante.
- Layout revisado para celular, com menu em tela cheia.
- Mantidos a paleta oliva, as fontes e o monograma PB da marca.

**Novas funções**
- **Detalhes de cada área** em janelas, com a lista de serviços e um botão que já preenche a área no formulário.
- **Como funciona o atendimento**, em 4 etapas.
- **Calculadora de rescisão** (saldo de salário, aviso prévio proporcional, 13º, férias + 1/3, multa do FGTS), com impressão em PDF e envio do resumo pelo WhatsApp. Os resultados foram conferidos em 4 casos calculados à mão.
- **Gerador de escala 5x2** (EC 141/2026), criado em 16/12/2026: monta a escala do mês com duas folgas por semana e confere a lei. Ele considera:
  - mês, atividade (comércio, demais atividades ou regra da convenção coletiva), dias de funcionamento e feriados nacionais, estaduais e municipais, com a empresa aberta ou fechada;
  - turnos com intervalo, jornada e horas noturnas calculadas;
  - para cada funcionário: sexo, função, vínculo (CLT integral, tempo parcial, intermitente, aprendiz ou estágio), turno, data de nascimento, folgas preferidas, dias em que não pode trabalhar, férias, afastamentos, licenças e lactação;
  - mínimo de pessoas por função, turno e dia.
  
  Ao gerar, distribui as folgas mantendo o mínimo, faz rodízio dos domingos e feriados e chama intermitentes só para cobrir falta, com o prazo de convocação.
  
  A conferência aponta:
  - semana sem duas folgas;
  - mais de 6 dias seguidos;
  - domingo fora da regra (3 semanas no comércio, 4 nas demais atividades, quinzenal para mulheres);
  - horas acima de 42h, ou de 40h a partir de 16/12/2027;
  - jornada diária acima de 8h, ou de 8h24 de 16/12/2026 a 15/12/2027 (decisão do STF nas ADIs 8.041 e 8.042: sem norma coletiva, as 42h podem ser distribuídas em 5 dias de até 8h24, sem adicional sobre os 24 minutos);
  - descanso de 11h entre jornadas;
  - feriado trabalhado;
  - menor em horário noturno;
  - limites de aprendiz, estágio e tempo parcial;
  - intervalos.
  
  Cada dia pode ser ajustado à mão. A escala sai impressa (A4 deitado, com assinatura), em planilha (CSV) ou em arquivo para abrir em outro computador. O fim de um mês emenda com o começo do seguinte. Os dados ficam só no navegador de quem usa.
- **Lista “O que levar na consulta”**, separada por área.
- **Perguntas frequentes**, com marcação para aparecer no Google.
- **Formulário de agendamento**: presencial ou online, melhor período, consentimento LGPD e envio pelo WhatsApp **ou** por e-mail.
- **Mapa sob demanda** (o Google Maps só carrega se o visitante pedir) e botão “Como chegar”.
- **Política de Privacidade** e página 404 personalizada.
- **SEO técnico**: dados estruturados (escritório, FAQ e biblioteca), sitemap, robots, imagem de compartilhamento e favicon.

**Organização**
- Código separado em páginas, folha de estilos e scripts reaproveitáveis.
- Publicação automática no GitHub Pages a cada atualização.

**Decisões a confirmar**
- A **versão em inglês** foi retirada nesta etapa, porque cobria só parte do site. Pode voltar na fase 2.

**Biblioteca jurídica (dezembro de 2026)**
- Nova página **Biblioteca** (`/biblioteca/`), no menu de todas as páginas e com chamada na página inicial.
- Os materiais vêm de uma **pasta do Google Drive**: o arquivo colocado na pasta aparece no site em até 10 minutos, sem editar código.
- Subpastas viram áreas com filtro. O mesmo material em PDF e Word aparece uma vez só, com os dois downloads. Também há capa (1ª página do PDF, imagem "Capa - …" ou capa desenhada), resumo pela descrição do Drive e destaque pela estrela.
- Busca, ordem por data ou título, **leitura dentro do site** (visualizador do Google Drive), download, link direto para cada material e envio pelo WhatsApp.
- A ponte é um Apps Script **somente leitura**, sem chaves de acesso no repositório: `integracoes/google-drive/`.
- **Instalada em 16/12/2026**: projeto "Biblioteca do site" no Apps Script da conta do escritório, lendo a pasta *Paes Barretto Advocacia e Consultoria › Biblioteca* (compartilhada como "Qualquer pessoa com o link — Leitor"). Primeiro material: o e-book *Hipóteses de Justa Causa* (PDF), com capa própria.
- Política de Privacidade atualizada com as conexões ao Google Drive.
- A seção de **artigos foi retirada** a pedido do escritório: o conteúdo jurídico do site passa a ser a Biblioteca. O artigo antigo sobre contrato intermitente continua nos arquivos do site anterior e no histórico do repositório.

## 3. Próximas fases (sugestões)

### Fase 2 — conteúdo e presença
- Foto profissional do advogado (o espaço já está preparado).
- Escrever o *Guia Prático de Direitos Trabalhistas* e outros materiais por área para a Biblioteca.
- Cadastrar o escritório no **Perfil da Empresa no Google** e no **Google Search Console** (enviar o `sitemap.xml`).
- Estatísticas de visitas sem cookies (ex.: Cloudflare Web Analytics, Plausible ou o código do Metricool). Em 17/12/2026 o escritório decidiu não medir visitas por enquanto.
- Carregar as fontes a partir do próprio site, em vez do Google Fonts (privacidade e velocidade).
- Versão em inglês completa, se fizer sentido para o público.

### Fase 3 — novas funcionalidades
- **Formulário que envia direto para o e-mail**, sem depender do WhatsApp (ex.: Formspree ou Web3Forms, com plano gratuito).
- **Agenda online** ligada ao Google Agenda, para o cliente escolher o horário da consulta.
- **Painel de edição sem código** (ex.: Pages CMS ou Decap CMS), para alterar textos do site pelo navegador.
- Outras ferramentas: calculadora de prazos processuais, checklist de divórcio ou inventário.
- **Área do cliente** com login e acompanhamento de processos. Exige um serviço com banco de dados (ex.: Supabase ou Firebase), pois o GitHub Pages hospeda só páginas estáticas.

## 4. Cuidados permanentes

- **Ética da OAB (Provimento 205/2021)**: nada de valores de honorários, promessa de resultado, depoimentos de clientes ou linguagem de captação.
- **Repositório público**: o GitHub Pages gratuito exige repositório público. Nunca salve senhas ou tokens nos arquivos.
- **Revisão jurídica**: confira os materiais da Biblioteca, a calculadora e o gerador de escala sempre que houver mudança na legislação. A EC 141/2026 ainda está sendo regulamentada: acompanhe as orientações do Ministério do Trabalho e Emprego, a lei complementar para microempresas (art. 5º) e o julgamento das ações no STF, e ajuste `site/assets/js/escala-motor.js` se as regras mudarem.
