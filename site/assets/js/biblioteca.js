/* =====================================================================
   Paes Barretto — Biblioteca jurídica
   ---------------------------------------------------------------------
   A lista de materiais vem de uma pasta do Google Drive, lida por um
   pequeno script do Google Apps Script (ver integracoes/google-drive/).
   O endereço desse script fica em PB.CONFIG.bibliotecaApi (site.js).

   Regras da pasta (explicadas também no LEIA-ME da integração):
   - cada subpasta vira uma área; uma subpasta dentro dela, um tema;
   - arquivos com o mesmo nome em formatos diferentes (ex.: PDF e Word)
     viram um único material, com um botão de download para cada formato;
   - uma imagem chamada "Capa - <nome do material>" vira a capa dele;
   - a descrição do arquivo no Drive aparece como resumo;
   - arquivos com estrela no Drive aparecem primeiro, como destaque.
   ===================================================================== */
(function () {
  'use strict';

  var PB = window.PB;
  var API = (PB.CONFIG.bibliotecaApi || '').trim();
  var CACHE_KEY = 'pb-biblioteca-v1';
  var CACHE_VALIDADE = 24 * 60 * 60 * 1000;   // cópia local vale por 1 dia
  var DIAS_NOVO = 30;                          // selo "Novo"
  var TEMPO_LIMITE = 20000;                    // ms para o Google responder

  var $ = function (id) { return document.getElementById(id); };
  var lista = $('lib-lista');
  if (!lista) return;
  var barra = $('lib-toolbar');
  var filtroCat = $('lib-categorias');
  var contagem = $('lib-contagem');
  var busca = $('lib-busca');
  var ordemSel = $('lib-ordem');
  var stats = $('lib-stats');
  var dlg = $('dlg-leitor');

  var esc = PB.esc;
  var icon = PB.icon;
  var MONO = PB.ROOT + 'assets/img/icons.svg#monograma';

  var materiais = [];
  var porId = {};
  var estado = { cat: '', termo: '', ordem: 'recentes' };
  var abriuDoLink = false;

  /* ---------- Utilidades ---------- */
  function normalizar(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function semExtensao(nome) { return String(nome).replace(/\.[a-z0-9]{1,5}$/i, ''); }
  function chave(nome) { return normalizar(semExtensao(nome)).replace(/[^a-z0-9]+/g, ' ').trim(); }
  function idValido(id) { return /^[\w-]{10,}$/.test(String(id || '')); }

  // "HIPÓTESES DE JUSTA CAUSA" -> "Hipóteses de Justa Causa" (só quando o nome está todo em maiúsculas)
  var PEQUENAS = ['a', 'o', 'as', 'os', 'e', 'ou', 'de', 'da', 'do', 'das', 'dos', 'em', 'na', 'no', 'nas', 'nos',
    'para', 'por', 'pela', 'pelo', 'pelas', 'pelos', 'com', 'sem', 'sob', 'sobre', 'ao', 'aos', 'à', 'às', 'um', 'uma'];
  var SIGLAS = ['clt', 'stf', 'stj', 'tst', 'trt', 'trf', 'tse', 'tjpe', 'inss', 'fgts', 'cpc', 'cpp', 'cf', 'cc', 'cdc',
    'eca', 'lgpd', 'oab', 'mei', 'pis', 'cnpj', 'cpf', 'ctps', 'nr', 'pec', 'ec', 'lc', 'irpf', 'adi', 'adpf', 'hc',
    'icms', 'iss', 'iptu', 'ipva', 'sus', 'cnh', 'ltda', 'pe', 'oj', 'ojs', 'sdi'];
  function titulo(nome) {
    var s = semExtensao(nome).replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
    if (/[a-zà-ÿ]/.test(s) || !/[A-ZÀ-Þ]/.test(s)) return s;
    return s.toLowerCase().split(' ').map(function (w, i) {
      var base = normalizar(w).replace(/[^a-z]/g, '');
      if (SIGLAS.indexOf(base) !== -1 || /^(x{0,3})(ix|iv|v?i{0,3})$/.test(base) && base) return w.toUpperCase();
      if (i > 0 && PEQUENAS.indexOf(w) !== -1) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  function formatarTamanho(bytes) {
    var n = Number(bytes) || 0;
    if (!n) return '';
    if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + ' KB';
    return (n / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB';
  }
  function formatarData(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /* ---------- Formatos de arquivo ---------- */
  // ordem: qual formato abre no leitor quando há mais de um; mini: o Drive gera miniatura
  function formato(arq) {
    var t = String(arq.tipo || '');
    var ext = (String(arq.nome).match(/\.([a-z0-9]{1,5})$/i) || ['', ''])[1].toLowerCase();
    if (t === 'application/pdf' || ext === 'pdf') return { rotulo: 'PDF', ordem: 1, mini: true };
    if (t === 'application/vnd.google-apps.document') return { rotulo: 'Google Docs', baixar: 'PDF', ordem: 2, mini: true, nativo: 'document' };
    if (/wordprocessingml|msword/.test(t) || ext === 'docx' || ext === 'doc') return { rotulo: 'Word', ordem: 3, mini: true };
    if (/opendocument\.text/.test(t) || ext === 'odt') return { rotulo: 'ODT', ordem: 4, mini: true };
    if (t === 'application/epub+zip' || ext === 'epub') return { rotulo: 'EPUB', ordem: 5, mini: false };
    if (t === 'application/vnd.google-apps.presentation') return { rotulo: 'Google Slides', baixar: 'PDF', ordem: 6, mini: true, nativo: 'presentation' };
    if (/presentationml|powerpoint/.test(t) || ext === 'pptx' || ext === 'ppt') return { rotulo: 'PowerPoint', ordem: 7, mini: true };
    if (t === 'application/vnd.google-apps.spreadsheet') return { rotulo: 'Google Sheets', baixar: 'Excel', ordem: 8, mini: true, nativo: 'spreadsheets' };
    if (/spreadsheetml|ms-excel/.test(t) || ext === 'xlsx' || ext === 'xls') return { rotulo: 'Excel', ordem: 9, mini: true };
    if (t.indexOf('application/vnd.google-apps.') === 0) return null;   // formulários, atalhos etc.: não entram
    if (/^text\//.test(t) || ext === 'txt') return { rotulo: 'Texto', ordem: 10, mini: true };
    if (/^audio\//.test(t)) return { rotulo: 'Áudio', ordem: 11, mini: false };
    if (/^video\//.test(t)) return { rotulo: 'Vídeo', ordem: 12, mini: true };
    if (/^image\//.test(t)) return { rotulo: 'Imagem', ordem: 13, mini: true, imagem: true };
    if (/zip|compressed|x-rar|x-7z/.test(t) || /^(zip|rar|7z)$/.test(ext)) return { rotulo: 'ZIP', ordem: 14, mini: false };
    return { rotulo: ext ? ext.toUpperCase() : 'Arquivo', ordem: 20, mini: false };
  }

  function linkMiniatura(id) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w600'; }
  function linkVer(id, f) {
    if (f.nativo) return 'https://docs.google.com/' + f.nativo + '/d/' + encodeURIComponent(id) + '/edit?usp=sharing';
    return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
  }
  function linkPrevia(id, f) {
    if (f.nativo) return 'https://docs.google.com/' + f.nativo + '/d/' + encodeURIComponent(id) + '/preview';
    return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview';
  }
  function linkBaixar(id, f) {
    var e = encodeURIComponent(id);
    if (f.nativo === 'document') return 'https://docs.google.com/document/d/' + e + '/export?format=pdf';
    if (f.nativo === 'presentation') return 'https://docs.google.com/presentation/d/' + e + '/export/pdf';
    if (f.nativo === 'spreadsheets') return 'https://docs.google.com/spreadsheets/d/' + e + '/export?format=xlsx';
    return 'https://drive.google.com/uc?export=download&id=' + e;
  }

  /* ---------- Monta os materiais a partir da lista de arquivos ---------- */
  function montar(arquivos) {
    var grupos = {};
    var ordem = [];
    var capas = [];

    (arquivos || []).forEach(function (a) {
      if (!a || !idValido(a.id) || !a.nome) return;
      var f = formato(a);
      if (!f) return;
      var caminho = Array.isArray(a.caminho) ? a.caminho.map(String) : [];
      var pasta = caminho.join('/');
      var k = chave(a.nome);
      if (!k) return;
      if (f.imagem && /^capa\b/.test(k)) {
        var alvo = k.replace(/^capa( (de|do|da|dos|das))?\s*/, '');
        capas.push({ chave: pasta + '|' + alvo, id: a.id });
        return;   // imagens de capa não aparecem como material
      }
      var g = grupos[pasta + '|' + k];
      if (!g) { g = grupos[pasta + '|' + k] = { caminho: caminho, itens: [] }; ordem.push(g); }
      g.itens.push({ arq: a, f: f });
    });

    capas.forEach(function (c) {
      var g = grupos[c.chave];
      if (g && !g.capa) g.capa = c.id;
    });

    return ordem.map(function (g) {
      g.itens.sort(function (x, y) { return x.f.ordem - y.f.ordem; });
      var p = g.itens[0];
      var vistos = {};
      var downloads = [];
      g.itens.forEach(function (it) {
        var rot = it.f.baixar || it.f.rotulo;
        if (vistos[rot]) return;
        vistos[rot] = true;
        downloads.push({ rotulo: rot, url: linkBaixar(it.arq.id, it.f), tamanho: formatarTamanho(it.arq.tamanho) });
      });
      var datas = g.itens.map(function (it) { return it.arq.modificado || ''; }).sort();
      var criados = g.itens.map(function (it) { return it.arq.criado || ''; }).filter(Boolean).sort();
      var descricao = '';
      g.itens.some(function (it) { descricao = String(it.arq.descricao || '').trim(); return !!descricao; });
      var m = {
        id: p.arq.id,
        titulo: titulo(p.arq.nome),
        categoria: g.caminho[0] || 'Geral',
        tema: g.caminho.slice(1).join(' · '),
        descricao: descricao,
        formatos: g.itens.map(function (it) { return it.f.rotulo; }).filter(function (r, i, arr) { return arr.indexOf(r) === i; }),
        downloads: downloads,
        modificado: datas[datas.length - 1] || '',
        criado: criados[0] || '',
        destaque: g.itens.some(function (it) { return it.arq.destaque === true; }),
        miniatura: g.capa ? linkMiniatura(g.capa) : (p.f.mini ? linkMiniatura(p.arq.id) : ''),
        ver: linkVer(p.arq.id, p.f),
        previa: linkPrevia(p.arq.id, p.f)
      };
      m.novo = m.criado && (Date.now() - new Date(m.criado)) < DIAS_NOVO * 864e5;
      m.busca = normalizar([m.titulo, m.descricao, m.categoria, m.tema, m.formatos.join(' ')].join(' '));
      return m;
    });
  }

  /* ---------- Desenho dos cartões ---------- */
  var TONS = ['#2F3D14', '#4B6122', '#5B4A2F', '#1F2A12', '#3D4F1C', '#6A5433'];
  function tom(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return TONS[h % TONS.length];
  }

  function capa(m) {
    var longo = m.titulo.length > 60 ? ' is-long' : '';
    return '<span class="cover-art" style="--cover:' + tom(m.categoria) + '">' +
        '<svg class="cover-mono" viewBox="0 0 490 584" aria-hidden="true"><use href="' + MONO + '"></use></svg>' +
        '<span class="cover-cat">' + esc(m.categoria) + '</span>' +
        '<span class="cover-title' + longo + '">' + esc(m.titulo) + '</span>' +
        '<span class="cover-brand">Paes Barretto</span>' +
      '</span>' +
      (m.miniatura ? '<img src="' + esc(m.miniatura) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '');
  }

  function selos(m) {
    var s = '';
    if (m.destaque) s += '<span class="badge badge--solid">' + icon('i-star') + 'Destaque</span>';
    if (m.novo) s += '<span class="badge badge--solid">Novo</span>';
    return s ? '<span class="book-badges">' + s + '</span>' : '';
  }

  function cartao(m) {
    var meta = [m.formatos.join(' · ')];
    if (m.downloads[0] && m.downloads[0].tamanho) meta.push(m.downloads[0].tamanho);
    if (m.modificado) meta.push('Atualizado em ' + formatarData(m.modificado));
    var baixar = m.downloads.map(function (d) {
      return '<a class="dl-pill" href="' + esc(d.url) + '" rel="noopener" aria-label="Baixar ' + esc(m.titulo) + ' em ' + esc(d.rotulo) + '">' +
        icon('i-download') + esc(d.rotulo) + '</a>';
    }).join('');
    return '<article class="book-card">' +
      '<button class="book-cover" type="button" data-ler="' + esc(m.id) + '" tabindex="-1" aria-hidden="true">' + capa(m) + selos(m) + '</button>' +
      '<div class="book-body">' +
        '<p class="book-cat">' + esc(m.categoria) + (m.tema ? ' <span>· ' + esc(m.tema) + '</span>' : '') + '</p>' +
        '<h3><button class="book-title" type="button" data-ler="' + esc(m.id) + '">' + esc(m.titulo) + '</button></h3>' +
        (m.descricao ? '<p class="book-desc">' + esc(m.descricao) + '</p>' : '') +
        '<p class="book-meta">' + esc(meta.join(' · ')) + '</p>' +
      '</div>' +
      '<div class="book-actions">' +
        '<button class="btn btn-primary btn-sm" type="button" data-ler="' + esc(m.id) + '">' + icon('i-book') + 'Ler</button>' +
        baixar +
      '</div>' +
    '</article>';
  }

  // Miniatura do Drive indisponível (arquivo privado, formato sem prévia): fica a capa desenhada
  lista.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG') e.target.remove();
  }, true);
  lista.addEventListener('load', function (e) {
    if (e.target && e.target.tagName === 'IMG') e.target.classList.add('is-loaded');
  }, true);

  /* ---------- Estados da página ---------- */
  function esqueleto() {
    lista.setAttribute('aria-busy', 'true');
    lista.innerHTML = new Array(5).join('<div class="skeleton skeleton--book"></div>');
  }

  function aviso(tipo) {
    barra.hidden = true;
    filtroCat.hidden = true;
    contagem.textContent = '';
    lista.removeAttribute('aria-busy');
    var t = {
      breve: ['A biblioteca está sendo <em>organizada</em>',
        'Em breve, e-books, guias e materiais de consulta estarão disponíveis aqui para leitura e download gratuitos.'],
      erro: ['Não foi possível abrir a <em>biblioteca</em> agora',
        'A lista de materiais não respondeu. Tente de novo em instantes.']
    }[tipo];
    lista.innerHTML = '<div class="lib-state">' +
      '<div class="area-icon">' + icon(tipo === 'erro' ? 'i-info' : 'i-book') + '</div>' +
      '<h2>' + t[0] + '</h2><p>' + t[1] + '</p>' +
      '<div class="cta-row">' +
        (tipo === 'erro'
          ? '<button class="btn btn-primary" type="button" data-recarregar>' + icon('i-refresh') + 'Tentar de novo</button>'
          : '<a class="btn btn-primary" href="' + esc(PB.ROOT + '#contato') + '">Agendar consulta ' + icon('i-arrow') + '</a>') +
        (tipo === 'erro'
          ? '<a class="btn btn-outline" href="' + esc(PB.ROOT + '#contato') + '">Agendar consulta</a>'
          : '<a class="btn btn-outline" href="' + esc(PB.ROOT) + '">Página inicial</a>') +
      '</div></div>';
  }

  /* ---------- Filtros, busca e ordem ---------- */
  function montarCategorias() {
    var cont = {};
    materiais.forEach(function (m) { cont[m.categoria] = (cont[m.categoria] || 0) + 1; });
    var cats = Object.keys(cont).sort(function (a, b) {
      if (a === 'Geral') return 1;
      if (b === 'Geral') return -1;
      return a.localeCompare(b, 'pt-BR');
    });
    if (cont[estado.cat] === undefined) estado.cat = '';
    if (cats.length < 2) { filtroCat.hidden = true; filtroCat.innerHTML = ''; return cats.length; }
    filtroCat.hidden = false;
    filtroCat.innerHTML = ['<button class="filter-btn" type="button" data-cat="" aria-pressed="' + (!estado.cat) + '">Todas <span>' + materiais.length + '</span></button>']
      .concat(cats.map(function (c) {
        return '<button class="filter-btn" type="button" data-cat="' + esc(c) + '" aria-pressed="' + (estado.cat === c) + '">' +
          esc(c) + ' <span>' + cont[c] + '</span></button>';
      })).join('');
    return cats.length;
  }

  function ordenar(itens) {
    return itens.sort(function (a, b) {
      if (estado.ordem === 'titulo') return a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' });
      if (a.destaque !== b.destaque) return a.destaque ? -1 : 1;
      return String(b.modificado).localeCompare(String(a.modificado));
    });
  }

  function aplicar() {
    var palavras = normalizar(estado.termo).split(/\s+/).filter(Boolean);
    var itens = materiais.filter(function (m) {
      if (estado.cat && m.categoria !== estado.cat) return false;
      return palavras.every(function (w) { return m.busca.indexOf(w) !== -1; });
    });
    lista.removeAttribute('aria-busy');
    lista.innerHTML = itens.length
      ? ordenar(itens).map(cartao).join('')
      : '<div class="posts-empty">Nenhum material encontrado com esses filtros. ' +
        '<button class="text-link" type="button" data-limpar>Limpar busca e filtros</button></div>';
    contagem.textContent = itens.length === 1 ? '1 material' : itens.length + ' materiais';
  }

  filtroCat.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    estado.cat = b.getAttribute('data-cat');
    filtroCat.querySelectorAll('[data-cat]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    aplicar();
  });
  busca.addEventListener('input', function () { estado.termo = busca.value; aplicar(); });
  ordemSel.addEventListener('change', function () { estado.ordem = ordemSel.value; aplicar(); });

  lista.addEventListener('click', function (e) {
    var ler = e.target.closest('[data-ler]');
    if (ler) { abrir(ler.getAttribute('data-ler')); return; }
    if (e.target.closest('[data-limpar]')) {
      estado.cat = ''; estado.termo = ''; busca.value = '';
      montarCategorias();
      aplicar();
      return;
    }
    if (e.target.closest('[data-recarregar]')) { esqueleto(); carregar(null); }
  });

  /* ---------- Exibição ---------- */
  function mostrar(dados) {
    materiais = montar(dados && dados.arquivos);
    porId = {};
    materiais.forEach(function (m) { porId[m.id] = m; });
    if (!materiais.length) { aviso('breve'); stats.textContent = ''; return; }

    barra.hidden = false;
    var nCats = montarCategorias();
    aplicar();

    var ultima = materiais.map(function (m) { return m.modificado; }).sort().pop();
    var partes = [materiais.length === 1 ? '1 material' : materiais.length + ' materiais'];
    if (nCats > 1) partes.push(nCats + ' áreas');
    if (ultima) partes.push('atualizada em ' + formatarData(ultima));
    stats.textContent = partes.join(' · ');

    // Link direto para um material: biblioteca/#ID-do-arquivo
    if (!abriuDoLink) {
      abriuDoLink = true;
      var alvo = location.hash.slice(1);
      if (porId[alvo]) abrir(alvo);
    }
  }

  /* ---------- Leitor (janela com a visualização do Google Drive) ---------- */
  var frame = $('leitor-frame');
  function abrir(id) {
    var m = porId[id];
    if (!m || !dlg || typeof dlg.showModal !== 'function') { if (m) window.open(m.ver, '_blank', 'noopener'); return; }
    $('leitor-cat').textContent = m.categoria + (m.tema ? ' · ' + m.tema : '');
    $('leitor-titulo').textContent = m.titulo;
    var desc = $('leitor-desc');
    desc.textContent = m.descricao;
    desc.hidden = !m.descricao;
    $('leitor-downloads').innerHTML = m.downloads.map(function (d) {
      return '<a class="btn btn-primary btn-sm" href="' + esc(d.url) + '" rel="noopener">' + icon('i-download') + 'Baixar ' + esc(d.rotulo) +
        (d.tamanho ? ' <small>' + esc(d.tamanho) + '</small>' : '') + '</a>';
    }).join('');
    $('leitor-drive').href = m.ver;
    var link = location.href.split('#')[0] + '#' + m.id;
    $('leitor-whats').href = 'https://wa.me/?text=' + encodeURIComponent(m.titulo + ' — Biblioteca Paes Barretto: ' + link);
    $('leitor-copiar').setAttribute('data-link', link);
    frame.classList.remove('is-loaded');
    frame.src = m.previa;
    if (!dlg.open) dlg.showModal();
    try { history.replaceState(null, '', '#' + m.id); } catch (e) { /* navegador antigo */ }
  }
  if (dlg) {
    frame.addEventListener('load', function () { if (frame.src !== 'about:blank') frame.classList.add('is-loaded'); });
    dlg.addEventListener('close', function () {
      frame.src = 'about:blank';
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* idem */ }
    });
    $('leitor-copiar').addEventListener('click', function () {
      var btn = this;
      var link = btn.getAttribute('data-link');
      if (!navigator.clipboard) { window.prompt('Copie o link:', link); return; }
      navigator.clipboard.writeText(link).then(function () {
        var label = btn.querySelector('span');
        var antes = label.textContent;
        label.textContent = 'Link copiado';
        setTimeout(function () { label.textContent = antes; }, 2000);
      });
    });
  }

  /* ---------- Carregamento (com cópia local para abrir rápido) ---------- */
  function lerCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY));
      if (c && c.api === API && Date.now() - c.t < CACHE_VALIDADE && c.dados && Array.isArray(c.dados.arquivos)) return c;
    } catch (e) { /* sem cópia */ }
    return null;
  }
  function salvarCache(dados) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ api: API, t: Date.now(), dados: dados })); } catch (e) { /* cheio ou bloqueado */ }
  }

  function buscar() {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, TEMPO_LIMITE) : null;
    return fetch(API, { credentials: 'omit', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        clearTimeout(timer);
        if (!d || d.erro || !Array.isArray(d.arquivos)) throw new Error((d && d.erro) || 'resposta inesperada');
        return d;
      }, function (err) { clearTimeout(timer); throw err; });
  }

  function carregar(cache) {
    buscar().then(function (dados) {
      salvarCache(dados);
      if (!cache || JSON.stringify(cache.dados.arquivos) !== JSON.stringify(dados.arquivos)) mostrar(dados);
    }).catch(function (err) {
      if (window.console) console.warn('Biblioteca: não foi possível ler a pasta do Drive.', err);
      if (!cache) { aviso('erro'); stats.textContent = ''; }
    });
  }

  if (!API) {
    aviso('breve');
  } else {
    var cache = lerCache();
    if (cache) mostrar(cache.dados); else esqueleto();
    carregar(cache);
  }

  // Para testes: PBBiblioteca.mostrar({ arquivos: [...] })
  window.PBBiblioteca = { mostrar: mostrar, montar: montar, titulo: titulo };
})();
