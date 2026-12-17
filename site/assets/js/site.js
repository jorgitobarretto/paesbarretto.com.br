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
    // Estatísticas de visitas (GoatCounter, sem cookies). É o endereço
    // https://CODIGO.goatcounter.com/count da conta do escritório.
    // Vazio = o site não conta visitas.
    goatcounter: 'https://paesbarretto.goatcounter.com/count',
    bibliotecaApi: 'https://script.google.com/macros/s/AKfycbznili0clUk7ciVaFgTtFOCZVfKxECMD6DdiQBcJq-sQvJnpNyZnBNYV-cn_U6JiB3_/exec'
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
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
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

  // Vindo de uma página de área (?area=...): já deixa a área escolhida no formulário
  (function () {
    var m = /[?&]area=([a-z]+)/.exec(location.search);
    var sel = $('#f-area');
    if (m && sel && sel.querySelector('option[value="' + m[1] + '"]')) sel.value = m[1];
  })();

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

  /* ---------- Estatísticas de visitas (GoatCounter, sem cookies) ----------
     O script fica no próprio site (assets/js/goatcounter.js). Ele envia ao
     GoatCounter só o endereço da página, a origem da visita, o navegador e
     o tamanho da tela; não grava cookies nem nada no aparelho do visitante.
     Para não contar as próprias visitas: abra o site com #toggle-goatcounter
     no fim do endereço, uma vez em cada navegador. */
  if (CONFIG.goatcounter) {
    var gc = document.createElement('script');
    gc.async = true;
    gc.src = ROOT + 'assets/js/goatcounter.js';
    gc.setAttribute('data-goatcounter', CONFIG.goatcounter);
    document.body.appendChild(gc);
  }

  /* ---------- Ano no rodapé ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Funções compartilhadas com outras páginas (biblioteca, calculadora)
  window.PB = { CONFIG: CONFIG, ROOT: ROOT, icon: icon, esc: esc };
})();
