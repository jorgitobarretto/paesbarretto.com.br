/* =====================================================================
   Gerador de escala 5x2 — motor (regras e montagem, sem interface)
   ---------------------------------------------------------------------
   Regras aplicadas (conferidas em dezembro de 2026):
   - Duas folgas remuneradas por semana, de 24 h cada, juntas ou separadas,
     uma preferencialmente no domingo: CF, art. 7º, XV (EC 141/2026),
     exigível desde 16/12/2026.
   - Limite semanal: 42 h de 16/12/2026 a 15/12/2027 e 40 h a partir de
     16/12/2027 (EC 141/2026, art. 6º). Limite diário de 8 h (CF, art. 7º, XIII).
   - Nunca mais de 6 dias seguidos de trabalho (orientação do MTE para a
     escala 5x2; OJ 410 da SDI-1 do TST).
   - Folga no domingo: comércio, pelo menos 1 vez a cada 3 semanas
     (Lei 10.101/2000, art. 6º, parágrafo único); demais atividades, 1 vez a
     cada 4 semanas (orientação do MTE); mulheres, escala quinzenal
     (CLT, art. 386). Os números podem ser ajustados pela empresa.
   - Feriado: folga ou pagamento em dobro (Lei 605/1949, art. 9º; Súm. 146
     do TST). Folga em feriado não conta como uma das duas folgas semanais.
   - Interjornada de 11 h (CLT, art. 66) e intervalos (CLT, art. 71).
   - Intermitente: convocação com 3 dias corridos de antecedência
     (CLT, art. 452-A, § 1º).
   Funciona no navegador (window.PBEscalaMotor) e no Node (testes).
   ===================================================================== */
(function (raiz, fabrica) {
  var api = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.PBEscalaMotor = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DIA_MS = 86400000;
  var INICIO_42 = '2026-12-16';
  var INICIO_40 = '2027-12-16';
  // Códigos de dia que não são trabalho
  var DESCANSO = { F: 'Folga', FR: 'Feriado', FE: 'Férias', AF: 'Afastamento', LI: 'Licença', '': '' };
  var AUSENCIA = { FE: 1, AF: 1, LI: 1 };
  var CINCO_POR_DOIS = { folgas: 2 };

  /* ---------- Datas (texto AAAA-MM-DD, sempre em UTC) ---------- */
  function d2s(d) { return d.toISOString().slice(0, 10); }
  function s2d(s) { var p = String(s).split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  var cacheSoma = {}, cacheDow = {};
  function soma(s, n) {
    var k = s + '|' + n, v = cacheSoma[k];
    if (v === undefined) v = cacheSoma[k] = d2s(new Date(s2d(s).getTime() + n * DIA_MS));
    return v;
  }
  function dow(s) { // 0 = domingo
    var v = cacheDow[s];
    if (v === undefined) v = cacheDow[s] = s2d(s).getUTCDay();
    return v;
  }
  function difDias(a, b) { return Math.round((s2d(b) - s2d(a)) / DIA_MS); }
  function inicioDaSemana(s, inicio) { return soma(s, -((dow(s) - inicio + 7) % 7)); }
  function fimDoMes(mes) { var y = +mes.slice(0, 4), m = +mes.slice(5, 7); return d2s(new Date(Date.UTC(y, m, 0))); }
  function minutos(hhmm) { var p = String(hhmm || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
  function valida(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }

  function norm(s) {
    return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\|/g, ' ').replace(/\s+/g, ' ');
  }
  function grupo(funcao, turnoId) { return norm(funcao) + '|' + turnoId; }

  // Gerador pseudoaleatório com semente (mulberry32): mesma semente, mesma escala
  function aleatorio(semente) {
    var a = (semente >>> 0) || 1;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------- Regime da EC 141/2026 ---------- */
  // diaria: limite diário sem acordo de compensação nem convenção coletiva, em minutos.
  // Na transição (16/12/2026 a 15/12/2027), sem norma coletiva, as 42h podem ser
  // distribuídas em 5 dias de até 8h24, sem adicional sobre os 24 minutos (STF, ADIs 8.041 e 8.042).
  function regime(s) {
    if (s >= INICIO_40) return { horas: 40, folgas: 2, diaria: 480, chave: '40h', nome: 'jornada de 40 horas' };
    if (s >= INICIO_42) return { horas: 42, folgas: 2, diaria: 504, chave: '42h', nome: 'transição: 42 horas' };
    return { horas: 44, folgas: 1, diaria: 480, chave: '44h', nome: 'regra anterior: 44 horas e 1 folga' };
  }

  /* ---------- Feriados ---------- */
  function pascoa(ano) { // algoritmo de Meeus/Jones/Butcher
    var a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = Math.floor((a + 11 * h + 22 * l) / 451),
      mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return d2s(new Date(Date.UTC(ano, mes - 1, dia)));
  }

  function feriadosDoAno(ano) {
    var p = pascoa(ano), y = String(ano);
    return [
      [y + '-01-01', 'Confraternização Universal', 'nacional'],
      [soma(p, -48), 'Carnaval (segunda-feira)', 'facultativo'],
      [soma(p, -47), 'Carnaval (terça-feira)', 'facultativo'],
      [soma(p, -2), 'Sexta-feira Santa', 'religioso'],
      [y + '-04-21', 'Tiradentes', 'nacional'],
      [y + '-05-01', 'Dia do Trabalho', 'nacional'],
      [soma(p, 60), 'Corpus Christi', 'facultativo'],
      [y + '-09-07', 'Independência do Brasil', 'nacional'],
      [y + '-10-12', 'Nossa Senhora Aparecida', 'nacional'],
      [y + '-11-02', 'Finados', 'nacional'],
      [y + '-11-15', 'Proclamação da República', 'nacional'],
      [y + '-11-20', 'Dia Nacional de Zumbi e da Consciência Negra', 'nacional'],
      [y + '-12-25', 'Natal', 'nacional']
    ].map(function (f) { return { data: f[0], nome: f[1], tipo: f[2] }; });
  }

  // Feriados entre ini e fim (inclusive), já com as escolhas da empresa:
  // cfg = { ajustes: { 'AAAA-MM-DD': { ativo, aberta } }, extras: [{ id, data, nome, anual }] }
  function feriadosNoPeriodo(ini, fim, cfg) {
    cfg = cfg || {};
    var ajustes = cfg.ajustes || {}, extras = cfg.extras || [];
    var mapa = {};
    for (var ano = +ini.slice(0, 4); ano <= +fim.slice(0, 4); ano++) {
      feriadosDoAno(ano).forEach(function (f) {
        if (f.data >= ini && f.data <= fim) mapa[f.data] = { data: f.data, nome: f.nome, tipo: f.tipo, ativo: f.tipo !== 'facultativo', aberta: false };
      });
      extras.forEach(function (x) {
        if (!x || !x.data) return;
        var data = x.anual ? ano + x.data.slice(4) : x.data;
        if (!valida(data) || data < ini || data > fim) return;
        if (!x.anual && +data.slice(0, 4) !== ano) return;
        var atual = mapa[data];
        mapa[data] = { data: data, nome: atual ? atual.nome + ' / ' + x.nome : x.nome, tipo: 'local', extraId: x.id, ativo: true, aberta: false };
      });
    }
    Object.keys(mapa).forEach(function (d) {
      var a = ajustes[d];
      if (a) {
        if (typeof a.ativo === 'boolean') mapa[d].ativo = a.ativo;
        if (typeof a.aberta === 'boolean') mapa[d].aberta = a.aberta;
      }
    });
    return mapa;
  }

  /* ---------- Turnos ---------- */
  function sobrepoe(a1, a2, b1, b2) { return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1)); }
  function infoTurno(t) {
    var ini = minutos(t.ini), fim = minutos(t.fim);
    if (fim <= ini) fim += 1440; // termina no dia seguinte
    var intervalo = Math.max(0, Math.round(+t.intervalo || 0));
    var duracao = fim - ini;
    var trabalho = Math.max(0, duracao - intervalo);
    // trabalho noturno urbano: das 22h às 5h (CLT, art. 73, § 2º)
    var noturno = sobrepoe(ini, fim, -120, 300) + sobrepoe(ini, fim, 1320, 1740) + sobrepoe(ini, fim, 2760, 3180);
    noturno = Math.min(noturno, trabalho);
    return { iniMin: ini, fimMin: fim, intervalo: intervalo, duracao: duracao, trabalho: trabalho, noturno: noturno };
  }
  function folgaEntre(a, b) { return 1440 + b.iniMin - a.fimMin; } // minutos entre o fim de a e o início de b no dia seguinte

  function ehTrabalho(c) { return c != null && !Object.prototype.hasOwnProperty.call(DESCANSO, c); }

  function idadeEm(nasc, s) {
    if (!valida(nasc)) return null;
    var n = s2d(nasc), d = s2d(s);
    var idade = d.getUTCFullYear() - n.getUTCFullYear();
    if (d.getUTCMonth() < n.getUTCMonth() || (d.getUTCMonth() === n.getUTCMonth() && d.getUTCDate() < n.getUTCDate())) idade--;
    return idade;
  }

  function combinacoes(lista, k) {
    var res = [];
    if (k <= 0) return [[]];
    if (k >= lista.length) return [lista.slice()];
    (function rec(ini, atual) {
      if (atual.length === k) { res.push(atual.slice()); return; }
      for (var i = ini; i <= lista.length - (k - atual.length); i++) { atual.push(lista[i]); rec(i + 1, atual); atual.pop(); }
    })(0, []);
    return res;
  }

  /* ---------- Preparação ---------- */
  // dados = { empresa, feriados, turnos, equipe, cobertura }
  // op = { mes: 'AAAA-MM', ajustes: { id: { data: código } }, anterior: { id: { data: código } } }
  function preparar(dados, op) {
    dados = dados || {}; op = op || {};
    var emp = dados.empresa || {};
    var inicioSemana = emp.inicioSemana === 0 ? 0 : 1;
    var mes = op.mes;
    var mesIni = mes + '-01', mesFim = fimDoMes(mes);
    var horIni = inicioDaSemana(mesIni, inicioSemana);
    var horFim = soma(inicioDaSemana(mesFim, inicioSemana), 6);
    var dias = [], diasMes = [];
    for (var s = horIni; s <= horFim; s = soma(s, 1)) { dias.push(s); if (s >= mesIni && s <= mesFim) diasMes.push(s); }

    var abre = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return emp.dias ? !!emp.dias[i] : true; });
    var feriados = feriadosNoPeriodo(horIni, horFim, dados.feriados);
    var turnos = {}, ordemTurnos = [];
    (dados.turnos || []).forEach(function (t) {
      if (!t || !t.id) return;
      turnos[t.id] = Object.assign({}, t, infoTurno(t));
      ordemTurnos.push(t.id);
    });

    var atividade = emp.atividade || 'comercio';
    var semH = atividade === 'comercio' ? 3 : atividade === 'outras' ? 4 : Math.max(1, Math.round(+emp.semanasDomH || 3));
    var semM = atividade === 'personalizada' ? Math.max(1, Math.round(+emp.semanasDomM || 2)) : 2;

    var pessoas = (dados.equipe || []).filter(function (p) { return p && p.id; }).map(function (p, idx) {
      var fixo = p.vinculo !== 'intermitente';
      var turno = p.turno;
      if (fixo && !turnos[turno]) turno = '?';
      if (!fixo && turno !== '*' && !turnos[turno]) turno = '*';
      var aus = {};
      (p.ausencias || []).forEach(function (a) {
        if (!a || !AUSENCIA[a.tipo] || !valida(a.ini)) return;
        var fimA = valida(a.fim) && a.fim >= a.ini ? a.fim : a.ini;
        for (var d = a.ini > horIni ? a.ini : horIni; d <= fimA && d <= horFim; d = soma(d, 1)) aus[d] = a.tipo;
      });
      var mapaDias = function (lista) { var m = {}; (lista || []).forEach(function (i) { m[i] = true; }); return m; };
      var disp = mapaDias(p.disp);
      var semanasDom = p.sexo === 'F' ? Math.min(semM, semH) : semH;
      return {
        id: p.id, idx: idx, nome: p.nome || 'Sem nome', sexo: p.sexo === 'F' ? 'F' : p.sexo === 'M' ? 'M' : '',
        funcao: String(p.funcao || '').trim() || 'Sem função', fkey: norm(p.funcao || 'Sem função'),
        vinculo: p.vinculo || 'integral', fixo: fixo, turno: turno, turnoOriginal: p.turno,
        aus: aus, indisp: mapaDias(p.indisp), prefs: mapaDias(p.prefs),
        disp: disp, temDisp: Object.keys(disp).length > 0,
        maxDias: Math.max(1, Math.min(6, Math.round(+p.maxDias || 5))),
        semanasDom: semanasDom, maxRun: Math.max(0, semanasDom - 1),
        idade: idadeEm(p.nasc, mesIni), fundamental: !!p.fundamental, lactante: !!p.lactante, obs: p.obs || ''
      };
    });

    var cobertura = dados.cobertura || {};
    var ctx = {
      mes: mes, mesIni: mesIni, mesFim: mesFim, horIni: horIni, horFim: horFim, dias: dias, diasMes: diasMes,
      inicioSemana: inicioSemana, abre: abre, feriados: feriados, turnos: turnos, ordemTurnos: ordemTurnos,
      atividade: atividade, semanasDomH: semH, semanasDomM: semM, folgasSeguidas: emp.folgasSeguidas !== false,
      pessoas: pessoas, cobertura: cobertura,
      ajustes: op.ajustes || {}, anterior: op.anterior || {}
    };
    ctx.ehFeriado = function (s) { var f = feriados[s]; return !!(f && f.ativo); };
    ctx.aberta = function (s) {
      if (!abre[dow(s)]) return false;
      var f = feriados[s];
      return !(f && f.ativo && !f.aberta);
    };
    ctx.ehFeriadoAberto = function (s) { return ctx.ehFeriado(s) && ctx.aberta(s); };
    var cacheMin = {};
    ctx.minimo = function (chave, s) {
      var k = chave + '#' + s, v = cacheMin[k];
      if (v !== undefined) return v;
      var arr = cobertura[chave];
      v = !arr || !ctx.aberta(s) ? 0 : Math.max(0, Math.round(+arr[ctx.ehFeriado(s) ? 7 : dow(s)] || 0));
      cacheMin[k] = v;
      return v;
    };
    // grupos de cobertura que existem na equipe (função + turno)
    var grupos = {};
    pessoas.forEach(function (p) {
      if (p.fixo && turnos[p.turno]) grupos[grupo(p.funcao, p.turno)] = { chave: grupo(p.funcao, p.turno), funcao: p.funcao, turno: p.turno };
    });
    pessoas.forEach(function (p) {
      if (!p.fixo && turnos[p.turno]) {
        var k = grupo(p.funcao, p.turno);
        if (!grupos[k]) grupos[k] = { chave: k, funcao: p.funcao, turno: p.turno };
      }
    });
    ctx.grupos = Object.keys(grupos).map(function (k) { return grupos[k]; }).sort(function (a, b) {
      return a.funcao.localeCompare(b.funcao, 'pt-BR') || ordemTurnos.indexOf(a.turno) - ordemTurnos.indexOf(b.turno);
    });
    return ctx;
  }

  // Situação de um dia que não depende do gerador (ajuste, mês anterior, ausência, empresa fechada)
  function fixoDoDia(ctx, p, s) {
    var aj = ctx.ajustes[p.id];
    if (aj && aj[s] !== undefined) return aj[s];
    if (s < ctx.mesIni) { var an = ctx.anterior[p.id]; if (an && an[s] !== undefined) return an[s]; }
    if (p.aus[s]) return p.aus[s];
    var d = dow(s);
    if (!ctx.abre[d]) return p.fixo ? 'F' : '';
    var f = ctx.feriados[s];
    if (f && f.ativo && !f.aberta) return p.fixo ? 'FR' : '';
    if (p.indisp[d]) return p.fixo ? 'F' : '';
    if (!p.fixo && p.temDisp && !p.disp[d]) return '';
    return null;
  }

  function celula(ctx, cel, p, s) {
    if (s >= ctx.horIni && s <= ctx.horFim) {
      var c = cel[p.id] && cel[p.id][s];
      if (c !== undefined) return c;
    }
    var an = ctx.anterior[p.id];
    return an ? an[s] : undefined;
  }
  function seguidosAntes(ctx, cel, p, s) {
    var n = 0, d = soma(s, -1);
    while (n < 20 && ehTrabalho(celula(ctx, cel, p, d))) { n++; d = soma(d, -1); }
    return n;
  }
  function seguidosDepois(ctx, cel, p, s) {
    var n = 0, d = soma(s, 1);
    while (n < 20 && d <= ctx.horFim && ehTrabalho(celula(ctx, cel, p, d))) { n++; d = soma(d, 1); }
    return n;
  }
  function domingosAntes(ctx, cel, p, s) { // domingos seguidos trabalhados antes do dia s
    var d = soma(s, -(dow(s) || 7)), n = 0;
    while (n < 12 && ehTrabalho(celula(ctx, cel, p, d))) { n++; d = soma(d, -7); }
    return n;
  }
  function folgasExigidas(reg, codigos) {
    var aus = codigos.filter(function (c) { return AUSENCIA[c]; }).length;
    var disp = 7 - aus;
    return disp >= 7 ? reg.folgas : Math.max(0, Math.round(reg.folgas * disp / 7));
  }

  // Limite semanal em minutos para quem tem escala fixa
  function limiteSemanal(p, reg) {
    var lim = reg.horas * 60;
    if (p.vinculo === 'parcial' || p.vinculo === 'estagio') lim = Math.min(lim, 30 * 60);
    return lim;
  }

  /* ---------- Montagem dos funcionários fixos (semana a semana) ---------- */
  function planejarSemana(ctx, cel, cont, semana, rnd) {
    var reg = regime(semana[6]);
    var iDom = -1, iSab = -1;
    semana.forEach(function (s, i) { if (dow(s) === 0) iDom = i; if (dow(s) === 6) iSab = i; });
    var cnt = {};
    function soma1(k, i, v) { (cnt[k] || (cnt[k] = [0, 0, 0, 0, 0, 0, 0]))[i] += v; }

    // intermitentes com dia já definido contam na cobertura
    ctx.pessoas.forEach(function (q) {
      if (q.fixo) return;
      semana.forEach(function (s, i) { var c = cel[q.id][s]; if (ehTrabalho(c)) soma1(grupo(q.funcao, c), i, 1); });
    });

    var fixos = ctx.pessoas.filter(function (p) { return p.fixo; });
    var mediaDom = 0, mediaSab = 0;
    fixos.forEach(function (p) { mediaDom += cont[p.id].dom; mediaSab += cont[p.id].sab; });
    if (fixos.length) { mediaDom /= fixos.length; mediaSab /= fixos.length; }

    var planos = fixos.map(function (p) {
      var fix = semana.map(function (s) { return fixoDoDia(ctx, p, s); });
      var livres = [];
      fix.forEach(function (f, i) { if (f === null) livres.push(i); });
      var precisa = folgasExigidas(CINCO_POR_DOIS, fix); // o gerador sempre dá 2 folgas
      var jaTem = fix.filter(function (f) { return f === 'F'; }).length;
      var nf = Math.max(0, Math.min(livres.length, precisa - jaTem));
      // e dá folgas a mais quando o turno não cabe no limite semanal (tempo parcial, estágio, turno longo)
      var t = ctx.turnos[p.turno];
      if (t && t.trabalho > 0) {
        var jaMin = 0;
        fix.forEach(function (f) { if (ehTrabalho(f) && ctx.turnos[f]) jaMin += ctx.turnos[f].trabalho; });
        var cabem = Math.max(0, Math.floor((limiteSemanal(p, reg) - jaMin) / t.trabalho));
        nf = Math.max(nf, Math.min(livres.length, livres.length - cabem));
      }
      var combos = combinacoes(livres, nf);
      return {
        p: p, fix: fix, livres: livres, combos: combos, ruido: combos.map(function () { return rnd() * 8; }),
        escolha: null, r: rnd(),
        seg: seguidosAntes(ctx, cel, p, semana[0]), dom: domingosAntes(ctx, cel, p, semana[0])
      };
    });

    function codigoDe(pl, set, i) { return pl.fix[i] !== null ? pl.fix[i] : (set && set[i] ? 'F' : pl.p.turno); }
    function aplicar(pl, combo, sinal) {
      var set = {};
      (combo || []).forEach(function (i) { set[i] = true; });
      for (var i = 0; i < 7; i++) {
        var c = codigoDe(pl, combo ? set : null, i);
        if (ehTrabalho(c)) soma1(grupo(pl.p.funcao, c), i, sinal);
      }
    }
    function custo(pl, combo, k) {
      var set = {}, total = pl.ruido[k], seg = pl.seg, blocos = 0, emFolga = false;
      combo.forEach(function (i) { set[i] = true; });
      var chave = grupo(pl.p.funcao, pl.p.turno);
      for (var i = 0; i < 7; i++) {
        var c = codigoDe(pl, set, i), s = semana[i];
        if (ehTrabalho(c)) {
          seg++;
          if (seg > 6) total += 1e6;
          if (i === iDom && pl.dom + 1 > pl.p.maxRun) total += 1e6;
          emFolga = false;
        } else {
          seg = 0;
          if (c === 'F') { if (!emFolga) blocos++; emFolga = true; } else emFolga = false;
        }
        if (pl.fix[i] === null) {
          var m = ctx.minimo(chave, s);
          var n = (cnt[chave] ? cnt[chave][i] : 0) + (set[i] ? 0 : 1);
          if (n < m) total += (m - n) * 1000;
          total += (n - m) * (n - m) * 3;
          if (set[i]) {
            if (ctx.ehFeriadoAberto(s)) total += 150;
            if (pl.p.prefs[dow(s)]) total -= 40;
            if (i === iDom) total -= 20 * pl.dom + 6 * (cont[pl.p.id].dom - mediaDom);
            if (i === iSab) total -= 4 * (cont[pl.p.id].sab - mediaSab);
          }
        }
      }
      if (ctx.folgasSeguidas && blocos > 1) total += 60 * (blocos - 1);
      if (seg >= 6) total += 25;
      return total;
    }

    planos.forEach(function (pl) { aplicar(pl, null, 1); });
    var ordem = planos.slice().sort(function (a, b) { return (a.combos.length - b.combos.length) || (a.r - b.r); });
    for (var passo = 0; passo < 4; passo++) {
      var mudou = false;
      ordem.forEach(function (pl) {
        aplicar(pl, pl.escolha, -1);
        var melhor = pl.combos[0], mc = Infinity;
        pl.combos.forEach(function (cb, k) { var v = custo(pl, cb, k); if (v < mc) { mc = v; melhor = cb; } });
        if (melhor !== pl.escolha) mudou = true;
        pl.escolha = melhor;
        aplicar(pl, pl.escolha, 1);
      });
      if (!mudou) break;
    }

    planos.forEach(function (pl) {
      var set = {};
      pl.escolha.forEach(function (i) { set[i] = true; });
      semana.forEach(function (s, i) { cel[pl.p.id][s] = codigoDe(pl, set, i); });
    });

    // Feriado com a empresa aberta: trabalha só quem é preciso; os outros ficam de folga do feriado
    semana.forEach(function (s, i) {
      if (!ctx.ehFeriadoAberto(s)) return;
      var porGrupo = {}, jaTem = {};
      ctx.pessoas.forEach(function (q) {
        if (q.fixo) return;
        var c = cel[q.id][s];
        if (ehTrabalho(c)) { var k = grupo(q.funcao, c); jaTem[k] = (jaTem[k] || 0) + 1; }
      });
      planos.forEach(function (pl) {
        var c = cel[pl.p.id][s];
        if (!ehTrabalho(c)) return;
        var k = grupo(pl.p.funcao, c);
        if (pl.fix[i] !== null) { jaTem[k] = (jaTem[k] || 0) + 1; return; }
        (porGrupo[k] = porGrupo[k] || []).push(pl);
      });
      Object.keys(porGrupo).forEach(function (k) {
        var vagas = Math.max(0, ctx.minimo(k, s) - (jaTem[k] || 0));
        porGrupo[k].sort(function (a, b) { return (cont[a.p.id].fer - cont[b.p.id].fer) || (a.r - b.r); });
        porGrupo[k].forEach(function (pl, j) {
          if (j < vagas) cont[pl.p.id].fer++;
          else cel[pl.p.id][s] = 'FR';
        });
      });
    });

    planos.forEach(function (pl) {
      semana.forEach(function (s) {
        var c = cel[pl.p.id][s];
        if (dow(s) === 0 && ehTrabalho(c)) cont[pl.p.id].dom++;
        if (dow(s) === 6 && ehTrabalho(c)) cont[pl.p.id].sab++;
      });
    });
  }

  function gerarFixos(ctx, rnd) {
    var cel = {}, cont = {};
    ctx.pessoas.forEach(function (p) {
      cel[p.id] = {};
      cont[p.id] = { dom: 0, sab: 0, fer: 0 };
      if (!p.fixo) ctx.dias.forEach(function (s) { var f = fixoDoDia(ctx, p, s); cel[p.id][s] = f === null ? '' : f; });
    });
    for (var w = 0; w < ctx.dias.length; w += 7) planejarSemana(ctx, cel, cont, ctx.dias.slice(w, w + 7), rnd);
    return cel;
  }

  /* ---------- Intermitentes: chamados só para cobrir faltas ---------- */
  function podeConvocar(ctx, cel, q, s, turnoId) {
    if (cel[q.id][s] !== '') return false;
    var aj = ctx.ajustes[q.id];
    if (aj && aj[s] !== undefined) return false;
    var t = ctx.turnos[turnoId];
    if (!t) return false;
    if (q.idade !== null && q.idade < 18 && t.noturno > 0) return false;
    var ws = inicioDaSemana(s, ctx.inicioSemana), reg = regime(soma(ws, 6)), n = 0, min = 0;
    for (var i = 0; i < 7; i++) {
      var c = celula(ctx, cel, q, soma(ws, i));
      if (ehTrabalho(c)) { n++; min += ctx.turnos[c] ? ctx.turnos[c].trabalho : 0; }
    }
    if (n + 1 > Math.min(q.maxDias, 5)) return false;
    if (min + t.trabalho > reg.horas * 60) return false;
    if (seguidosAntes(ctx, cel, q, s) + 1 + seguidosDepois(ctx, cel, q, s) > 6) return false;
    if (dow(s) === 0 && domingosAntes(ctx, cel, q, s) + 1 > q.maxRun) return false;
    var ant = celula(ctx, cel, q, soma(s, -1));
    if (ehTrabalho(ant) && ctx.turnos[ant] && folgaEntre(ctx.turnos[ant], t) < 660) return false;
    var dep = celula(ctx, cel, q, soma(s, 1));
    if (ehTrabalho(dep) && ctx.turnos[dep] && folgaEntre(t, ctx.turnos[dep]) < 660) return false;
    return true;
  }

  function gerarIntermitentes(ctx, cel, rnd) {
    var ints = ctx.pessoas.filter(function (p) { return !p.fixo; });
    if (!ints.length) return;
    var usados = {}, sorteio = {};
    ints.forEach(function (q) {
      usados[q.id] = 0; sorteio[q.id] = rnd();
      ctx.diasMes.forEach(function (s) { if (ehTrabalho(cel[q.id][s])) usados[q.id]++; });
    });
    ctx.diasMes.forEach(function (s) {
      if (!ctx.aberta(s)) return;
      var tem = {};
      ctx.pessoas.forEach(function (p) {
        var c = cel[p.id][s];
        if (ehTrabalho(c)) { var k = grupo(p.funcao, c); tem[k] = (tem[k] || 0) + 1; }
      });
      ctx.grupos.forEach(function (g) {
        var falta = ctx.minimo(g.chave, s) - (tem[g.chave] || 0);
        if (falta <= 0) return;
        var fk = g.chave.split('|')[0];
        var cands = ints.filter(function (q) {
          return q.fkey === fk && (q.turno === '*' || q.turno === g.turno) && podeConvocar(ctx, cel, q, s, g.turno);
        });
        cands.sort(function (a, b) { return (usados[a.id] - usados[b.id]) || (sorteio[a.id] - sorteio[b.id]); });
        cands.slice(0, falta).forEach(function (q) {
          cel[q.id][s] = g.turno;
          usados[q.id]++;
          tem[g.chave] = (tem[g.chave] || 0) + 1;
        });
      });
    });
  }

  /* ---------- Conferência legal ---------- */
  function fmt(s) { return s.slice(8, 10) + '/' + s.slice(5, 7); }
  function horas(min) {
    var h = Math.floor(min / 60), m = Math.round(min % 60);
    return h + 'h' + (m ? String(m).padStart(2, '0') : '');
  }

  function convocacoes(ctx, cel) {
    var lista = [];
    ctx.pessoas.forEach(function (q) {
      if (q.fixo) return;
      ctx.diasMes.forEach(function (s) {
        var c = cel[q.id] && cel[q.id][s];
        if (ehTrabalho(c)) lista.push({ pessoaId: q.id, data: s, turno: c, ate: soma(s, -3) });
      });
    });
    return lista.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
  }

  function validar(ctx, cel, hoje) {
    var alertas = [];
    function alerta(nivel, regra, p, datas, titulo, texto, base) {
      alertas.push({ nivel: nivel, regra: regra, pessoaId: p ? p.id : null, pessoa: p ? p.nome : '', datas: datas || [], titulo: titulo, texto: texto, base: base || '' });
    }
    var noMes = function (s) { return s >= ctx.mesIni && s <= ctx.mesFim; };
    var semanas = [];
    for (var w = 0; w < ctx.dias.length; w += 7) semanas.push(ctx.dias.slice(w, w + 7));
    var resumo = {}, turnosUsados = {};

    ctx.pessoas.forEach(function (p) {
      var c0 = cel[p.id] || {};
      var r = resumo[p.id] = { trab: 0, folgas: 0, domFolga: 0, domTrab: 0, ferTrab: [], min: 0, noturno: 0 };
      var turnosDaPessoa = {};
      ctx.diasMes.forEach(function (s) {
        var c = c0[s];
        if (ehTrabalho(c)) {
          r.trab++;
          var t = ctx.turnos[c];
          if (t) { r.min += t.trabalho; r.noturno += t.noturno; turnosDaPessoa[c] = true; (turnosUsados[c] = turnosUsados[c] || []).push(s); }
          if (dow(s) === 0) r.domTrab++;
          if (ctx.ehFeriado(s)) r.ferTrab.push(s);
        } else {
          if (c === 'F') r.folgas++;
          if (dow(s) === 0 && (c === 'F' || c === 'FR')) r.domFolga++;
        }
      });

      if (p.fixo && !ctx.turnos[p.turnoOriginal]) {
        alerta('erro', 'cadastro', p, [], 'Turno não escolhido', 'Escolha o turno de ' + p.nome + ' na lista da equipe.', '');
      }
      if (!p.sexo) {
        alerta('atencao', 'cadastro', p, [], 'Sexo não informado', 'Sem essa informação o gerador aplica a regra de domingos dos homens. Para mulheres, a folga no domingo deve ser quinzenal.', 'CLT, art. 386');
      }

      // semanas do mês: folgas e horas
      semanas.forEach(function (sem) {
        if (sem[6] < ctx.mesIni || sem[0] > ctx.mesFim) return;
        var reg = regime(sem[6]);
        var cods = sem.map(function (s) { return celula(ctx, cel, p, s); });
        var precisa = folgasExigidas(reg, cods);
        var tem = p.fixo ? cods.filter(function (c) { return c === 'F'; }).length
          : cods.filter(function (c) { return !ehTrabalho(c) && !AUSENCIA[c]; }).length;
        var periodo = fmt(sem[0]) + ' a ' + fmt(sem[6]);
        if (tem < precisa) {
          alerta('erro', 'folgas', p, sem.filter(noMes), (tem === 0 ? 'Semana sem folga' : 'Só ' + tem + ' folga na semana'),
            'Semana de ' + periodo + ': ' + (p.fixo ? 'são exigidas ' + precisa + ' folgas (dia de feriado ou de ausência não conta como folga).' : 'o intermitente precisa de ' + precisa + ' dias sem trabalho na semana.') +
            ' Só convenção ou acordo coletivo pode compensar, com média de 2 folgas por semana no mês e ao menos 1 por semana.',
            reg.folgas === 2 ? 'CF, art. 7º, XV e § 2º (EC 141/2026)' : 'Lei 605/1949, art. 1º');
        }
        var min = 0;
        cods.forEach(function (c) { if (ehTrabalho(c) && ctx.turnos[c]) min += ctx.turnos[c].trabalho; });
        var lim = reg.horas * 60, base = reg.folgas === 2 ? 'EC 141/2026, art. 6º' : 'CF, art. 7º, XIII (redação anterior)';
        var motivo = 'o limite semanal é de ' + reg.horas + 'h';
        if (p.vinculo === 'parcial') { lim = Math.min(lim, 30 * 60); base = 'CLT, art. 58-A'; motivo = 'o tempo parcial vai até 30h semanais'; }
        if (p.vinculo === 'estagio') { lim = Math.min(lim, 30 * 60); base = 'Lei 11.788/2008, art. 10'; motivo = 'o estágio vai até 30h semanais'; }
        if (min > lim) {
          alerta('erro', 'horas', p, sem.filter(function (s) { return noMes(s) && ehTrabalho(celula(ctx, cel, p, s)); }),
            horas(min) + ' na semana', 'Semana de ' + periodo + ': ' + motivo + '. Reduza um turno ou ajuste o horário.', base);
        }
      });

      // dias seguidos (no máximo 6)
      var seg = seguidosAntes(ctx, cel, p, ctx.horIni), iniSeq = seg ? soma(ctx.horIni, -seg) : null;
      function fechaSeq(ultimo) {
        if (seg > 6 && ultimo >= ctx.mesIni && iniSeq <= ctx.mesFim) {
          var datas = [];
          for (var d = iniSeq; d <= ultimo; d = soma(d, 1)) if (noMes(d)) datas.push(d);
          alerta('erro', 'seguidos', p, datas, seg + ' dias seguidos de trabalho',
            'De ' + fmt(iniSeq) + ' a ' + fmt(ultimo) + ' sem folga. O máximo é de 6 dias seguidos, mesmo com acordo de compensação.',
            'OJ 410 da SDI-1 do TST; orientação do MTE (EC 141/2026)');
        }
      }
      ctx.dias.forEach(function (s, i) {
        var c = celula(ctx, cel, p, s);
        if (ehTrabalho(c)) { if (!seg) iniSeq = s; seg++; }
        else { if (seg) fechaSeq(soma(s, -1)); seg = 0; }
        if (i === ctx.dias.length - 1 && seg) fechaSeq(s);
      });

      // domingos
      var domingos = ctx.dias.filter(function (s) { return dow(s) === 0; });
      if (domingos.length) {
        var run = domingosAntes(ctx, cel, p, domingos[0]), avisado = false;
        domingos.forEach(function (s) {
          if (ehTrabalho(celula(ctx, cel, p, s))) {
            run++;
            if (run > p.maxRun && noMes(s) && !avisado) {
              avisado = true;
              var mulher = p.sexo === 'F' && p.semanasDom <= ctx.semanasDomH;
              alerta('erro', 'domingo', p, [s], run + ' domingos seguidos de trabalho',
                (mulher ? 'Para mulheres, a folga deve coincidir com o domingo de 15 em 15 dias.' :
                  'A folga deve cair no domingo pelo menos 1 vez a cada ' + p.semanasDom + ' semanas.') + ' Dê folga no domingo ' + fmt(s) + ' ou em um dos anteriores.',
                mulher ? 'CLT, art. 386' : ctx.atividade === 'comercio' ? 'Lei 10.101/2000, art. 6º, parágrafo único' : 'Orientação do MTE para a escala 5x2');
            }
          } else { run = 0; avisado = false; }
        });
      }

      // interjornada de 11 horas
      for (var i = 1; i < ctx.dias.length; i++) {
        var a = celula(ctx, cel, p, ctx.dias[i - 1]), b = celula(ctx, cel, p, ctx.dias[i]);
        if (ehTrabalho(a) && ehTrabalho(b) && ctx.turnos[a] && ctx.turnos[b] && noMes(ctx.dias[i])) {
          var gap = folgaEntre(ctx.turnos[a], ctx.turnos[b]);
          if (gap < 660) {
            alerta('erro', 'interjornada', p, [ctx.dias[i - 1], ctx.dias[i]], 'Descanso de ' + horas(Math.max(0, gap)) + ' entre jornadas',
              'Entre ' + fmt(ctx.dias[i - 1]) + ' e ' + fmt(ctx.dias[i]) + ' o intervalo é menor que 11 horas.', 'CLT, art. 66');
          }
        }
      }

      // feriados trabalhados
      if (r.ferTrab.length) {
        alerta('atencao', 'feriado', p, r.ferTrab.slice(), 'Trabalha em feriado (' + r.ferTrab.map(fmt).join(', ') + ')',
          'Pague o dia em dobro ou conceda outra folga.' + (ctx.atividade === 'comercio' ? ' No comércio, abrir em feriado depende de autorização em convenção coletiva.' : ''),
          'Lei 605/1949, art. 9º; Súmula 146 do TST' + (ctx.atividade === 'comercio' ? '; Lei 10.101/2000, art. 6º-A' : ''));
      }

      // idade, aprendiz, estágio, jornada diária e trabalho noturno
      if (p.idade !== null && p.idade < 16 && !(p.vinculo === 'aprendiz' && p.idade >= 14)) {
        alerta('erro', 'idade', p, [], 'Idade não permitida (' + p.idade + ' anos)', 'Menores de 16 anos só podem trabalhar como aprendizes, a partir dos 14.', 'CF, art. 7º, XXXIII');
      }
      Object.keys(turnosDaPessoa).forEach(function (id) {
        var t = ctx.turnos[id], datas = ctx.diasMes.filter(function (s) { return c0[s] === id; });
        if (p.idade !== null && p.idade < 18 && t.noturno > 0) {
          alerta('erro', 'menor', p, datas, 'Menor de 18 anos em horário noturno', 'O turno ' + t.cod + ' (' + t.ini + '–' + t.fim + ') entra no período das 22h às 5h.', 'CF, art. 7º, XXXIII; CLT, art. 404');
        }
        if (p.vinculo === 'aprendiz') {
          var limA = p.fundamental ? 480 : 360;
          if (t.trabalho > limA) alerta('erro', 'aprendiz', p, datas, 'Jornada de aprendiz acima de ' + horas(limA), 'O turno ' + t.cod + ' tem ' + horas(t.trabalho) + '. O aprendiz trabalha até 6h por dia, ou 8h se já concluiu o ensino fundamental (contando as aulas teóricas), sem prorrogação nem compensação.', 'CLT, art. 432');
        } else if (p.vinculo === 'estagio') {
          if (t.trabalho > 360) alerta('erro', 'estagio', p, datas, 'Estágio acima de 6h por dia', 'O turno ' + t.cod + ' tem ' + horas(t.trabalho) + '.', 'Lei 11.788/2008, art. 10');
        } else if (t.trabalho > 600) {
          alerta('erro', 'diaria', p, datas, 'Jornada de ' + horas(t.trabalho) + ' por dia', 'Passa de 8h normais mais 2h extras.', 'CLT, art. 59');
        } else if (t.trabalho > 480) {
          // o limite diário depende da data: 8h24 só na transição para as 42h
          var acima = {};
          datas.forEach(function (s) {
            var rg = regime(s);
            if (t.trabalho > rg.diaria) (acima[rg.chave] = acima[rg.chave] || []).push(s);
          });
          Object.keys(acima).forEach(function (k) {
            var txt = k === '42h'
              ? 'Mesmo na transição, sem acordo de compensação ou convenção coletiva a jornada vai até 8h24 por dia; o que passar disso é hora extra.'
              : k === '40h'
                ? 'A partir de 16/12/2027, com 40h semanais, o limite volta a 8h por dia. Acima disso só com acordo de compensação ou convenção coletiva; sem isso, o excesso é hora extra.'
                : 'Até 15/12/2026, acima de 8h por dia só com acordo de compensação ou convenção coletiva; sem isso, o excesso é hora extra. A jornada de 8h24 sem norma coletiva vale de 16/12/2026 a 15/12/2027.';
            alerta('atencao', 'diaria', p, acima[k], 'Jornada de ' + horas(t.trabalho) + ' por dia', txt,
              'CF, art. 7º, XIII; EC 141/2026, art. 7º' + (k === '44h' ? '' : '; STF, ADIs 8.041 e 8.042'));
          });
        }
      });
      if (p.lactante) {
        alerta('info', 'lactante', p, [], 'Lactante', 'Até o bebê completar 6 meses, ela tem direito a dois descansos de 30 minutos por dia para amamentar, além do intervalo normal.', 'CLT, art. 396');
      }
    });

    // turnos: intervalos e limite semanal
    var regMes = regime(ctx.mesFim);
    ctx.ordemTurnos.forEach(function (id) {
      if (!turnosUsados[id]) return;
      var t = ctx.turnos[id], nome = 'Turno ' + t.cod + ' (' + t.ini + '–' + t.fim + ')';
      if (t.trabalho > 360) {
        if (t.intervalo < 30) alerta('erro', 'intervalo', null, [], nome + ': intervalo de ' + t.intervalo + ' min', 'Jornada acima de 6h exige intervalo de 1h; convenção ou acordo coletivo pode reduzir até 30 min, nunca menos.', 'CLT, art. 71; art. 611-A, III');
        else if (t.intervalo < 60) alerta('atencao', 'intervalo', null, [], nome + ': intervalo de ' + t.intervalo + ' min', 'Intervalo menor que 1h só vale se a convenção ou o acordo coletivo permitir.', 'CLT, art. 71; art. 611-A, III');
        else if (t.intervalo > 120) alerta('atencao', 'intervalo', null, [], nome + ': intervalo de ' + horas(t.intervalo), 'Intervalo acima de 2h só com acordo escrito ou convenção coletiva.', 'CLT, art. 71');
      } else if (t.trabalho > 240 && t.intervalo < 15) {
        alerta('erro', 'intervalo', null, [], nome + ': sem intervalo de 15 min', 'Jornada entre 4h e 6h exige intervalo de 15 minutos.', 'CLT, art. 71, § 1º');
      }
      if (t.trabalho > 480 && t.trabalho <= 504 && turnosUsados[id].some(function (s) { return regime(s).chave === '42h'; })) {
        alerta('info', 'jornada', null, [], nome + ': ' + horas(t.trabalho) + ' por dia', 'De 16/12/2026 a 15/12/2027, sem convenção ou acordo coletivo, as 42 horas podem ser distribuídas em cinco dias de até 8h24. Os minutos além da 8ª hora não geram adicional de hora extra. Se houver norma coletiva, siga o que ela prevê.', 'STF, ADIs 8.041 e 8.042 (cautelar do min. Flávio Dino)');
      }
      if (t.trabalho * 5 > regMes.horas * 60) {
        alerta('atencao', 'turno', null, [], nome + ': ' + horas(t.trabalho * 5) + ' em 5 dias', 'Com cinco dias neste turno, a semana passa do limite de ' + regMes.horas + 'h.', 'EC 141/2026, art. 6º');
      }
    });

    // cobertura mínima por função e turno
    var cobertura = {};
    ctx.grupos.forEach(function (g) {
      var linha = cobertura[g.chave] = {}, faltas = [];
      ctx.diasMes.forEach(function (s) {
        var m = ctx.minimo(g.chave, s), n = 0;
        ctx.pessoas.forEach(function (p) {
          var c = cel[p.id] && cel[p.id][s];
          if (ehTrabalho(c) && grupo(p.funcao, c) === g.chave) n++;
        });
        linha[s] = { min: m, tem: n };
        if (n < m) faltas.push(s);
      });
      if (faltas.length) {
        var t = ctx.turnos[g.turno];
        alerta('atencao', 'cobertura', null, faltas, g.funcao + ' · ' + (t ? t.cod : '') + ': faltam pessoas em ' + faltas.length + (faltas.length > 1 ? ' dias' : ' dia'),
          'Dias: ' + faltas.map(fmt).join(', ') + '. Contrate, chame intermitentes da função ou reduza o mínimo.', '');
      }
    });

    // convocação de intermitentes
    var convs = convocacoes(ctx, cel);
    if (hoje) {
      var atrasadas = convs.filter(function (c) { return c.ate < hoje; });
      if (atrasadas.length) {
        var porPessoa = {};
        atrasadas.forEach(function (c) { (porPessoa[c.pessoaId] = porPessoa[c.pessoaId] || []).push(c.data); });
        Object.keys(porPessoa).forEach(function (id) {
          var p = ctx.pessoas.filter(function (x) { return x.id === id; })[0];
          alerta('atencao', 'convocacao', p, porPessoa[id], 'Convocação fora do prazo',
            'Para ' + porPessoa[id].map(fmt).join(', ') + ' já não dá para avisar com 3 dias corridos de antecedência. O intermitente pode recusar.', 'CLT, art. 452-A, § 1º');
        });
      }
    }
    if (ctx.atividade === 'outras' && ctx.abre[0]) {
      alerta('info', 'domingo', null, [], 'Trabalho aos domingos', 'Fora do comércio, confirme se a atividade tem autorização para funcionar aos domingos ou previsão em convenção coletiva.', 'CLT, art. 68; Portaria MTP 671/2021');
    }

    var ordemNivel = { erro: 0, atencao: 1, info: 2 };
    alertas.sort(function (a, b) { return ordemNivel[a.nivel] - ordemNivel[b.nivel]; });
    var contagem = { erro: 0, atencao: 0, info: 0 };
    alertas.forEach(function (a) { contagem[a.nivel]++; });
    return { alertas: alertas, resumo: resumo, cobertura: cobertura, convocacoes: convs, contagem: contagem };
  }

  function pontuar(ctx, cel) {
    var v = validar(ctx, cel, null), deficit = 0, desigual = 0;
    Object.keys(v.cobertura).forEach(function (k) {
      Object.keys(v.cobertura[k]).forEach(function (s) { var x = v.cobertura[k][s]; deficit += Math.max(0, x.min - x.tem); });
    });
    var porGrupo = {};
    ctx.pessoas.forEach(function (p) { if (p.fixo) (porGrupo[grupo(p.funcao, p.turno)] = porGrupo[grupo(p.funcao, p.turno)] || []).push(v.resumo[p.id].domFolga); });
    Object.keys(porGrupo).forEach(function (k) {
      var l = porGrupo[k];
      desigual += Math.max.apply(null, l) - Math.min.apply(null, l);
    });
    return v.contagem.erro * 1e6 + deficit * 1000 + desigual * 20;
  }

  /* ---------- Geração completa ---------- */
  function gerar(dados, op) {
    var ctx = preparar(dados, op);
    var semente = Math.max(1, Math.round(+op.semente || 1));
    var n = ctx.pessoas.length;
    var tentativas = op.tentativas || (n > 60 ? 3 : n > 30 ? 4 : 6), melhor = null;
    for (var r = 0; r < tentativas; r++) {
      var cel = gerarFixos(ctx, aleatorio(semente * 7919 + r * 104729));
      gerarIntermitentes(ctx, cel, aleatorio(semente * 31 + r));
      var nota = pontuar(ctx, cel);
      if (!melhor || nota < melhor.nota) melhor = { nota: nota, cel: cel };
    }
    return { ctx: ctx, celulas: melhor.cel, nota: melhor.nota };
  }

  return {
    gerar: gerar, preparar: preparar, validar: validar, regime: regime, convocacoes: convocacoes,
    feriadosNoPeriodo: feriadosNoPeriodo, infoTurno: infoTurno, ehTrabalho: ehTrabalho, grupo: grupo, norm: norm,
    datas: { d2s: d2s, s2d: s2d, soma: soma, dow: dow, difDias: difDias, inicioDaSemana: inicioDaSemana, fimDoMes: fimDoMes, fmt: fmt },
    horas: horas, DESCANSO: DESCANSO, INICIO_42: INICIO_42, INICIO_40: INICIO_40
  };
});
