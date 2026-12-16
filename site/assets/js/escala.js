/* =====================================================================
   Gerador de escala 5x2 — interface
   ---------------------------------------------------------------------
   Os dados (empresa, turnos, equipe e escalas geradas) ficam só no
   navegador, em localStorage ("pb-escala-v1"), e podem ser salvos em
   arquivo .json para levar a outro computador. Nada é enviado ao site.
   As regras ficam em escala-motor.js.
   ===================================================================== */
(function () {
  'use strict';

  var M = window.PBEscalaMotor, PB = window.PB;
  if (!M || !PB || !document.getElementById('btn-gerar')) return;
  var D = M.datas;
  var CHAVE = 'pb-escala-v1';
  var RESERVADOS = { F: 1, FR: 1, FE: 1, AF: 1, LI: 1 };
  var ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0];
  var DIA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var DIA_LETRA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  var DIA_LONGO = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var VINCULOS = { integral: 'CLT integral', parcial: 'Tempo parcial', intermitente: 'Intermitente', aprendiz: 'Aprendiz', estagio: 'Estágio' };
  var VINC_CURTO = { integral: 'Integral', parcial: 'Parcial', intermitente: 'Intermitente', aprendiz: 'Aprendiz', estagio: 'Estágio' };
  var AUS_NOME = { FE: 'Férias', AF: 'Afastamento ou atestado', LI: 'Licença' };
  var COD_NOME = { F: 'Folga', FR: 'Feriado', FE: 'Férias', AF: 'Afastamento', LI: 'Licença', '': 'Não chamado' };

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = PB.esc, icon = PB.icon;

  /* ---------- Utilidades ---------- */
  function uid(p) { return (p || 'x') + Math.random().toString(36).slice(2, 9); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function proximoMes() { var d = new Date(); d = new Date(d.getFullYear(), d.getMonth() + 1, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function nomeMes(mes) { return MESES[+mes.slice(5, 7) - 1] + ' de ' + mes.slice(0, 4); }
  function curta(s) { return s.slice(8, 10) + '/' + s.slice(5, 7); }
  function longa(s) { return DIA_LONGO[D.dow(s)] + ', ' + s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
  function hash(str) { var h = 5381; for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return String(h >>> 0); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); }; }

  /* ---------- Estado ---------- */
  function turnosPadrao() {
    return [
      { id: 'tA', cod: 'A', nome: 'Abertura', ini: '08:00', fim: '17:00', intervalo: 60 },
      { id: 'tT', cod: 'T', nome: 'Fechamento', ini: '13:00', fim: '22:00', intervalo: 60 }
    ];
  }
  function novoEstado() {
    return {
      v: 1,
      empresa: { nome: '', atividade: 'comercio', semanasDomH: 3, semanasDomM: 2, dias: [1, 1, 1, 1, 1, 1, 1], inicioSemana: 1, folgasSeguidas: true },
      feriados: { ajustes: {}, extras: [] },
      turnos: turnosPadrao(), equipe: [], cobertura: {},
      mes: proximoMes(), semente: 1, manterAjustes: true, escalas: {}
    };
  }
  function normalizar(o) {
    var e = novoEstado();
    if (!o || o.v !== 1 || !Array.isArray(o.equipe)) return null;
    e.empresa = Object.assign(e.empresa, o.empresa || {});
    e.feriados = { ajustes: (o.feriados && o.feriados.ajustes) || {}, extras: (o.feriados && o.feriados.extras) || [] };
    if (Array.isArray(o.turnos) && o.turnos.length) e.turnos = o.turnos;
    e.equipe = o.equipe.filter(function (p) { return p && p.id; }).map(novaPessoa);
    e.cobertura = o.cobertura || {};
    if (/^\d{4}-\d{2}$/.test(o.mes || '')) e.mes = o.mes;
    e.semente = +o.semente || 1;
    e.manterAjustes = o.manterAjustes !== false;
    e.escalas = o.escalas || {};
    return e;
  }
  function novaPessoa(base) {
    return Object.assign({
      id: uid('p'), nome: '', sexo: '', funcao: '', vinculo: 'integral', turno: '', nasc: '',
      prefs: [], indisp: [], disp: [], maxDias: 5, ausencias: [], lactante: false, fundamental: false, obs: ''
    }, base || {});
  }

  var estado;
  try { estado = normalizar(JSON.parse(localStorage.getItem(CHAVE))); } catch (e) { estado = null; }
  if (!estado) estado = novoEstado();

  var avisoSalvo = $('#esc-salvo'), msgSalvo = null;
  var gravar = debounce(function () {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
      avisoSalvo.textContent = msgSalvo || 'Salvo neste navegador.';
      msgSalvo = null;
    } catch (e) {
      avisoSalvo.textContent = 'Não foi possível salvar neste navegador (memória cheia ou navegação privada). Use "Salvar arquivo da escala".';
    }
  }, 300);
  function salvar() { gravar(); marcarDesatualizada(); }

  function dados() {
    return { empresa: estado.empresa, feriados: estado.feriados, turnos: estado.turnos, equipe: estado.equipe, cobertura: estado.cobertura };
  }
  function hashDados() { return hash(JSON.stringify(dados())); }
  function turnoPorId(id) { return estado.turnos.filter(function (t) { return t.id === id; })[0]; }
  function pessoaPorId(id) { return estado.equipe.filter(function (p) { return p.id === id; })[0]; }

  /* ---------- Componente: dias da semana ---------- */
  function daypick(nome, marcados) {
    return ORDEM_SEMANA.map(function (d) {
      var on = marcados.indexOf(d) > -1;
      return '<label class="daychip"><input type="checkbox" value="' + d + '"' + (on ? ' checked' : '') + ' data-lista="' + nome + '"><span>' + DIA_CURTO[d] + '</span></label>';
    }).join('');
  }
  function lerDaypick(box) {
    return $$('input[type=checkbox]', box).filter(function (i) { return i.checked; }).map(function (i) { return +i.value; });
  }

  /* ---------- 1. Empresa e mês ---------- */
  var elMes = $('#e-mes'), elNome = $('#e-nome'), elDias = $('#e-dias');
  function renderEmpresa() {
    var e = estado.empresa;
    elMes.value = estado.mes;
    elNome.value = e.nome || '';
    $$('input[name=atividade]').forEach(function (r) { r.checked = r.value === e.atividade; });
    $$('input[name=inicioSemana]').forEach(function (r) { r.checked = +r.value === (e.inicioSemana === 0 ? 0 : 1); });
    $('#e-domh').value = e.semanasDomH || 3;
    $('#e-domm').value = e.semanasDomM || 2;
    $('#e-seguidas').checked = e.folgasSeguidas !== false;
    $('#g-manter').checked = estado.manterAjustes !== false;
    elDias.innerHTML = daypick('empresa', [0, 1, 2, 3, 4, 5, 6].filter(function (d) { return e.dias[d]; }));
    dicaAtividade();
  }
  function dicaAtividade() {
    var a = estado.empresa.atividade;
    $('#e-personalizada').hidden = a !== 'personalizada';
    $('#e-atividade-dica').textContent = a === 'comercio'
      ? 'Folga no domingo ao menos 1 vez a cada 3 semanas (Lei 10.101/2000); para mulheres, a cada 2 semanas (CLT, art. 386).'
      : a === 'outras'
        ? 'Folga no domingo ao menos 1 vez a cada 4 semanas (orientação do MTE); para mulheres, a cada 2 semanas (CLT, art. 386).'
        : 'Use os números da convenção coletiva da sua categoria.';
  }
  function renderRegime() {
    var ini = estado.mes + '-01', fim = D.fimDoMes(estado.mes);
    var a = M.regime(ini), b = M.regime(fim), txt;
    if (a.chave === b.chave) {
      txt = a.folgas === 2
        ? '<strong>' + esc(nomeMes(estado.mes)) + '</strong>: 2 folgas por semana, até <strong>' + a.horas + 'h semanais</strong> e ' +
          (a.horas === 42 ? 'jornada de 8h ou de até <strong>8h24 por dia</strong> (EC 141/2026, período de transição; STF).' : '<strong>8h por dia</strong> (EC 141/2026).')
        : '<strong>' + esc(nomeMes(estado.mes)) + '</strong> é anterior à EC 141/2026 (valiam 44h e 1 folga). O gerador monta 5x2 mesmo assim.';
    } else {
      var muda = b.horas === 42 ? M.INICIO_42 : M.INICIO_40;
      txt = '<strong>' + esc(nomeMes(estado.mes)) + '</strong>: a regra muda no dia ' + curta(muda) + '. A partir daí, ' +
        (b.horas === 42 ? '2 folgas por semana, até 42h semanais e até 8h24 por dia.' : 'o limite cai para 40h semanais e 8h por dia.') + ' Cada semana é conferida pela regra do seu último dia.';
    }
    $('#e-regime').innerHTML = icon('i-info') + '<span>' + txt + '</span>';
    renderJornadaDica();
    $$('tr', tbTurnos).forEach(function (row) { var t = turnoPorId(row.getAttribute('data-id')); if (t) $('[data-info]', row).innerHTML = infoTurnoHtml(t); });
  }
  function renderFeriados() {
    var ini = estado.mes + '-01', fim = D.fimDoMes(estado.mes);
    var mapa = M.feriadosNoPeriodo(ini, fim, estado.feriados);
    var datas = Object.keys(mapa).sort();
    var tipos = { nacional: 'feriado nacional', religioso: 'religioso: confira na sua cidade', facultativo: 'ponto facultativo', local: 'estadual ou municipal' };
    $('#e-feriados').innerHTML = datas.length ? datas.map(function (d) {
      var f = mapa[d], abre = !!estado.empresa.dias[D.dow(d)];
      return '<div class="fer-item' + (f.ativo ? '' : ' is-off') + '">' +
        '<span class="fer-data mono">' + curta(d) + ' <small>' + DIA_CURTO[D.dow(d)].toLowerCase() + '</small></span>' +
        '<span class="fer-nome">' + esc(f.nome) + '<small>' + tipos[f.tipo] + '</small></span>' +
        '<label class="consent"><input type="checkbox" data-fer-ativo="' + d + '"' + (f.ativo ? ' checked' : '') + '><span>Vale aqui</span></label>' +
        (abre ? '<select class="sel-sm" data-fer-aberta="' + d + '" aria-label="A empresa abre em ' + curta(d) + '?"' + (f.ativo ? '' : ' disabled') + '>' +
          '<option value="0"' + (f.aberta ? '' : ' selected') + '>Empresa fechada</option><option value="1"' + (f.aberta ? ' selected' : '') + '>Empresa aberta</option></select>'
          : '<span class="hint">A empresa não abre neste dia da semana</span>') +
        (f.extraId ? '<button type="button" class="icon-btn icon-btn--sm" data-fer-rem="' + esc(f.extraId) + '" aria-label="Remover ' + esc(f.nome) + '">' + icon('i-trash') + '</button>' : '') +
        '</div>';
    }).join('') : '<p class="hint">Nenhum feriado nacional neste mês. Adicione abaixo os estaduais e municipais, se houver.</p>';
  }

  elMes.addEventListener('change', function () {
    if (!/^\d{4}-\d{2}$/.test(elMes.value)) return;
    estado.mes = elMes.value;
    gravar();
    renderRegime(); renderFeriados(); renderResultado();
  });
  elNome.addEventListener('input', function () { estado.empresa.nome = elNome.value; gravar(); atualizarTitulo(); });
  $('#e-atividade').addEventListener('change', function (e) {
    if (e.target.name !== 'atividade') return;
    estado.empresa.atividade = e.target.value;
    dicaAtividade(); salvar();
  });
  $('#e-domh').addEventListener('input', function (e) { estado.empresa.semanasDomH = Math.max(1, Math.min(8, +e.target.value || 3)); salvar(); });
  $('#e-domm').addEventListener('input', function (e) { estado.empresa.semanasDomM = Math.max(1, Math.min(8, +e.target.value || 2)); salvar(); });
  elDias.addEventListener('change', function () {
    var marc = lerDaypick(elDias);
    estado.empresa.dias = [0, 1, 2, 3, 4, 5, 6].map(function (d) { return marc.indexOf(d) > -1 ? 1 : 0; });
    salvar(); renderFeriados(); renderCobertura();
  });
  $('#e-inicio').addEventListener('change', function (e) { estado.empresa.inicioSemana = +e.target.value; salvar(); });
  $('#e-seguidas').addEventListener('change', function (e) { estado.empresa.folgasSeguidas = e.target.checked; salvar(); });
  $('#g-manter').addEventListener('change', function (e) { estado.manterAjustes = e.target.checked; gravar(); });

  $('#e-feriados').addEventListener('change', function (e) {
    var t = e.target, d;
    if ((d = t.getAttribute('data-fer-ativo'))) {
      estado.feriados.ajustes[d] = Object.assign({}, estado.feriados.ajustes[d], { ativo: t.checked });
    } else if ((d = t.getAttribute('data-fer-aberta'))) {
      estado.feriados.ajustes[d] = Object.assign({}, estado.feriados.ajustes[d], { aberta: t.value === '1' });
    } else return;
    salvar(); renderFeriados(); renderCobertura();
  });
  $('#e-feriados').addEventListener('click', function (e) {
    var b = e.target.closest('[data-fer-rem]');
    if (!b) return;
    var id = b.getAttribute('data-fer-rem');
    estado.feriados.extras = estado.feriados.extras.filter(function (x) { return x.id !== id; });
    salvar(); renderFeriados();
  });
  $('#fer-novo').addEventListener('submit', function (e) {
    e.preventDefault();
    var data = $('#fer-data').value, nome = $('#fer-nome').value.trim();
    if (!data || !nome) { (data ? $('#fer-nome') : $('#fer-data')).focus(); return; }
    estado.feriados.extras.push({ id: uid('f'), data: data, nome: nome, anual: $('#fer-anual').checked });
    $('#fer-data').value = ''; $('#fer-nome').value = '';
    salvar(); renderFeriados();
  });

  /* ---------- 2. Turnos ---------- */
  var tbTurnos = $('#tbl-turnos tbody');
  function infoTurnoHtml(t) {
    var i = M.infoTurno(t), partes = [M.horas(i.trabalho)];
    if (i.noturno) partes.push(M.horas(i.noturno) + ' noturnas');
    var aviso = '', nota = '';
    if (RESERVADOS[String(t.cod || '').toUpperCase()]) aviso = 'Código reservado';
    else if (!String(t.cod || '').trim()) aviso = 'Falta o código';
    else if (estado.turnos.filter(function (x) { return String(x.cod).toUpperCase() === String(t.cod).toUpperCase(); }).length > 1) aviso = 'Código repetido';
    else if (i.trabalho > 480) {
      var L = limitesDoMes(), maior = Math.max(L.a.diaria, L.b.diaria), menor = Math.min(L.a.diaria, L.b.diaria);
      if (i.trabalho > maior) aviso = 'Acima de ' + M.horas(maior);
      else if (i.trabalho > menor) aviso = L.a.diaria < L.b.diaria ? 'Acima de 8h até 15/12' : 'Acima de 8h a partir de 16/12';
      else nota = 'Permitido na transição (STF)';
    }
    return partes.join(' · ') + (aviso ? '<small class="t-aviso">' + aviso + '</small>' : nota ? '<small class="t-nota">' + nota + '</small>' : '');
  }
  // regime do primeiro e do último dia do mês (o limite diário é 8h, ou 8h24 de 16/12/2026 a 15/12/2027)
  function limitesDoMes() {
    return { a: M.regime(estado.mes + '-01'), b: M.regime(D.fimDoMes(estado.mes)) };
  }
  function renderJornadaDica() {
    var L = limitesDoMes(), stf = 'STF, ADIs 8.041 e 8.042', txt;
    if (L.a.chave === '42h' && L.b.chave === '42h') {
      txt = 'A jornada pode ser de 8h ou de até 8h24 por dia. De 16/12/2026 a 15/12/2027, sem convenção ou acordo coletivo, as 42 horas podem ser distribuídas em cinco dias de até 8h24, sem adicional de hora extra sobre os 24 minutos (' + stf + ').';
    } else if (L.a.chave === '44h' && L.b.chave === '42h') {
      txt = 'Até 15/12 o limite é de 8h por dia. A partir de 16/12, sem convenção ou acordo coletivo, a jornada pode chegar a 8h24 (42 horas em cinco dias), sem adicional de hora extra sobre os 24 minutos (' + stf + ').';
    } else if (L.a.chave === '42h') {
      txt = 'Até 15/12, sem convenção ou acordo coletivo, a jornada pode chegar a 8h24 por dia (' + stf + '). A partir de 16/12, com 40 horas semanais, o limite volta a 8h por dia.';
    } else if (L.a.chave === '40h') {
      txt = 'A partir de 16/12/2027 o limite é de 8h por dia e 40h por semana. Mais de 8h por dia só com acordo de compensação ou convenção coletiva.';
    } else {
      txt = 'Até 15/12/2026 o limite é de 8h por dia; mais que isso só com acordo de compensação ou convenção coletiva. A jornada de até 8h24 sem norma coletiva vale de 16/12/2026 a 15/12/2027 (' + stf + ').';
    }
    $('#t-jornada-dica').textContent = txt + ' Os botões mudam só a saída dos turnos de 7h a 9h; a entrada e o intervalo continuam iguais.';
  }
  function ajustarJornada(alvo) {
    var n = 0;
    estado.turnos.forEach(function (t) {
      var i = M.infoTurno(t);
      if (!t.ini || i.trabalho < 420 || i.trabalho > 540) return; // só os turnos de dia inteiro
      var fim = (i.iniMin + i.intervalo + alvo) % 1440;
      t.fim = String(Math.floor(fim / 60)).padStart(2, '0') + ':' + String(fim % 60).padStart(2, '0');
      n++;
    });
    var L = limitesDoMes(), msg;
    if (!n) msg = 'Nenhum turno entre 7h e 9h para ajustar. Altere a saída direto na tabela.';
    else {
      msg = (n === 1 ? '1 turno ajustado' : n + ' turnos ajustados') + ' para ' + M.horas(alvo) + ' por dia.';
      if (alvo > 480 && L.a.chave !== '42h' && L.b.chave !== '42h') msg += ' Atenção: neste mês o limite sem norma coletiva é de 8h por dia.';
      else if (alvo > 480 && L.a.chave !== L.b.chave) msg += ' Atenção: ' + (L.a.chave === '42h' ? 'a partir de 16/12' : 'até 15/12') + ' o limite é de 8h por dia.';
      salvar(); renderTurnos();
    }
    $('#t-jornada-msg').textContent = msg;
  }
  $$('[data-jornada]').forEach(function (b) {
    b.addEventListener('click', function () { ajustarJornada(+b.getAttribute('data-jornada')); });
  });
  function renderTurnos() {
    tbTurnos.innerHTML = estado.turnos.map(function (t) {
      return '<tr data-id="' + esc(t.id) + '">' +
        '<td><input class="in-cod" data-k="cod" maxlength="2" value="' + esc(t.cod) + '" aria-label="Código do turno" autocomplete="off"></td>' +
        '<td><input data-k="nome" value="' + esc(t.nome) + '" aria-label="Nome do turno" autocomplete="off"></td>' +
        '<td><input type="time" data-k="ini" value="' + esc(t.ini) + '" aria-label="Entrada"></td>' +
        '<td><input type="time" data-k="fim" value="' + esc(t.fim) + '" aria-label="Saída"></td>' +
        '<td><input type="number" data-k="intervalo" min="0" max="300" step="5" value="' + esc(t.intervalo) + '" aria-label="Intervalo em minutos" inputmode="numeric"></td>' +
        '<td class="t-info" data-info>' + infoTurnoHtml(t) + '</td>' +
        '<td><button type="button" class="icon-btn icon-btn--sm" data-acao="rem-turno" aria-label="Remover o turno ' + esc(t.cod) + '">' + icon('i-trash') + '</button></td>' +
        '</tr>';
    }).join('');
  }
  tbTurnos.addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-k'), tr = e.target.closest('tr');
    if (!k || !tr) return;
    var t = turnoPorId(tr.getAttribute('data-id'));
    var v = e.target.value;
    if (k === 'cod') { v = v.toUpperCase().replace(/\s/g, ''); e.target.value = v; }
    if (k === 'intervalo') v = Math.max(0, Math.round(+v || 0));
    t[k] = v;
    $$('tr', tbTurnos).forEach(function (row) { $('[data-info]', row).innerHTML = infoTurnoHtml(turnoPorId(row.getAttribute('data-id'))); });
    salvar(); atualizarOpcoesTurno(); renderCoberturaDebounce();
  });
  tbTurnos.addEventListener('click', function (e) {
    var b = e.target.closest('[data-acao="rem-turno"]');
    if (!b) return;
    if (estado.turnos.length <= 1) { b.closest('tr').querySelector('[data-info]').innerHTML += '<small class="t-aviso">Mantenha ao menos um turno</small>'; return; }
    var id = b.closest('tr').getAttribute('data-id');
    estado.turnos = estado.turnos.filter(function (t) { return t.id !== id; });
    estado.equipe.forEach(function (p) { if (p.turno === id) p.turno = p.vinculo === 'intermitente' ? '*' : ''; });
    salvar(); renderTurnos(); renderEquipe(); renderCobertura();
  });
  $('#add-turno').addEventListener('click', function () {
    var usados = estado.turnos.map(function (t) { return String(t.cod).toUpperCase(); });
    var cod = ['M', 'I', 'N', 'B', 'C', 'D', 'E', 'G', 'H'].filter(function (c) { return usados.indexOf(c) < 0; })[0] || '';
    estado.turnos.push({ id: uid('t'), cod: cod, nome: '', ini: '09:00', fim: '18:00', intervalo: 60 });
    salvar(); renderTurnos(); atualizarOpcoesTurno();
    var linhas = $$('tr', tbTurnos);
    $('[data-k="nome"]', linhas[linhas.length - 1]).focus();
  });

  /* ---------- 3. Equipe ---------- */
  var elEquipe = $('#equipe');
  function opcoesTurno(p) {
    var html = '';
    if (p.vinculo === 'intermitente') html += '<option value="*"' + (p.turno === '*' ? ' selected' : '') + '>Qualquer turno</option>';
    else if (!turnoPorId(p.turno)) html += '<option value="" selected disabled>Escolha…</option>';
    html += estado.turnos.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (p.turno === t.id ? ' selected' : '') + '>' + esc(t.cod + (t.nome ? ' · ' + t.nome : '')) + '</option>';
    }).join('');
    return html;
  }
  function atualizarOpcoesTurno() {
    $$('.pessoa', elEquipe).forEach(function (card) {
      var p = pessoaPorId(card.getAttribute('data-id')), sel = $('[data-k="turno"]', card);
      if (p && sel) sel.innerHTML = opcoesTurno(p);
    });
  }
  function tags(p) {
    var t = [];
    var idade = p.nasc ? idadeHoje(p.nasc) : null;
    if (idade !== null && idade < 18) t.push('Menor de idade (' + idade + ' anos)');
    if (p.ausencias.length) t.push(p.ausencias.map(function (a) { return AUS_NOME[a.tipo].split(' ')[0] + (a.ini ? ' ' + curta(a.ini) + (a.fim && a.fim !== a.ini ? '–' + curta(a.fim) : '') : ''); }).join(', '));
    if (p.prefs.length) t.push('Prefere folgar: ' + p.prefs.map(function (d) { return DIA_CURTO[d]; }).join(', '));
    if (p.indisp.length) t.push('Não trabalha: ' + p.indisp.map(function (d) { return DIA_CURTO[d]; }).join(', '));
    if (p.vinculo === 'intermitente' && p.disp.length) t.push('Disponível: ' + p.disp.map(function (d) { return DIA_CURTO[d]; }).join(', '));
    if (p.lactante && p.sexo === 'F') t.push('Lactante');
    return t.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
  }
  function idadeHoje(nasc) {
    var ref = estado.mes + '-01';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nasc)) return null;
    var idade = +ref.slice(0, 4) - +nasc.slice(0, 4);
    if (ref.slice(5) < nasc.slice(5)) idade--;
    return idade;
  }
  function cardPessoa(p, aberto) {
    var id = esc(p.id), int = p.vinculo === 'intermitente';
    var aus = p.ausencias.map(function (a, i) {
      return '<div class="aus-item" data-aus="' + i + '">' +
        '<select data-ak="tipo" aria-label="Tipo de ausência">' + Object.keys(AUS_NOME).map(function (k) { return '<option value="' + k + '"' + (a.tipo === k ? ' selected' : '') + '>' + AUS_NOME[k] + '</option>'; }).join('') + '</select>' +
        '<input type="date" data-ak="ini" value="' + esc(a.ini) + '" aria-label="Início">' +
        '<span>até</span>' +
        '<input type="date" data-ak="fim" value="' + esc(a.fim) + '" aria-label="Fim">' +
        '<button type="button" class="icon-btn icon-btn--sm" data-acao="rem-aus" aria-label="Remover período">' + icon('i-trash') + '</button></div>';
    }).join('');
    return '<article class="pessoa' + (int ? ' is-int' : '') + '" data-id="' + id + '">' +
      '<div class="pessoa-linha">' +
        '<div class="field"><label for="n-' + id + '">Nome</label><input id="n-' + id + '" data-k="nome" value="' + esc(p.nome) + '" autocomplete="off" placeholder="Nome do funcionário"></div>' +
        '<fieldset class="field"><legend>Sexo</legend><div class="segmented segmented--sm">' +
          '<label><input type="radio" name="sx-' + id + '" value="F" data-k="sexo"' + (p.sexo === 'F' ? ' checked' : '') + '><span title="Feminino">F</span></label>' +
          '<label><input type="radio" name="sx-' + id + '" value="M" data-k="sexo"' + (p.sexo === 'M' ? ' checked' : '') + '><span title="Masculino">M</span></label>' +
        '</div></fieldset>' +
        '<div class="field"><label for="f-' + id + '">Função</label><input id="f-' + id + '" data-k="funcao" list="lista-funcoes" value="' + esc(p.funcao) + '" autocomplete="off" placeholder="Ex.: Caixa"></div>' +
        '<div class="field"><label for="v-' + id + '">Vínculo</label><select id="v-' + id + '" data-k="vinculo">' +
          Object.keys(VINCULOS).map(function (k) { return '<option value="' + k + '"' + (p.vinculo === k ? ' selected' : '') + '>' + VINCULOS[k] + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label for="t-' + id + '">Turno</label><select id="t-' + id + '" data-k="turno">' + opcoesTurno(p) + '</select></div>' +
        '<div class="pessoa-acoes">' +
          '<button type="button" class="btn-mais" data-acao="mais" aria-expanded="' + (aberto ? 'true' : 'false') + '" aria-controls="mais-' + id + '">Detalhes' + icon('i-chevron') + '</button>' +
          '<button type="button" class="icon-btn icon-btn--sm" data-acao="duplicar" aria-label="Duplicar ' + esc(p.nome || 'funcionário') + '">' + icon('i-copy') + '</button>' +
          '<button type="button" class="icon-btn icon-btn--sm" data-acao="remover" aria-label="Remover ' + esc(p.nome || 'funcionário') + '">' + icon('i-trash') + '</button>' +
        '</div>' +
      '</div>' +
      '<p class="pessoa-tags" data-tags>' + tags(p) + '</p>' +
      '<div class="pessoa-mais" id="mais-' + id + '"' + (aberto ? '' : ' hidden') + '>' +
        '<div class="form-grid">' +
          '<div class="field"><label for="nasc-' + id + '">Data de nascimento <span class="opt">(para conferir menores de 18)</span></label><input id="nasc-' + id + '" type="date" data-k="nasc" value="' + esc(p.nasc) + '"></div>' +
          (int ? '<div class="field"><label for="max-' + id + '">Máximo de dias por semana</label><select id="max-' + id + '" data-k="maxDias">' + [1, 2, 3, 4, 5].map(function (n) { return '<option value="' + n + '"' + (+p.maxDias === n ? ' selected' : '') + '>' + n + (n === 1 ? ' dia' : ' dias') + '</option>'; }).join('') + '</select></div>' : '<div></div>') +
          '<fieldset class="field field--full"><legend>Prefere folgar em <span class="opt">(o gerador tenta atender)</span></legend><div class="daypick" data-daypick="prefs">' + daypick('prefs', p.prefs) + '</div></fieldset>' +
          '<fieldset class="field field--full"><legend>Não pode trabalhar em <span class="opt">(ex.: dia de aula; conta como folga)</span></legend><div class="daypick" data-daypick="indisp">' + daypick('indisp', p.indisp) + '</div></fieldset>' +
          (int ? '<fieldset class="field field--full"><legend>Pode ser chamado em <span class="opt">(nenhum marcado = qualquer dia)</span></legend><div class="daypick" data-daypick="disp">' + daypick('disp', p.disp) + '</div></fieldset>' : '') +
          (p.sexo === 'F' ? '<label class="consent field--full"><input type="checkbox" data-k="lactante"' + (p.lactante ? ' checked' : '') + '><span>Lactante (bebê com menos de 6 meses): lembra os dois descansos de 30 minutos para amamentar</span></label>' : '') +
          (p.vinculo === 'aprendiz' ? '<label class="consent field--full"><input type="checkbox" data-k="fundamental"' + (p.fundamental ? ' checked' : '') + '><span>Já concluiu o ensino fundamental (a jornada pode chegar a 8h, contando as aulas teóricas)</span></label>' : '') +
          '<div class="field field--full"><span class="field-label">Férias, afastamentos e licenças</span><div class="aus-lista">' + aus + '</div>' +
            '<button type="button" class="btn btn-outline btn-sm" data-acao="add-aus">' + icon('i-plus') + 'Adicionar período</button></div>' +
          '<div class="field field--full"><label for="obs-' + id + '">Observações <span class="opt">(só para você)</span></label><input id="obs-' + id + '" data-k="obs" value="' + esc(p.obs) + '" autocomplete="off"></div>' +
        '</div>' +
      '</div>' +
    '</article>';
  }
  function renderEquipe() {
    elEquipe.innerHTML = estado.equipe.length ? estado.equipe.map(function (p) { return cardPessoa(p, false); }).join('')
      : '<div class="equipe-vazia">' + icon('i-users') + '<p>Nenhum funcionário ainda. Adicione um por um, cole uma lista ou carregue o exemplo para ver como funciona.</p></div>';
    renderContagem(); renderDatalist();
  }
  function trocarCard(p, aberto) {
    var card = elEquipe.querySelector('.pessoa[data-id="' + p.id + '"]');
    if (!card) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = cardPessoa(p, aberto);
    card.replaceWith(tmp.firstChild);
  }
  function renderContagem() {
    var fixos = estado.equipe.filter(function (p) { return p.vinculo !== 'intermitente'; }).length;
    var ints = estado.equipe.length - fixos;
    $('#equipe-conta').textContent = estado.equipe.length
      ? fixos + (fixos === 1 ? ' funcionário fixo' : ' funcionários fixos') + (ints ? ' · ' + ints + (ints === 1 ? ' intermitente' : ' intermitentes') : '')
      : '';
  }
  function renderDatalist() {
    var vistos = {};
    $('#lista-funcoes').innerHTML = estado.equipe.map(function (p) { return String(p.funcao || '').trim(); }).filter(function (f) {
      var k = f.toLowerCase(); if (!f || vistos[k]) return false; vistos[k] = 1; return true;
    }).map(function (f) { return '<option value="' + esc(f) + '">'; }).join('');
  }

  elEquipe.addEventListener('input', function (e) {
    var t = e.target, card = t.closest('.pessoa');
    if (!card) return;
    var p = pessoaPorId(card.getAttribute('data-id'));
    var k = t.getAttribute('data-k'), ak = t.getAttribute('data-ak');
    if (ak) {
      var i = +t.closest('[data-aus]').getAttribute('data-aus');
      p.ausencias[i][ak] = t.value;
      if (ak === 'ini' && (!p.ausencias[i].fim || p.ausencias[i].fim < t.value)) { p.ausencias[i].fim = t.value; t.closest('[data-aus]').querySelector('[data-ak="fim"]').value = t.value; }
    } else if (k === 'nome' || k === 'funcao' || k === 'obs' || k === 'nasc') {
      p[k] = t.value;
      if (k === 'funcao') { renderCoberturaDebounce(); renderDatalist(); }
    } else return;
    $('[data-tags]', card).innerHTML = tags(p);
    salvar();
  });
  elEquipe.addEventListener('change', function (e) {
    var t = e.target, card = t.closest('.pessoa');
    if (!card) return;
    var p = pessoaPorId(card.getAttribute('data-id'));
    var k = t.getAttribute('data-k'), lista = t.getAttribute('data-lista');
    var aberto = !$('.pessoa-mais', card).hidden;
    if (lista) {
      p[lista] = lerDaypick(t.closest('.daypick'));
    } else if (k === 'sexo') {
      p.sexo = t.value; if (p.sexo !== 'F') p.lactante = false;
      trocarCard(p, aberto); salvar(); return;
    } else if (k === 'vinculo') {
      var era = p.vinculo === 'intermitente';
      p.vinculo = t.value;
      if (p.vinculo === 'intermitente' && !era) p.turno = '*';
      if (p.vinculo !== 'intermitente' && (era || p.turno === '*')) p.turno = estado.turnos[0] ? estado.turnos[0].id : '';
      if (p.vinculo !== 'aprendiz') p.fundamental = false;
      trocarCard(p, aberto); renderContagem(); renderCobertura(); salvar(); return;
    } else if (k === 'turno') {
      p.turno = t.value; renderCobertura();
    } else if (k === 'maxDias') {
      p.maxDias = +t.value;
    } else if (k === 'lactante' || k === 'fundamental') {
      p[k] = t.checked;
    } else if (k === 'funcao') {
      renderCobertura();
    } else if (t.getAttribute('data-ak') === 'tipo') {
      p.ausencias[+t.closest('[data-aus]').getAttribute('data-aus')].tipo = t.value;
    } else return;
    $('[data-tags]', card).innerHTML = tags(p);
    salvar();
  });
  elEquipe.addEventListener('click', function (e) {
    var b = e.target.closest('[data-acao]');
    if (!b) return;
    var card = b.closest('.pessoa'), p = pessoaPorId(card.getAttribute('data-id'));
    var acao = b.getAttribute('data-acao');
    if (acao === 'mais') {
      var box = $('.pessoa-mais', card), abrir = box.hidden;
      box.hidden = !abrir; b.setAttribute('aria-expanded', String(abrir));
    } else if (acao === 'duplicar') {
      var copia = clone(p); copia.id = uid('p'); copia.nome = (p.nome ? p.nome + ' (cópia)' : ''); copia.ausencias = [];
      estado.equipe.splice(estado.equipe.indexOf(p) + 1, 0, copia);
      var tmp = document.createElement('div'); tmp.innerHTML = cardPessoa(copia, false);
      card.after(tmp.firstChild);
      salvar(); renderContagem(); renderCobertura();
      var novo = elEquipe.querySelector('.pessoa[data-id="' + copia.id + '"] [data-k="nome"]'); novo.focus(); novo.select();
    } else if (acao === 'remover') {
      confirmar(b, 'Remover?', function () {
        estado.equipe = estado.equipe.filter(function (x) { return x.id !== p.id; });
        card.remove();
        if (!estado.equipe.length) renderEquipe();
        salvar(); renderContagem(); renderCobertura(); renderDatalist();
      });
    } else if (acao === 'add-aus') {
      p.ausencias.push({ tipo: 'FE', ini: '', fim: '' });
      trocarCard(p, true); salvar();
      var itens = $$('.pessoa[data-id="' + p.id + '"] .aus-item', elEquipe);
      $('[data-ak="ini"]', itens[itens.length - 1]).focus();
    } else if (acao === 'rem-aus') {
      p.ausencias.splice(+b.closest('[data-aus]').getAttribute('data-aus'), 1);
      trocarCard(p, true); salvar();
    }
  });
  $('#add-pessoa').addEventListener('click', function () {
    var ult = estado.equipe[estado.equipe.length - 1];
    var p = novaPessoa({ funcao: ult ? ult.funcao : '', turno: ult && ult.vinculo !== 'intermitente' ? ult.turno : (estado.turnos[0] ? estado.turnos[0].id : '') });
    if (!estado.equipe.length) elEquipe.innerHTML = '';
    estado.equipe.push(p);
    var tmp = document.createElement('div'); tmp.innerHTML = cardPessoa(p, false);
    elEquipe.appendChild(tmp.firstChild);
    salvar(); renderContagem(); renderCobertura();
    $('.pessoa[data-id="' + p.id + '"] [data-k="nome"]', elEquipe).focus();
  });

  // Botão com confirmação em dois cliques (sem janelas do navegador)
  function confirmar(btn, texto, acao) {
    if (btn.dataset.armado) {
      clearTimeout(btn._t); delete btn.dataset.armado; btn.innerHTML = btn._orig; btn.classList.remove('is-armado');
      acao(); return;
    }
    btn._orig = btn.innerHTML; btn.dataset.armado = '1'; btn.classList.add('is-armado');
    btn.textContent = texto;
    btn._t = setTimeout(function () { delete btn.dataset.armado; btn.innerHTML = btn._orig; btn.classList.remove('is-armado'); }, 4000);
  }

  /* ---------- Exemplo e lista colada ---------- */
  function carregarExemplo() {
    var ano = +estado.mes.slice(0, 4);
    estado.empresa = Object.assign(estado.empresa, { atividade: 'comercio', dias: [1, 1, 1, 1, 1, 1, 1], inicioSemana: 1, folgasSeguidas: true });
    estado.turnos = turnosPadrao().concat([{ id: 'tJ', cod: 'J', nome: 'Aprendiz', ini: '08:00', fim: '14:15', intervalo: 15 }]);
    estado.equipe = [
      ['Ana Souza', 'F', 'Vendedor(a)', 'integral', 'tA'], ['Bruno Lima', 'M', 'Vendedor(a)', 'integral', 'tA'],
      ['Carla Mendes', 'F', 'Vendedor(a)', 'integral', 'tT'], ['Diego Rocha', 'M', 'Vendedor(a)', 'integral', 'tT'],
      ['Elisa Ferreira', 'F', 'Caixa', 'integral', 'tA'], ['Fábio Gomes', 'M', 'Caixa', 'integral', 'tT'],
      ['Heitor Alves', 'M', 'Estoque', 'aprendiz', 'tJ'], ['Iara Costa', 'F', 'Vendedor(a)', 'intermitente', '*'],
      ['Joana Pires', 'F', 'Caixa', 'intermitente', '*']
    ].map(function (x) { return novaPessoa({ nome: x[0], sexo: x[1], funcao: x[2], vinculo: x[3], turno: x[4] }); });
    estado.equipe[6].nasc = (ano - 17) + '-05-10';
    estado.equipe[4].prefs = [3];
    estado.equipe[7].disp = [5, 6, 0];
    estado.cobertura = {};
    ['vendedor(a)|tA', 'vendedor(a)|tT', 'caixa|tA', 'caixa|tT'].forEach(function (k) { estado.cobertura[k] = [1, 1, 1, 1, 1, 1, 1, 1]; });
    estado.cobertura['estoque|tJ'] = [0, 0, 0, 0, 0, 0, 0, 0];
    salvar(); renderTudo();
  }
  $('#btn-exemplo').addEventListener('click', function (e) {
    if (estado.equipe.length) confirmar(e.currentTarget, 'Substituir a equipe atual?', carregarExemplo);
    else carregarExemplo();
  });

  var VINC_MAPA = { integral: 'integral', clt: 'integral', 'tempo integral': 'integral', parcial: 'parcial', 'tempo parcial': 'parcial',
    intermitente: 'intermitente', aprendiz: 'aprendiz', 'jovem aprendiz': 'aprendiz', estagio: 'estagio', estagiario: 'estagio', estagiaria: 'estagio' };
  $('#imp-ok').addEventListener('click', function () {
    var linhas = $('#imp-texto').value.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var erros = [], novos = [];
    linhas.forEach(function (l, i) {
      var c = l.split(/\t|;/).map(function (x) { return x.trim(); });
      if (!c[0]) { erros.push('Linha ' + (i + 1) + ': falta o nome.'); return; }
      var sx = M.norm(c[1] || '');
      var sexo = /^(f|fem|feminino|mulher)/.test(sx) ? 'F' : /^(m|masc|masculino|homem)/.test(sx) ? 'M' : '';
      var vinc = VINC_MAPA[M.norm(c[3] || 'integral')] || 'integral';
      var cod = M.norm(c[4] || '');
      var t = estado.turnos.filter(function (x) { return M.norm(x.cod) === cod || (cod && M.norm(x.nome) === cod); })[0];
      var turno = t ? t.id : vinc === 'intermitente' ? '*' : (estado.turnos[0] ? estado.turnos[0].id : '');
      if (c[4] && !t) erros.push('Linha ' + (i + 1) + ': turno "' + c[4] + '" não existe; usei ' + (vinc === 'intermitente' ? 'qualquer turno' : 'o primeiro') + '.');
      if (!sexo) erros.push('Linha ' + (i + 1) + ': sexo não informado para ' + c[0] + '.');
      novos.push(novaPessoa({ nome: c[0], sexo: sexo, funcao: c[2] || '', vinculo: vinc, turno: turno }));
    });
    if (!novos.length) { $('#imp-erro').textContent = 'Nenhuma linha válida.'; $('#imp-erro').classList.add('is-visible'); return; }
    estado.equipe = estado.equipe.concat(novos);
    salvar(); renderEquipe(); renderCobertura();
    $('#imp-texto').value = '';
    if (erros.length) { $('#imp-erro').textContent = novos.length + ' adicionados. ' + erros.join(' '); $('#imp-erro').classList.add('is-visible'); }
    else { $('#imp-erro').classList.remove('is-visible'); $('#dlg-importar').close(); }
  });

  /* ---------- 4. Cobertura ---------- */
  var tbCob = $('#tbl-cobertura');
  function sugestao(nFixos) {
    var abertos = estado.empresa.dias.filter(Boolean).length || 7;
    return Math.floor(nFixos * 5 / abertos);
  }
  function renderCobertura() {
    var ctx = M.preparar(dados(), { mes: estado.mes });
    var grupos = ctx.grupos;
    $('#cob-vazio').hidden = grupos.length > 0;
    $('#btn-sugerir').hidden = !grupos.length;
    tbCob.hidden = !grupos.length;
    if (!grupos.length) return;
    $('thead', tbCob).innerHTML = '<tr><th scope="col">Função · turno</th><th scope="col">Equipe</th>' +
      ORDEM_SEMANA.map(function (d) { return '<th scope="col">' + DIA_CURTO[d] + '</th>'; }).join('') + '<th scope="col">Feriado</th></tr>';
    $('tbody', tbCob).innerHTML = grupos.map(function (g) {
      var t = ctx.turnos[g.turno];
      var fixos = ctx.pessoas.filter(function (p) { return p.fixo && M.grupo(p.funcao, p.turno) === g.chave; }).length;
      var ints = ctx.pessoas.filter(function (p) { return !p.fixo && p.fkey === g.chave.split('|')[0] && (p.turno === '*' || p.turno === g.turno); }).length;
      if (!estado.cobertura[g.chave]) {
        var s = sugestao(fixos);
        estado.cobertura[g.chave] = [s, s, s, s, s, s, s, s];
      }
      var arr = estado.cobertura[g.chave];
      var cel = function (i, rot) {
        var fechado = i < 7 && !estado.empresa.dias[i];
        return '<td><input type="number" min="0" max="99" step="1" inputmode="numeric" data-cob="' + esc(g.chave) + '" data-i="' + i + '" value="' + (fechado ? '' : (+arr[i] || 0)) + '"' + (fechado ? ' disabled placeholder="—"' : '') + ' aria-label="' + esc(g.funcao + ' ' + (t ? t.cod : '') + ', ' + rot) + '"></td>';
      };
      return '<tr><th scope="row">' + esc(g.funcao) + ' <span class="cod">' + esc(t ? t.cod : '') + '</span></th>' +
        '<td class="cob-eq">' + fixos + (fixos === 1 ? ' fixo' : ' fixos') + (ints ? '<small>+' + ints + ' interm.</small>' : '') + '</td>' +
        ORDEM_SEMANA.map(function (d) { return cel(d, DIA_CURTO[d]); }).join('') + cel(7, 'feriado') + '</tr>';
    }).join('');
    gravar();
  }
  var renderCoberturaDebounce = debounce(renderCobertura, 400);
  tbCob.addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-cob');
    if (!k) return;
    var arr = estado.cobertura[k] || (estado.cobertura[k] = [0, 0, 0, 0, 0, 0, 0, 0]);
    arr[+e.target.getAttribute('data-i')] = Math.max(0, Math.round(+e.target.value || 0));
    salvar();
  });
  $('#btn-sugerir').addEventListener('click', function () {
    var ctx = M.preparar(dados(), { mes: estado.mes });
    ctx.grupos.forEach(function (g) {
      var n = ctx.pessoas.filter(function (p) { return p.fixo && M.grupo(p.funcao, p.turno) === g.chave; }).length;
      var s = sugestao(n), dom = s;
      estado.cobertura[g.chave] = [dom, s, s, s, s, s, s, dom];
    });
    salvar(); renderCobertura();
  });

  /* ---------- 5. Gerar ---------- */
  function coletarAnterior(mes) {
    var ini = mes + '-01', limite = D.soma(ini, -63), ant = {};
    Object.keys(estado.escalas).filter(function (k) { return k < mes; }).sort().forEach(function (k) {
      var c = estado.escalas[k].celulas || {}, fimK = D.fimDoMes(k);
      Object.keys(c).forEach(function (id) {
        Object.keys(c[id]).forEach(function (s) {
          if (s < ini && s >= limite && s <= fimK) (ant[id] = ant[id] || {})[s] = c[id][s];
        });
      });
    });
    return ant;
  }
  function problemasCadastro() {
    var p = [];
    if (!/^\d{4}-\d{2}$/.test(estado.mes)) p.push('Escolha o mês da escala.');
    if (!estado.empresa.dias.some(Boolean)) p.push('Marque ao menos um dia em que a empresa funciona.');
    if (!estado.equipe.length) p.push('Cadastre a equipe (passo 3).');
    var cods = {};
    estado.turnos.forEach(function (t) {
      var c = String(t.cod || '').toUpperCase();
      if (!c) p.push('Um dos turnos está sem código.');
      else if (RESERVADOS[c]) p.push('O código ' + c + ' é reservado (F, FR, FE, AF e LI indicam folga, feriado e ausências). Troque o código do turno.');
      else if (cods[c]) p.push('Há dois turnos com o código ' + c + '.');
      cods[c] = 1;
      if (!t.ini || !t.fim) p.push('Informe entrada e saída do turno ' + (c || '') + '.');
    });
    var semTurno = estado.equipe.filter(function (x) { return x.vinculo !== 'intermitente' && !turnoPorId(x.turno); });
    if (semTurno.length) p.push('Escolha o turno de: ' + semTurno.map(function (x) { return x.nome || 'funcionário sem nome'; }).join(', ') + '.');
    var semSexo = estado.equipe.filter(function (x) { return x.sexo !== 'F' && x.sexo !== 'M'; });
    if (semSexo.length) p.push('Informe o sexo de: ' + semSexo.map(function (x) { return x.nome || 'funcionário sem nome'; }).join(', ') + ' (muda a regra da folga no domingo).');
    var semFuncao = estado.equipe.filter(function (x) { return !String(x.funcao || '').trim(); });
    if (semFuncao.length) p.push('Informe a função de: ' + semFuncao.map(function (x) { return x.nome || 'funcionário sem nome'; }).join(', ') + '.');
    return p.filter(function (x, i, a) { return a.indexOf(x) === i; });
  }
  function gerar(novaOpcao) {
    var erro = $('#g-erro'), probs = problemasCadastro();
    if (probs.length) { erro.innerHTML = probs.map(esc).join('<br>'); erro.classList.add('is-visible'); return; }
    erro.classList.remove('is-visible');
    if (novaOpcao) estado.semente = (estado.semente || 1) + 1;
    var mes = estado.mes, antigo = estado.escalas[mes] || {};
    var ajustes = estado.manterAjustes ? clone(antigo.ajustes || {}) : {};
    var btn = $('#btn-gerar'), btn2 = $('#btn-outra'), txt = btn.innerHTML;
    btn.disabled = btn2.disabled = true; btn.textContent = 'Gerando…';
    setTimeout(function () {
      try {
        var r = M.gerar(dados(), { mes: mes, semente: estado.semente, ajustes: ajustes, anterior: coletarAnterior(mes) });
        estado.escalas[mes] = { geradoEm: new Date().toISOString(), semente: estado.semente, celulas: r.celulas, ajustes: ajustes, originais: {}, hash: hashDados() };
        gravar(); renderResultado();
        $('#resultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (ex) {
        erro.textContent = 'Não foi possível gerar a escala. Confira os dados e tente de novo.';
        erro.classList.add('is-visible');
        if (window.console) console.error(ex);
      } finally {
        btn.disabled = btn2.disabled = false; btn.innerHTML = txt;
      }
    }, 30);
  }
  $('#btn-gerar').addEventListener('click', function () { gerar(false); });
  $('#btn-outra').addEventListener('click', function () { gerar(true); });

  /* ---------- Resultado ---------- */
  var atual = null; // { ctx, v, reg }
  function marcarDesatualizada() {
    var reg = estado.escalas[estado.mes];
    var aviso = $('#r-desatualizada');
    if (aviso) aviso.hidden = !reg || reg.hash === hashDados();
  }
  function atualizarTitulo() {
    if (!atual) return;
    $('#t-resultado').textContent = 'Escala de ' + nomeMes(estado.mes) + (estado.empresa.nome ? ' · ' + estado.empresa.nome : '');
  }
  function codigoVisivel(ctx, c) {
    if (M.ehTrabalho(c)) { var t = ctx.turnos[c]; return t ? t.cod : '?'; }
    return c || '';
  }
  function classeCod(ctx, c) {
    if (M.ehTrabalho(c)) { var i = ctx.ordemTurnos.indexOf(c); return 'c-t c-t' + (i < 0 ? 0 : i % 6); }
    if (c === 'F') return 'c-f';
    if (c === 'FR') return 'c-fr';
    if (c === 'FE' || c === 'AF' || c === 'LI') return 'c-aus';
    return 'c-vazio';
  }
  function renderResultado() {
    var reg = estado.escalas[estado.mes], box = $('#resultado');
    if (!reg || !reg.celulas) { box.hidden = true; atual = null; return; }
    var ctx = M.preparar(dados(), { mes: estado.mes, ajustes: reg.ajustes || {}, anterior: coletarAnterior(estado.mes) });
    ctx.pessoas = ctx.pessoas.filter(function (p) { return reg.celulas[p.id]; });
    var v = M.validar(ctx, reg.celulas, hoje());
    atual = { ctx: ctx, v: v, reg: reg };
    box.hidden = false;
    atualizarTitulo();
    var r0 = M.regime(ctx.mesFim);
    $('#r-sub').textContent = 'Semana de ' + (ctx.inicioSemana === 1 ? 'segunda a domingo' : 'domingo a sábado') + ' · ' +
      (r0.folgas === 2 ? '2 folgas por semana, até ' + r0.horas + 'h semanais e ' + (r0.diaria > 480 ? 'até 8h24 por dia (EC 141/2026; STF)' : '8h por dia (EC 141/2026)') : 'regra anterior à EC 141/2026') +
      ' · gerada em ' + new Date(reg.geradoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    marcarDesatualizada();
    renderCards(ctx, v); renderLegenda(ctx); renderGrade(ctx, v, reg); renderAlertas(ctx, v); renderConvocacoes(ctx, v);
  }
  function renderCards(ctx, v) {
    var fixos = ctx.pessoas.filter(function (p) { return p.fixo; }), ints = ctx.pessoas.length - fixos.length;
    var doms = fixos.map(function (p) { return v.resumo[p.id].domFolga; });
    var tot = 0, ok = 0;
    Object.keys(v.cobertura).forEach(function (k) { Object.keys(v.cobertura[k]).forEach(function (s) { var x = v.cobertura[k][s]; if (x.min > 0) { tot++; if (x.tem >= x.min) ok++; } }); });
    var c = v.contagem;
    var cards = [
      ['i-users', 'Equipe', fixos.length + (fixos.length === 1 ? ' fixo' : ' fixos') + (ints ? ' · ' + ints + ' interm.' : '')],
      [c.erro ? 'i-alert' : 'i-check', 'Conferência', c.erro ? c.erro + (c.erro === 1 ? ' problema' : ' problemas') : (c.atencao ? 'Sem erros · ' + c.atencao + (c.atencao === 1 ? ' atenção' : ' atenções') : 'Tudo certo'), c.erro ? 'is-erro' : c.atencao ? 'is-atencao' : 'is-ok'],
      ['i-calendar', 'Domingos de folga', doms.length ? (Math.min.apply(null, doms) === Math.max.apply(null, doms) ? Math.min.apply(null, doms) + ' por pessoa' : 'de ' + Math.min.apply(null, doms) + ' a ' + Math.max.apply(null, doms) + ' por pessoa') : '—'],
      ['i-shield', 'Mínimo de pessoas', tot ? Math.round(ok / tot * 100) + '% dos turnos atendidos' : 'Sem mínimo definido'],
      ['i-clock', 'Intermitentes', v.convocacoes.length + (v.convocacoes.length === 1 ? ' convocação' : ' convocações')]
    ];
    $('#r-cards').innerHTML = cards.map(function (x) {
      return '<div class="esc-card ' + (x[3] || '') + '">' + icon(x[0]) + '<span>' + esc(x[1]) + '</span><strong>' + esc(x[2]) + '</strong></div>';
    }).join('');
  }
  function renderLegenda(ctx) {
    var itens = ctx.ordemTurnos.map(function (id) {
      var t = ctx.turnos[id];
      return '<span class="leg"><b class="c c-t c-t' + (ctx.ordemTurnos.indexOf(id) % 6) + '">' + esc(t.cod) + '</b>' + esc((t.nome ? t.nome + ' ' : '') + t.ini + '–' + t.fim) + ' <small>' + M.horas(t.trabalho) + (t.intervalo ? ', intervalo ' + t.intervalo + ' min' : '') + '</small></span>';
    });
    itens.push('<span class="leg"><b class="c c-f">F</b>Folga</span>', '<span class="leg"><b class="c c-fr">FR</b>Feriado</span>',
      '<span class="leg"><b class="c c-aus">FE</b>Férias</span>', '<span class="leg"><b class="c c-aus">AF</b>Afastamento</span>', '<span class="leg"><b class="c c-aus">LI</b>Licença</span>',
      '<span class="leg no-print"><b class="c c-t c-t0 is-aj">A</b>Ajustado à mão</span>', '<span class="leg"><b class="c c-t c-t0 is-conv">A</b>Intermitente convocado</span>');
    $('#r-legenda').innerHTML = itens.join('');
  }
  function renderGrade(ctx, v, reg) {
    var ajustes = reg.ajustes || {};
    var marcados = {};
    v.alertas.forEach(function (a) { if (a.nivel === 'erro' && a.pessoaId) a.datas.forEach(function (s) { marcados[a.pessoaId + '|' + s] = true; }); });
    var dias = ctx.dias;
    var antes = dias.filter(function (s) { return s < ctx.mesIni; }).length, depois = dias.filter(function (s) { return s > ctx.mesFim; }).length;
    // linha de título de grupo: separa as colunas de fora do mês para a impressão poder escondê-las
    var linhaGrupo = function (texto, extra) {
      return '<tr class="g-grupo' + (extra || '') + '"><th scope="rowgroup"><span>' + esc(texto) + '</span></th>' +
        (antes ? '<td class="is-fora" colspan="' + antes + '"></td>' : '') +
        '<td colspan="' + ctx.diasMes.length + '"></td>' +
        (depois ? '<td class="is-fora" colspan="' + depois + '"></td>' : '') +
        '<td colspan="5"></td></tr>';
    };
    var cab = '<thead><tr><th scope="col" class="g-nome">Funcionário</th>' + dias.map(function (s, i) {
      var f = ctx.feriados[s], cls = ['g-dia'];
      if (s < ctx.mesIni || s > ctx.mesFim) cls.push('is-fora');
      if (D.dow(s) === 0) cls.push('is-dom');
      if (f && f.ativo) cls.push('is-fer');
      if (i && i % 7 === 0) cls.push('ini-semana');
      return '<th scope="col" class="' + cls.join(' ') + '"' + (f && f.ativo ? ' title="' + esc(f.nome) + '"' : '') + '><span>' + s.slice(8, 10) + '</span><small>' + DIA_LETRA[D.dow(s)] + '</small></th>';
    }).join('') + '<th scope="col" class="g-res" title="Dias trabalhados no mês">Trab.</th><th scope="col" class="g-res" title="Folgas no mês">Folgas</th><th scope="col" class="g-res" title="Domingos de folga no mês">Dom.</th><th scope="col" class="g-res" title="Feriados trabalhados">Fer.</th><th scope="col" class="g-res" title="Horas no mês">Horas</th></tr></thead>';

    var pessoas = ctx.pessoas.slice().sort(function (a, b) {
      return a.funcao.localeCompare(b.funcao, 'pt-BR') || (a.fixo === b.fixo ? 0 : a.fixo ? -1 : 1) ||
        ctx.ordemTurnos.indexOf(a.turno) - ctx.ordemTurnos.indexOf(b.turno) || a.nome.localeCompare(b.nome, 'pt-BR');
    });
    var corpo = '', funcaoAtual = null;
    pessoas.forEach(function (p) {
      if (p.fkey !== funcaoAtual) {
        funcaoAtual = p.fkey;
        corpo += linhaGrupo(p.funcao);
      }
      var t = ctx.turnos[p.turno], r = v.resumo[p.id];
      var temAlerta = v.alertas.some(function (a) { return a.pessoaId === p.id && a.nivel === 'erro'; });
      corpo += '<tr data-pessoa="' + esc(p.id) + '"><th scope="row" class="g-nome' + (temAlerta ? ' tem-alerta' : '') + '"><strong>' + esc(p.nome) + '</strong><small>' +
        esc([p.fixo ? (t ? t.cod : '?') : 'Qualquer turno', VINC_CURTO[p.vinculo], p.sexo].filter(Boolean).join(' · ')) + (p.idade !== null && p.idade < 18 ? ' · menor' : '') + '</small></th>';
      dias.forEach(function (s, i) {
        var c = reg.celulas[p.id][s], fora = s < ctx.mesIni || s > ctx.mesFim, depois = s > ctx.mesFim;
        var cls = ['c', classeCod(ctx, c)];
        if (fora) cls.push('is-fora');
        if (D.dow(s) === 0) cls.push('is-dom');
        if (ctx.ehFeriado(s)) cls.push('is-fer');
        if (i && i % 7 === 0) cls.push('ini-semana');
        if (ajustes[p.id] && ajustes[p.id][s] !== undefined) cls.push('is-aj');
        if (!p.fixo && M.ehTrabalho(c)) cls.push('is-conv');
        if (marcados[p.id + '|' + s]) cls.push('is-alerta');
        var txt = codigoVisivel(ctx, c);
        var rot = p.nome + ', ' + longa(s) + ': ' + (M.ehTrabalho(c) ? 'turno ' + txt : (COD_NOME[c] || 'vazio'));
        corpo += '<td class="' + cls.join(' ') + '">' + (depois ? '<span aria-label="' + esc(rot) + '">' + esc(txt) + '</span>'
          : '<button type="button" data-p="' + esc(p.id) + '" data-d="' + s + '" aria-label="' + esc(rot) + '">' + esc(txt) + '</button>') + '</td>';
      });
      corpo += '<td class="g-res">' + r.trab + '</td><td class="g-res">' + (p.fixo ? r.folgas : '—') + '</td><td class="g-res">' + (p.fixo ? r.domFolga : '—') + '</td><td class="g-res">' + (r.ferTrab.length || '') + '</td><td class="g-res">' + M.horas(r.min) + '</td></tr>';
    });
    // cobertura
    if (ctx.grupos.length) {
      corpo += linhaGrupo('Na escala / mínimo', ' g-grupo--cob');
      ctx.grupos.forEach(function (g) {
        var t = ctx.turnos[g.turno], linha = v.cobertura[g.chave] || {};
        corpo += '<tr class="g-cob"><th scope="row" class="g-nome"><strong>' + esc(g.funcao) + '</strong><small>Turno ' + esc(t ? t.cod : '') + '</small></th>';
        dias.forEach(function (s, i) {
          var x = linha[s], cls = ['c'];
          if (i && i % 7 === 0) cls.push('ini-semana');
          if (s < ctx.mesIni || s > ctx.mesFim) cls.push('is-fora');
          if (!x) { corpo += '<td class="' + cls.join(' ') + '"></td>'; return; }
          if (x.tem < x.min) cls.push('falta');
          corpo += '<td class="' + cls.join(' ') + '" title="' + x.tem + ' trabalhando, mínimo ' + x.min + '">' + (x.min ? x.tem + '<small>/' + x.min + '</small>' : (x.tem || '')) + '</td>';
        });
        corpo += '<td class="g-res" colspan="5"></td></tr>';
      });
    }
    $('#r-grade').innerHTML = cab + '<tbody>' + corpo + '</tbody>';
  }

  var filtroAlerta = 'todos';
  function renderAlertas(ctx, v) {
    var c = v.contagem;
    var filtros = [['todos', 'Todos', v.alertas.length], ['erro', 'Problemas', c.erro], ['atencao', 'Atenção', c.atencao], ['info', 'Informações', c.info]];
    $('#r-filtros').innerHTML = filtros.filter(function (f) { return f[0] === 'todos' || f[2]; }).map(function (f) {
      return '<button type="button" class="filter-btn" data-filtro="' + f[0] + '" aria-pressed="' + (filtroAlerta === f[0]) + '">' + f[1] + ' (' + f[2] + ')</button>';
    }).join('');
    var lista = v.alertas.filter(function (a) { return filtroAlerta === 'todos' || a.nivel === filtroAlerta; });
    if (!v.alertas.length) {
      $('#r-alertas').innerHTML = '<li class="alerta alerta--ok">' + icon('i-check') + '<div><p class="alerta-t">Nenhum problema encontrado</p><p>Confira também as regras da convenção coletiva da categoria.</p></div></li>';
      return;
    }
    $('#r-alertas').innerHTML = lista.map(function (a) {
      var ic = a.nivel === 'info' ? 'i-info' : 'i-alert';
      return '<li class="alerta alerta--' + a.nivel + '">' + icon(ic) + '<div>' +
        '<p class="alerta-t">' + (a.pessoa ? '<strong>' + esc(a.pessoa) + '</strong> · ' : '') + esc(a.titulo) + '</p>' +
        '<p>' + esc(a.texto) + '</p>' +
        (a.base ? '<p class="alerta-base">' + esc(a.base) + '</p>' : '') +
        (a.pessoaId && a.datas.length ? '<button type="button" class="link-btn no-print" data-ver="' + esc(a.pessoaId) + '" data-dia="' + a.datas[0] + '">Ver na escala</button>' : '') +
        '</div></li>';
    }).join('');
  }
  $('#r-filtros').addEventListener('click', function (e) {
    var b = e.target.closest('[data-filtro]');
    if (!b || !atual) return;
    filtroAlerta = b.getAttribute('data-filtro');
    renderAlertas(atual.ctx, atual.v);
  });
  $('#r-alertas').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ver]');
    if (!b) return;
    var cel = $('#r-grade button[data-p="' + b.getAttribute('data-ver') + '"][data-d="' + b.getAttribute('data-dia') + '"]');
    if (!cel) return;
    cel.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    var td = cel.parentNode; td.classList.remove('pisca'); void td.offsetWidth; td.classList.add('pisca');
    setTimeout(function () { cel.focus({ preventScroll: true }); }, 400);
  });

  function renderConvocacoes(ctx, v) {
    var box = $('#r-conv'), ints = ctx.pessoas.filter(function (p) { return !p.fixo; });
    if (!ints.length) { box.innerHTML = '<p class="hint">Não há intermitentes na equipe.</p>'; return; }
    if (!v.convocacoes.length) { box.innerHTML = '<p class="hint">Nenhum intermitente precisou ser chamado neste mês.</p>'; return; }
    var hj = hoje(), nomes = {};
    ctx.pessoas.forEach(function (p) { nomes[p.id] = p.nome; });
    box.innerHTML = '<div class="tbl-wrap"><table class="tbl-conv"><thead><tr><th scope="col">Intermitente</th><th scope="col">Dia</th><th scope="col">Turno</th><th scope="col">Avisar até</th></tr></thead><tbody>' +
      v.convocacoes.map(function (c) {
        var t = ctx.turnos[c.turno], venc = c.ate < hj, ult = c.ate === hj;
        return '<tr><td>' + esc(nomes[c.pessoaId]) + '</td><td>' + DIA_CURTO[D.dow(c.data)] + ' ' + curta(c.data) + '</td><td>' + esc(t ? t.cod + ' · ' + t.ini + '–' + t.fim : c.turno) + '</td>' +
          '<td class="' + (venc ? 'is-venc' : ult ? 'is-hoje' : '') + '">' + DIA_CURTO[D.dow(c.ate)] + ' ' + curta(c.ate) + (venc ? ' <small>prazo vencido</small>' : ult ? ' <small>último dia</small>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ---------- Ajuste manual de um dia ---------- */
  var dlgDia = $('#dlg-dia'), alvo = null;
  $('#r-grade').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]');
    if (!b || !atual) return;
    abrirDia(b.getAttribute('data-p'), b.getAttribute('data-d'));
  });
  function abrirDia(pid, s) {
    var ctx = atual.ctx, reg = atual.reg, p = ctx.pessoas.filter(function (x) { return x.id === pid; })[0];
    if (!p) return;
    alvo = { pid: pid, s: s };
    var c = reg.celulas[pid][s], f = ctx.feriados[s];
    $('#dlg-dia-t').textContent = p.nome;
    $('#dlg-dia-quando').textContent = longa(s) + (f && f.ativo ? ' · ' + f.nome : '') + (s < ctx.mesIni ? ' · mês anterior' : '');
    var ops = ctx.ordemTurnos.map(function (id) { var t = ctx.turnos[id]; return [id, t.cod, (t.nome ? t.nome + ' · ' : '') + t.ini + '–' + t.fim]; });
    ops.push(['F', 'F', 'Folga']);
    if (f && f.ativo) ops.push(['FR', 'FR', 'Folga do feriado']);
    if (!p.fixo) ops.push(['', '—', 'Não chamado']);
    ops.push(['FE', 'FE', 'Férias'], ['AF', 'AF', 'Afastamento ou atestado'], ['LI', 'LI', 'Licença']);
    $('#dlg-dia-opcoes').innerHTML = ops.map(function (o) {
      return '<button type="button" class="dia-op" data-cod="' + esc(o[0]) + '" aria-pressed="' + (o[0] === c) + '"><b class="c ' + classeCod(ctx, o[0]) + '">' + esc(o[1]) + '</b><span>' + esc(o[2]) + '</span></button>';
    }).join('');
    var aj = reg.ajustes && reg.ajustes[pid] && reg.ajustes[pid][s] !== undefined;
    $('#dlg-dia-restaurar').closest('.modal-actions').hidden = !aj;
    dlgDia.showModal();
  }
  $('#dlg-dia-opcoes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cod]');
    if (!b || !alvo) return;
    var reg = estado.escalas[estado.mes], cod = b.getAttribute('data-cod');
    reg.ajustes = reg.ajustes || {}; reg.originais = reg.originais || {};
    var orig = reg.originais[alvo.pid] = reg.originais[alvo.pid] || {};
    if (orig[alvo.s] === undefined && !(reg.ajustes[alvo.pid] && reg.ajustes[alvo.pid][alvo.s] !== undefined)) orig[alvo.s] = reg.celulas[alvo.pid][alvo.s];
    (reg.ajustes[alvo.pid] = reg.ajustes[alvo.pid] || {})[alvo.s] = cod;
    reg.celulas[alvo.pid][alvo.s] = cod;
    fecharDia();
  });
  $('#dlg-dia-restaurar').addEventListener('click', function () {
    if (!alvo) return;
    var reg = estado.escalas[estado.mes];
    var orig = reg.originais && reg.originais[alvo.pid];
    if (orig && orig[alvo.s] !== undefined) { reg.celulas[alvo.pid][alvo.s] = orig[alvo.s]; delete orig[alvo.s]; }
    if (reg.ajustes && reg.ajustes[alvo.pid]) delete reg.ajustes[alvo.pid][alvo.s];
    fecharDia();
  });
  function fecharDia() {
    var a = alvo;
    gravar(); dlgDia.close(); renderResultado();
    var b = $('#r-grade button[data-p="' + a.pid + '"][data-d="' + a.s + '"]');
    if (b) b.focus();
  }

  /* ---------- Imprimir, planilha e arquivo ---------- */
  $('#btn-imprimir').addEventListener('click', function () { window.print(); });
  function baixar(nome, tipo, conteudo) {
    var blob = new Blob([conteudo], { type: tipo }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  $('#btn-csv').addEventListener('click', function () {
    if (!atual) return;
    var ctx = atual.ctx, v = atual.v, reg = atual.reg;
    var q = function (x) { x = String(x == null ? '' : x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    var linhas = [];
    linhas.push(['Escala de ' + nomeMes(estado.mes) + (estado.empresa.nome ? ' - ' + estado.empresa.nome : '')].map(q).join(';'));
    linhas.push(['Funcionário', 'Função', 'Vínculo', 'Sexo', 'Turno'].concat(ctx.diasMes.map(function (s) { return curta(s) + ' ' + DIA_CURTO[D.dow(s)]; }))
      .concat(['Dias trabalhados', 'Folgas', 'Domingos de folga', 'Feriados trabalhados', 'Horas']).map(q).join(';'));
    ctx.pessoas.forEach(function (p) {
      var r = v.resumo[p.id], t = ctx.turnos[p.turno];
      linhas.push([p.nome, p.funcao, VINCULOS[p.vinculo], p.sexo, p.fixo ? (t ? t.cod : '') : 'Qualquer']
        .concat(ctx.diasMes.map(function (s) { return codigoVisivel(ctx, reg.celulas[p.id][s]); }))
        .concat([r.trab, p.fixo ? r.folgas : '', p.fixo ? r.domFolga : '', r.ferTrab.length, M.horas(r.min)]).map(q).join(';'));
    });
    linhas.push('');
    linhas.push('Legenda');
    ctx.ordemTurnos.forEach(function (id) { var t = ctx.turnos[id]; linhas.push([t.cod, (t.nome || '') + ' ' + t.ini + '-' + t.fim + ' (intervalo ' + t.intervalo + ' min, ' + M.horas(t.trabalho) + ')'].map(q).join(';')); });
    [['F', 'Folga'], ['FR', 'Feriado'], ['FE', 'Férias'], ['AF', 'Afastamento'], ['LI', 'Licença']].forEach(function (x) { linhas.push(x.map(q).join(';')); });
    baixar('escala-' + estado.mes + '.csv', 'text/csv;charset=utf-8', '﻿' + linhas.join('\r\n'));
  });
  $('#btn-salvar').addEventListener('click', function () {
    baixar('escala-5x2-' + estado.mes + '.json', 'application/json', JSON.stringify(estado, null, 1));
  });
  $('#arquivo-abrir').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var leitor = new FileReader();
    leitor.onload = function () {
      var novo = null;
      try { novo = normalizar(JSON.parse(leitor.result)); } catch (ex) { novo = null; }
      if (!novo) { avisoSalvo.textContent = 'Este arquivo não é uma escala salva por esta ferramenta.'; return; }
      msgSalvo = 'Arquivo aberto: ' + f.name + '. Os dados agora estão salvos neste navegador.';
      estado = novo; gravar(); renderTudo();
    };
    leitor.readAsText(f);
    e.target.value = '';
  });
  $('#btn-apagar').addEventListener('click', function (e) {
    confirmar(e.currentTarget, 'Apagar tudo? Clique de novo', function () {
      try { localStorage.removeItem(CHAVE); } catch (ex) { /* sem armazenamento */ }
      estado = novoEstado(); renderTudo();
      avisoSalvo.textContent = 'Dados apagados deste navegador.';
    });
  });

  /* ---------- Início ---------- */
  function renderTudo() {
    renderEmpresa(); renderRegime(); renderFeriados(); renderTurnos(); renderEquipe(); renderCobertura(); renderResultado();
  }
  renderTudo();
  if (estado.equipe.length) avisoSalvo.textContent = 'Seus dados anteriores foram carregados deste navegador.';
})();
