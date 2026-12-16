/* =====================================================================
   Calculadora de rescisão — estimativa simplificada das verbas rescisórias
   ---------------------------------------------------------------------
   Regras usadas (CLT e legislação correlata):
   - Saldo de salário: salário ÷ 30 × dias trabalhados no mês da saída.
   - Aviso prévio: 30 dias + 3 por ano completo, até 90 (Lei 12.506/2011).
     Indenizado: projeta o contrato (art. 487, §1º). No acordo (art. 484-A),
     é pago pela metade. No pedido de demissão sem cumprir o aviso, o
     empregador pode descontar 30 dias (art. 487, §2º).
   - 13º proporcional: 1/12 por mês do ano com 15 dias ou mais trabalhados.
   - Férias proporcionais: 1/12 por mês do período aquisitivo (fração acima
     de 14 dias), acrescidas de 1/3. Não devidas na justa causa (Súm. 171 TST).
   - Multa do FGTS: 40% (sem justa causa) ou 20% (acordo).
   Valores brutos, sem INSS e IR. É uma estimativa, não um cálculo oficial.
   ===================================================================== */
(function () {
  'use strict';

  var form = document.getElementById('calc-form');
  if (!form) return;
  var saida = document.getElementById('calc-output');
  var erro = document.getElementById('calc-erro');
  var DIA = 86400000;
  var tentou = false;

  var ICON = function (n) { return window.PB ? window.PB.icon(n) : ''; };

  /* ---------- Utilidades ---------- */
  function brl(v) { return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  function parseValor(s) {
    s = String(s || '').trim().replace(/[^\d,.]/g, '');
    if (!s) return NaN;
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var n = parseFloat(s);
    return isFinite(n) ? n : NaN;
  }
  function parseData(s) {
    if (!s) return null;
    var p = s.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }
  function fmtData(d) { return d.toLocaleDateString('pt-BR'); }
  function addDias(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function diasNoMes(y, m) { return new Date(y, m + 1, 0).getDate(); }
  function addMeses(d, n) {
    var r = new Date(d.getFullYear(), d.getMonth() + n, 1);
    r.setDate(Math.min(d.getDate(), diasNoMes(r.getFullYear(), r.getMonth())));
    return r;
  }
  function difDias(a, b) { return Math.round((b - a) / DIA); }

  /* ---------- Regras de contagem ---------- */
  // Anos completos de serviço entre a admissão e o último dia
  function anosCompletos(ini, fim) {
    var lim = addDias(fim, 1), k = 0;
    while (addMeses(ini, 12 * (k + 1)) <= lim) k++;
    return k;
  }
  // Avos de um período aquisitivo (fração de 15 dias ou mais conta como mês)
  function avosPeriodo(ini, fim) {
    var lim = addDias(fim, 1), m = 0;
    while (m < 12 && addMeses(ini, m + 1) <= lim) m++;
    if (m < 12 && difDias(addMeses(ini, m), lim) >= 15) m++;
    return m;
  }
  // Avos de 13º no ano civil de "fim": meses com 15 dias ou mais trabalhados
  function avos13(ini, fim) {
    var y = fim.getFullYear(), n = 0;
    for (var m = 0; m <= fim.getMonth(); m++) {
      var a = new Date(y, m, 1), b = new Date(y, m, diasNoMes(y, m));
      if (ini > a) a = ini;
      if (fim < b) b = fim;
      if (b >= a && difDias(a, b) + 1 >= 15) n++;
    }
    return n;
  }

  /* ---------- Interface ---------- */
  var motivo = document.getElementById('c-motivo');
  var grupoEmpregador = document.getElementById('grupo-aviso-empregador');
  var grupoEmpregado = document.getElementById('grupo-aviso-empregado');

  function ajustarAviso() {
    var m = motivo.value;
    grupoEmpregador.hidden = !(m === 'sem_justa' || m === 'acordo');
    grupoEmpregado.hidden = m !== 'pedido';
  }

  function valorRadio(nome) {
    var el = form.querySelector('input[name="' + nome + '"]:checked');
    return el ? el.value : '';
  }

  function mostrarErro(msg) {
    erro.textContent = msg;
    erro.classList.toggle('is-visible', !!msg);
  }

  function estadoVazio() {
    saida.innerHTML =
      '<div class="result-empty">' + ICON('i-calc') +
      '<p>Preencha o salário e as datas ao lado. A estimativa aparece aqui automaticamente.</p></div>';
  }

  /* ---------- Cálculo ---------- */
  function calcular() {
    var sal = parseValor(document.getElementById('c-salario').value);
    var ini = parseData(document.getElementById('c-admissao').value);
    var fim = parseData(document.getElementById('c-desligamento').value);
    var mot = motivo.value;
    var vencidas = Number(document.getElementById('c-ferias').value) || 0;
    var fgtsInformado = parseValor(document.getElementById('c-fgts').value);

    if (!(sal > 0) || !ini || !fim) {
      if (tentou) mostrarErro('Informe o salário e as duas datas para calcular.');
      estadoVazio();
      return null;
    }
    if (fim < ini) {
      mostrarErro('O último dia de trabalho deve ser igual ou posterior à data de admissão.');
      estadoVazio();
      return null;
    }
    mostrarErro('');

    var diaria = sal / 30;
    var anos = anosCompletos(ini, fim);
    var diasAviso = Math.min(30 + 3 * anos, 90);
    var linhas = [];
    var avisos = [];

    // Saldo de salário
    var mesmoMes = ini.getFullYear() === fim.getFullYear() && ini.getMonth() === fim.getMonth();
    var diasSaldo = Math.min(mesmoMes ? fim.getDate() - ini.getDate() + 1 : fim.getDate(), 30);
    linhas.push({ nome: 'Saldo de salário', sub: diasSaldo + (diasSaldo === 1 ? ' dia' : ' dias'), valor: diaria * diasSaldo });

    // Aviso prévio e projeção
    var projecao = 0;
    if (mot === 'sem_justa' || mot === 'acordo') {
      var tipoAviso = valorRadio('avisoEmpregador');
      if (tipoAviso === 'indenizado') {
        var diasPagos = mot === 'acordo' ? diasAviso / 2 : diasAviso;
        projecao = Math.floor(diasPagos);
        linhas.push({
          nome: 'Aviso prévio indenizado',
          sub: mot === 'acordo' ? diasAviso + ' dias, pagos pela metade (acordo)' : diasAviso + ' dias (30 + 3 por ano completo)',
          valor: diaria * diasPagos
        });
      } else {
        avisos.push('Com o aviso trabalhado, não há valor de aviso a receber. Dias proporcionais acima de 30 (Lei 12.506/2011) podem ser devidos como indenização.');
      }
    }
    if (mot === 'pedido' && valorRadio('avisoEmpregado') === 'nao_cumprido') {
      linhas.push({ nome: 'Desconto do aviso não cumprido', sub: '30 dias (art. 487, §2º, da CLT)', valor: -sal });
    }
    var fimProj = addDias(fim, projecao);

    // 13º salário proporcional (não devido na justa causa)
    if (mot !== 'justa_causa') {
      for (var y = fim.getFullYear(); y <= fimProj.getFullYear(); y++) {
        var fimAno = y < fimProj.getFullYear() ? new Date(y, 11, 31) : fimProj;
        var n13 = avos13(ini, fimAno);
        if (n13 > 0) {
          linhas.push({
            nome: '13º salário proporcional' + (fimProj.getFullYear() > fim.getFullYear() ? ' de ' + y : ''),
            sub: n13 + '/12' + (projecao && y === fimProj.getFullYear() ? ' · inclui a projeção do aviso' : ''),
            valor: sal * n13 / 12
          });
        }
      }
    }

    if (linhas.some(function (l) { return l.nome.indexOf('13º') === 0; })) {
      avisos.push('Se você já recebeu a 1ª parcela do 13º neste ano, esse valor será descontado.');
    }

    // Férias
    var anosProj = anosCompletos(ini, fimProj);
    var integraisPorProjecao = Math.max(anosProj - anos, 0);
    if (vencidas > 0) {
      linhas.push({ nome: 'Férias vencidas + 1/3', sub: vencidas + (vencidas === 1 ? ' período' : ' períodos'), valor: sal * vencidas * 4 / 3 });
      if (vencidas > 1) avisos.push('Férias não concedidas no prazo legal podem ser devidas em dobro (art. 137 da CLT). Esse acréscimo não está incluído.');
    }
    if (mot !== 'justa_causa') {
      if (integraisPorProjecao > 0) {
        linhas.push({ nome: 'Férias integrais + 1/3', sub: 'período completado com a projeção do aviso', valor: sal * integraisPorProjecao * 4 / 3 });
      }
      var inicioPeriodo = addMeses(ini, 12 * anosProj);
      var nFerias = inicioPeriodo <= fimProj ? avosPeriodo(inicioPeriodo, fimProj) : 0;
      if (nFerias > 0) {
        linhas.push({ nome: 'Férias proporcionais + 1/3', sub: nFerias + '/12', valor: sal * nFerias / 12 * 4 / 3 });
      }
    }

    // Multa do FGTS
    var pctMulta = mot === 'sem_justa' ? 0.4 : (mot === 'acordo' ? 0.2 : 0);
    if (pctMulta) {
      var meses = difDias(ini, fimProj) / 30.4375;
      var baseFgts = fgtsInformado > 0 ? fgtsInformado : sal * 0.08 * meses;
      linhas.push({
        nome: 'Multa do FGTS (' + Math.round(pctMulta * 100) + '%)',
        sub: fgtsInformado > 0 ? 'sobre o saldo informado de ' + brl(fgtsInformado) : 'sobre saldo estimado de ' + brl(baseFgts) + ' (8% ao mês)',
        valor: baseFgts * pctMulta
      });
    }

    // Situações por motivo
    var info = {
      sem_justa: [
        'Pode sacar o saldo do FGTS. Se aderiu ao saque-aniversário, o saque do saldo pode estar bloqueado (a multa é liberada).',
        'Pode ter direito ao seguro-desemprego, conforme os requisitos legais.'
      ],
      acordo: ['Pode sacar até 80% do saldo do FGTS.', 'Não há direito ao seguro-desemprego nesta modalidade.'],
      pedido: ['Não há saque do FGTS nem seguro-desemprego por este motivo.'],
      justa_causa: ['13º e férias proporcionais não são devidos na justa causa; não há saque do FGTS nem seguro-desemprego.']
    }[mot] || [];
    avisos = info.concat(avisos);
    avisos.push('Prazo de pagamento: até 10 dias após o término do contrato (art. 477, §6º, da CLT).');
    avisos.push('Prazo para reclamar na Justiça do Trabalho: até 2 anos após o fim do contrato.');

    var total = linhas.reduce(function (s, l) { return s + l.valor; }, 0);
    return { linhas: linhas, total: total, avisos: avisos, sal: sal, ini: ini, fim: fim, mot: mot };
  }

  var NOMES_MOTIVO = {
    sem_justa: 'Dispensa sem justa causa',
    pedido: 'Pedido de demissão',
    acordo: 'Acordo (art. 484-A)',
    justa_causa: 'Dispensa por justa causa'
  };

  function render(r) {
    var esc = window.PB ? window.PB.esc : function (s) { return s; };
    var linhas = r.linhas.map(function (l) {
      return '<tr' + (l.valor < 0 ? ' class="is-negative"' : '') + '><td>' + esc(l.nome) +
        '<span class="sub">' + esc(l.sub) + '</span></td><td>' + (l.valor < 0 ? '− ' + brl(-l.valor) : brl(l.valor)) + '</td></tr>';
    }).join('');
    var avisos = r.avisos.map(function (a) { return '<p class="flag">' + ICON('i-info') + '<span>' + esc(a) + '</span></p>'; }).join('');

    saida.innerHTML =
      '<p class="eyebrow">' + esc(NOMES_MOTIVO[r.mot]) + '</p>' +
      '<h2 style="margin-top:.75rem">Resultado <em>estimado</em></h2>' +
      '<table class="result-table"><tbody>' + linhas + '</tbody></table>' +
      '<div class="result-total"><span>Total bruto estimado</span><strong>' + brl(r.total) + '</strong></div>' +
      '<div class="result-flags">' + avisos + '</div>' +
      '<div class="result-actions no-print">' +
        '<button class="btn btn-outline" type="button" data-imprimir>' + ICON('i-print') + 'Imprimir ou salvar PDF</button>' +
        '<a class="btn btn-primary" data-enviar target="_blank" rel="noopener">' + ICON('i-whatsapp') + 'Pedir análise do caso</a>' +
      '</div>';

    var texto = [
      'Olá! Usei a calculadora de rescisão do site e gostaria de uma análise.',
      '',
      'Motivo: ' + NOMES_MOTIVO[r.mot],
      'Admissão: ' + fmtData(r.ini) + ' · Saída: ' + fmtData(r.fim),
      'Salário: ' + brl(r.sal),
      'Estimativa da calculadora: ' + brl(r.total)
    ].join('\n');
    var whats = window.PB ? window.PB.CONFIG.whatsapp : '5581995163938';
    saida.querySelector('[data-enviar]').href = 'https://wa.me/' + whats + '?text=' + encodeURIComponent(texto);
    saida.querySelector('[data-imprimir]').addEventListener('click', function () { window.print(); });
  }

  function atualizar() {
    var r = calcular();
    if (r) render(r);
  }

  motivo.addEventListener('change', ajustarAviso);
  form.addEventListener('input', atualizar);
  form.addEventListener('change', atualizar);
  form.addEventListener('submit', function (e) { e.preventDefault(); tentou = true; atualizar(); if (window.innerWidth < 900) saida.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  form.addEventListener('reset', function () { tentou = false; setTimeout(function () { ajustarAviso(); mostrarErro(''); estadoVazio(); }, 0); });

  // Formata o salário ao sair do campo (ex.: 2500 → 2.500,00)
  ['c-salario', 'c-fgts'].forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener('blur', function () {
      var v = parseValor(el.value);
      if (v > 0) el.value = v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    });
  });

  ajustarAviso();
  estadoVazio();

  // Exposto para testes automáticos
  window.PBCalc = { calcular: calcular, anosCompletos: anosCompletos, avosPeriodo: avosPeriodo, avos13: avos13, parseValor: parseValor };
})();
