// Contador de visitas proprio: cada pagina vista e inserida na tabela visitas do
// Supabase (desde 02/12/2026) e tambem mandada a um topico do ntfy.sh, que guarda
// as mensagens por 12 horas. Um coletor no computador do dono
// (bases_empresas/contatos/visitas.py) busca o topico e grava um CSV local de backup.
//
// Links por contato: ?ref=codigo marca a visita e fica guardado na sessao, para
// as paginas seguintes tambem saberem de onde a pessoa veio. Os e-mails de
// candidatura levam um codigo por empresa no link do portfolio e no do CV.
// ?nao-contar=1 desliga a contagem neste navegador (?nao-contar=0 religa).
(function () {
  var DESTINO = 'https://ntfy.sh/visitas-bd92004a297e78507327';
  var SUPABASE = 'https://khkedvcesmaaczwboocb.supabase.co';
  var CHAVE = 'sb_publishable_FauiYZecNitgttk5ZGtjiw_OPUEGdwq'; // publica por desenho; so insere

  function guardado(armazem, chave, valor) {
    try {
      if (valor !== undefined) armazem.setItem(chave, valor);
      return armazem.getItem(chave);
    } catch (e) { return valor || null; }
  }

  var params = new URLSearchParams(location.search);
  if (params.has('nao-contar')) guardado(localStorage, 'visitas-ignorar', params.get('nao-contar') === '0' ? '' : '1');
  if (guardado(localStorage, 'visitas-ignorar') === '1') return;
  if (navigator.webdriver || /bot|crawl|spider|slurp|headless|preview|lighthouse/i.test(navigator.userAgent)) return;

  var ref = params.get('ref');
  ref = ref ? guardado(sessionStorage, 'visitas-ref', ref.slice(0, 80)) : guardado(sessionStorage, 'visitas-ref');

  var visitante = guardado(localStorage, 'visitas-id');
  if (!visitante) {
    visitante = Math.random().toString(36).slice(2) + Date.now().toString(36);
    guardado(localStorage, 'visitas-id', visitante);
  }

  var cortar = function (s, n) { return s ? String(s).slice(0, n) : null; };
  var corpo = JSON.stringify({
    pagina: cortar(location.pathname, 300),
    ref: ref,
    origem: cortar(document.referrer, 300),
    idioma: cortar(navigator.language, 40),
    tela: screen.width + 'x' + screen.height,
    visitante: visitante.slice(0, 40),
    user_agent: cortar(navigator.userAgent, 400)
  });
  // Supabase: insert direto com a publishable key (anon so pode inserir). keepalive
  // sobrevive a troca de pagina (as paginas de CV redirecionam para o PDF).
  fetch(SUPABASE + '/rest/v1/visitas', {
    method: 'POST',
    keepalive: true,
    headers: { 'apikey': CHAVE, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
    body: corpo
  }).catch(function () {});
  // Backup no ntfy (12 h), lido por visitas.py coletar.
  try {
    if (navigator.sendBeacon && navigator.sendBeacon(DESTINO, corpo)) return;
  } catch (e) {}
  fetch(DESTINO, { method: 'POST', keepalive: true, body: corpo }).catch(function () {});
})();
