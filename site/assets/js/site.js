/* =====================================================================
   Paes Barretto — scripts do site
   ---------------------------------------------------------------------
   Dados de contato usados pelos botões e formulários ficam em CONFIG.
   ===================================================================== */
(function () {
  'use strict';

  var CONFIG = {
    whatsapp: '5581995163938',
    email: 'juridico@paesbarretto.com.br',
    endereco: 'Rua Carlos Paes Barretto, 153 - Saramandaia, Igarassu - PE, 53620-600',
    // Biblioteca: endereço do Apps Script que lê a pasta do Google Drive
    // (termina em /exec). Vazio = a página mostra "em organização".
    // Como obter: integracoes/google-drive/LEIA-ME.md
    bibliotecaApi: ''
  };

  // Endereços calculados a partir da localização deste arquivo,
  // para funcionar tanto no domínio próprio quanto em usuario.github.io/repositorio/
  var SCRIPT_URL = document.currentScript ? document.currentScript.src : location.href;
  var ROOT = new URL('../../', SCRIPT_URL).href;          // raiz do site
  var ICONS = ROOT + 'assets/img/icons.svg';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var root = document.documentElement;

  function icon(name) {
    return '<svg class="icon" aria-hidden="true"><use href="' + ICONS + '#' + name + '"></use></svg>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Tema claro / escuro ---------- */
  var themeBtn = $('[data-theme-toggle]');
  function syncThemeLabel() {
    if (themeBtn) themeBtn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro');
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('pb-theme', next); } catch (e) { /* navegação privada */ }
      syncThemeLabel();
    });
    syncThemeLabel();
  }

  /* ---------- Cabeçalho ao rolar ---------- */
  var header = $('.site-header');
  var progress = $('.reading-progress');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = 'scaleX(' + (h > 0 ? Math.min(window.scrollY / h, 1) : 0) + ')';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Menu no celular ---------- */
  var menuBtn = $('[data-menu-toggle]');
  var mobileNav = $('#mobile-nav');
  function setMenu(open) {
    if (!mobileNav || !menuBtn) return;
    mobileNav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!mobileNav.classList.contains('is-open')); });
  $$('#mobile-nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1200) setMenu(false); });

  /* ---------- Animação de entrada ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Janelas (áreas, documentos) ---------- */
  $$('[data-open-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = document.getElementById(btn.getAttribute('data-open-dialog'));
      if (d && typeof d.showModal === 'function') d.showModal();
    });
  });
  $$('dialog.modal').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    $$('[data-close-dialog]', d).forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
  });

  // Botões "Agendar consulta sobre este tema": preenchem a área no formulário
  $$('[data-select-area]').forEach(function (el) {
    el.addEventListener('click', function () {
      var sel = $('#f-area');
      if (sel) sel.value = el.getAttribute('data-select-area');
      var d = el.closest('dialog');
      if (d) d.close();
    });
  });

  /* ---------- Mapa (carrega só quando a pessoa pede) ---------- */
  $$('[data-load-map]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = btn.closest('.map');
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.google.com/maps?q=' + encodeURIComponent(CONFIG.endereco) + '&output=embed';
      iframe.title = 'Mapa com a localização do escritório';
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      box.innerHTML = '';
      box.appendChild(iframe);
    });
  });

  /* ---------- Formulário de agendamento ---------- */
  var form = $('#form-agendamento');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(form);
      if (d.get('website')) return; // campo-armadilha contra robôs
      var canal = (e.submitter && e.submitter.value) || 'whatsapp';
      var sel = $('#f-area');
      var area = sel && sel.value ? sel.options[sel.selectedIndex].text : 'Não informada';
      var linhas = [
        'Olá! Gostaria de agendar uma consulta.',
        '',
        'Nome: ' + d.get('nome'),
        'Telefone: ' + d.get('telefone')
      ];
      if (d.get('email')) linhas.push('E-mail: ' + d.get('email'));
      linhas.push('Área: ' + area);
      linhas.push('Atendimento: ' + d.get('modalidade'));
      linhas.push('Melhor período: ' + d.get('periodo'));
      linhas.push('', 'Assunto: ' + d.get('mensagem'));
      var texto = linhas.join('\n');

      var status = $('#form-status');
      if (canal === 'email') {
        window.location.href = 'mailto:' + CONFIG.email +
          '?subject=' + encodeURIComponent('Agendamento de consulta — ' + d.get('nome')) +
          '&body=' + encodeURIComponent(texto);
        status.textContent = 'Abrimos o seu aplicativo de e-mail com a mensagem pronta. É só enviar.';
      } else {
        window.open('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
        status.textContent = 'Abrimos o WhatsApp com a mensagem pronta. É só tocar em enviar.';
      }
      status.classList.add('is-visible');
    });
  }

  /* ---------- Publicações (artigos e manuais) ---------- */
  function parseISO(s) {
    var p = String(s || '').split('-');
    return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null;
  }
  function formatDate(s) {
    var d = parseISO(s);
    return d ? d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  }
  function loadPosts() {
    return fetch(ROOT + 'artigos/data.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        var artigos = (data.artigos || []).map(function (a) { a.tipo = 'artigo'; return a; });
        var manuais = (data.manuais || []).map(function (m) { m.tipo = 'manual'; return m; });
        return artigos.concat(manuais)
          .filter(function (p) { return p.publicado !== false; })
          .sort(function (a, b) { return String(b.data).localeCompare(String(a.data)); });
      });
  }
  function postCard(p) {
    return '<a class="post-card" href="' + esc(ROOT + 'artigos/' + p.arquivo) + '">' +
      '<div class="post-body">' +
        '<div class="post-meta"><span class="badge">' + (p.tipo === 'manual' ? 'Manual' : 'Artigo') + '</span>' +
        '<span class="badge badge--muted">' + esc(p.area) + '</span></div>' +
        '<h3>' + esc(p.titulo) + '</h3>' +
        '<p>' + esc(p.resumo) + '</p>' +
      '</div>' +
      '<div class="post-foot"><span>' + esc(formatDate(p.data)) + (p.leitura ? ' · ' + esc(p.leitura) : '') + '</span>' +
      '<span class="link-arrow">Ler ' + icon('i-arrow') + '</span></div>' +
    '</a>';
  }
  function renderPosts(container, posts, emptyMsg) {
    container.innerHTML = posts.length
      ? posts.map(postCard).join('')
      : '<p class="posts-empty">' + esc(emptyMsg || 'Nenhuma publicação encontrada.') + '</p>';
  }

  // Bloco "Últimas publicações" (home e final dos artigos)
  $$('[data-latest-posts]').forEach(function (box) {
    var limit = Number(box.getAttribute('data-latest-posts')) || 3;
    var exclude = box.getAttribute('data-exclude');
    loadPosts().then(function (posts) {
      posts = posts.filter(function (p) { return p.arquivo !== exclude; }).slice(0, limit);
      if (!posts.length && exclude) { var sec = box.closest('section'); if (sec) sec.hidden = true; return; }
      renderPosts(box, posts, 'Novas publicações em breve.');
    }).catch(function () {
      box.innerHTML = '<p class="posts-empty">Não foi possível carregar as publicações agora.</p>';
    });
  });

  /* ---------- Compartilhar ---------- */
  $$('[data-share]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tipo = btn.getAttribute('data-share');
      var url = location.href.split('#')[0];
      var titulo = document.title;
      if (tipo === 'whatsapp') window.open('https://wa.me/?text=' + encodeURIComponent(titulo + ' — ' + url), '_blank', 'noopener');
      if (tipo === 'linkedin') window.open('https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url), '_blank', 'noopener');
      if (tipo === 'copiar' && navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () {
          var label = btn.querySelector('span');
          if (label) { var old = label.textContent; label.textContent = 'Link copiado'; setTimeout(function () { label.textContent = old; }, 2000); }
        });
      }
    });
  });

  /* ---------- Ano no rodapé ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Funções compartilhadas com outras páginas (lista de artigos, calculadora)
  window.PB = { CONFIG: CONFIG, ROOT: ROOT, icon: icon, esc: esc, loadPosts: loadPosts, renderPosts: renderPosts, formatDate: formatDate };
})();
