/**
 * Biblioteca do site Paes Barretto — ponte entre o Google Drive e o site
 * ---------------------------------------------------------------------------
 * Este script lê UMA pasta do seu Google Drive (e as subpastas dela) e devolve
 * ao site a lista de arquivos: nome, tipo, tamanho, datas, descrição e área.
 * Ele só LÊ (permissão "somente leitura" no arquivo appsscript.json) e não
 * enxerga nada fora da pasta indicada abaixo.
 *
 * Passo a passo de instalação: integracoes/google-drive/LEIA-ME.md
 *
 * Importante: os arquivos precisam estar compartilhados como "Qualquer pessoa
 * com o link — Leitor" para que os visitantes consigam ler e baixar. Tudo o que
 * estiver dentro da pasta aparece no site; deixe rascunhos fora dela.
 */

// Cole aqui o código da pasta: é o trecho do endereço depois de /folders/
// Ex.: https://drive.google.com/drive/folders/1AbCdEf...  ->  '1AbCdEf...'
var PASTA_ID = 'COLE_AQUI_O_ID_DA_PASTA';

var PROFUNDIDADE_MAXIMA = 3;   // pasta > área > tema > subtema
var LIMITE_DE_ARQUIVOS = 600;
var CACHE_MINUTOS = 10;        // o site vê arquivos novos em até 10 minutos

/** Responde ao site. Acrescente ?atualizar=1 ao endereço para ignorar o cache. */
function doGet(e) {
  var params = (e && e.parameter) || {};
  var cache = CacheService.getScriptCache();
  var json = params.atualizar ? null : cache.get('acervo');

  if (!json) {
    try {
      json = JSON.stringify(montarAcervo_());
      try {
        cache.put('acervo', json, CACHE_MINUTOS * 60);
      } catch (erroCache) {
        // lista grande demais para o cache (mais de 100 KB): segue sem cache
      }
    } catch (erro) {
      console.error(erro);
      json = JSON.stringify({ erro: 'Não foi possível ler a pasta da biblioteca. Confira o PASTA_ID e as permissões.' });
    }
  }

  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function montarAcervo_() {
  var raiz = DriveApp.getFolderById(PASTA_ID);
  var arquivos = [];
  percorrer_(raiz, [], 0, arquivos);
  return {
    versao: 1,
    gerado: new Date().toISOString(),
    total: arquivos.length,
    arquivos: arquivos
  };
}

function percorrer_(pasta, caminho, nivel, saida) {
  var it = pasta.getFiles();
  while (it.hasNext() && saida.length < LIMITE_DE_ARQUIVOS) {
    var f = it.next();
    var nome = f.getName();
    var tipo = f.getMimeType();
    if (f.isTrashed()) continue;
    if (tipo === 'application/vnd.google-apps.shortcut') continue;   // atalhos não entram
    if (/^(~\$|\.)/.test(nome) || nome === 'desktop.ini') continue;  // arquivos temporários do Office/Windows
    saida.push({
      id: f.getId(),
      nome: nome,
      tipo: tipo,
      tamanho: f.getSize(),
      criado: f.getDateCreated().toISOString(),
      modificado: f.getLastUpdated().toISOString(),
      descricao: f.getDescription() || '',
      caminho: caminho,
      destaque: f.isStarred()
    });
  }

  if (nivel >= PROFUNDIDADE_MAXIMA) return;
  var subpastas = pasta.getFolders();
  while (subpastas.hasNext() && saida.length < LIMITE_DE_ARQUIVOS) {
    var sub = subpastas.next();
    if (sub.isTrashed()) continue;
    percorrer_(sub, caminho.concat(sub.getName()), nivel + 1, saida);
  }
}

/** Para testar dentro do editor: selecione "testar" e clique em Executar. */
function testar() {
  var acervo = montarAcervo_();
  console.log(acervo.total + ' arquivo(s) encontrados.');
  acervo.arquivos.slice(0, 20).forEach(function (a) {
    console.log((a.caminho.join(' / ') || '(raiz)') + ' — ' + a.nome + (a.destaque ? ' ★' : ''));
  });
}
