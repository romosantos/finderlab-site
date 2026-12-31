/* Mini CRM da prospecção do Zelus Vet · finderlab.com.br/crmzelus
 * Aba Funil: o quadro das etapas. Aba Hoje: a fila do dia. Painel: os números.
 * Dados na API do Zelus (/v1/crm-zelus), login próprio por usuário e senha. */
(function () {
  'use strict';

  var API = (function () {
    var q = new URLSearchParams(location.search).get('api');
    if (q) localStorage.setItem('crmzelus_api', q);
    return localStorage.getItem('crmzelus_api') || 'https://api.zelus-pet.ia.br/v1';
  })();

  var STATUS = [
    ['nao_contatado', 'Não contatado'],
    ['tentando', 'Tentando contato'],
    ['conversou', 'Conversou'],
    ['interessado', 'Interessada'],
    ['demo_marcada', 'Demonstração marcada'],
    ['proposta_enviada', 'Proposta enviada'],
    ['em_teste', 'Em teste'],
    ['fechou', 'Converteu'],
    ['sem_interesse', 'Sem interesse'],
    ['descartado', 'Descartado'],
  ];
  var CANAIS = [['ligacao', 'Ligação'], ['whatsapp', 'WhatsApp'], ['email', 'E-mail'], ['visita', 'Visita'], ['outro', 'Outro']];
  var RESULTADOS = [
    ['nao_atendeu', 'Não atendeu'],
    ['caixa_postal', 'Caixa postal / recado'],
    ['numero_errado', 'Número errado'],
    ['encerrou_atividades', 'Encerrou atividades'],
    ['pediu_retorno', 'Pediu para retornar'],
    ['conversou', 'Conversou'],
    ['interessado', 'Interessado'],
    ['demo_marcada', 'Marcou demonstração'],
    ['proposta_enviada', 'Mandou a proposta'],
    ['em_teste', 'Começou o teste'],
    ['fechou', 'Converteu'],
    ['sem_interesse', 'Sem interesse'],
    ['enviado', 'Mensagem enviada'],
    ['voltou', 'E-mail voltou'],
    ['respondeu', 'Respondeu'],
    ['resposta_automatica', 'Resposta automática'],
    ['outro', 'Outro'],
  ];
  // Planos do Zelus Vet desde 18/12/2026 (pets ilimitados em todos). Anual = 10 mensalidades.
  var FAIXAS = [['autonomo', 'Autônomo', 89], ['essencial', 'Essencial', 179], ['profissional', 'Profissional', 279], ['completo', 'Completo', 399]];
  // Modelos de e-mail. {saudacao}, {clinica} e a assinatura entram sozinhos;
  // a pessoa pode editar tudo antes de enviar.
  var PRECOS = 'Depois do teste, são quatro planos, todos com pets ilimitados: Autônomo R$ 89 por mês, Essencial R$ 179, Profissional R$ 279 e Completo R$ 399. No anual, são 12 meses pelo preço de 10, em até 6x sem juros no cartão.';
  // Vet Friday: anual por 8 mensalidades, só até 31/12/2026.
  var VET_FRIDAY_ATE = '2026-12-31';
  var MODELOS = [
    ['branco', 'Em branco', '', '{saudacao}\n\n\n\n{assinatura}'],
    ['vetfriday', 'Vet Friday (até 31/12)', 'Vet Friday: 12 meses de Zelus Vet pagando 8',
      '{saudacao}\n\nAqui é {eu}, do Zelus Vet. Neste fim de ano estamos com o Vet Friday, e acho que vale a pena para a {clinica}.\n\n' +
      'O Zelus Vet é um sistema para clínicas veterinárias com prontuário, agenda, exames, receitas e financeiro, e com três diferenciais:\n' +
      '- Escriba de IA: ouve a consulta e entrega anamnese e prontuário prontos para o vet revisar e aprovar. No nosso piloto, foram 8 a 10 minutos a menos por consulta.\n' +
      '- App do tutor: resumo da consulta, receita e lembretes de remédio e vacina. As consultas só para tirar dúvida caíram 30%.\n' +
      '- Leitura de exames: os resultados viram uma linha do tempo de cada paciente.\n\n' +
      'A condição do Vet Friday: fechando o plano anual até 31 de dezembro, a clínica leva 12 meses pagando 8, à vista ou em até 6x sem juros no cartão. Por exemplo, no plano Essencial, o ano sai R$ 1.432 (6x de R$ 238,67), em vez de R$ 1.790. Todos os planos têm pets ilimitados. A implantação é guiada, com treinamento da equipe.\n\n' +
      'Antes de pagar qualquer coisa, dá para testar 14 dias grátis com tudo liberado: zelusvet.com.br. Se preferir, marco uma demonstração de 30 minutos no horário de vocês.\n\n' +
      'Se não fizer sentido para vocês, é só responder este e-mail que eu não envio mais nada.\n\n{assinatura}'],
    ['primeiro', 'Primeiro contato', 'Menos tempo no prontuário na {clinica}',
      '{saudacao}\n\nAqui é {eu}, do Zelus Vet. Escrevo porque a {clinica} é bem avaliada, e acho que o que construímos pode ajudar o dia a dia de vocês.\n\n' +
      'O Zelus Vet é um sistema para clínicas veterinárias com três coisas principais:\n' +
      '- Escriba de IA: ouve a consulta, separa o que é clínico e monta anamnese e prontuário para o vet revisar e aprovar.\n' +
      '- App do tutor: o tutor recebe o resumo da consulta, a receita e os lembretes de medicação, e sobe exames que já aparecem para a clínica.\n' +
      '- Leitura de exames: cada marcador vira uma linha do tempo do paciente.\n\n' +
      'Na clínica onde rodamos o piloto, o escriba devolveu de 8 a 10 minutos por consulta e as mensagens dos tutores para a clínica caíram.\n\n' +
      'Dá para testar 14 dias de graça, com tudo liberado: zelusvet.com.br. Se preferir, marco uma demonstração de 30 minutos no horário de vocês.\n\n' +
      'Se não fizer sentido para vocês, é só responder este e-mail que eu não envio mais nada.\n\n{assinatura}'],
    ['ligacao', 'Depois da ligação', 'Zelus Vet: o que conversamos',
      '{saudacao}\n\nAgradeço a conversa de hoje. Como combinamos, mando um resumo do Zelus Vet.\n\n' +
      '- Escriba de IA: ouve a consulta e entrega anamnese e prontuário prontos para o vet revisar e aprovar. No nosso piloto, foram 8 a 10 minutos a menos por consulta.\n' +
      '- App do tutor: resumo da consulta, receita e lembretes de medicação, o que diminui as mensagens e ligações para a clínica.\n' +
      '- Leitura de exames: os resultados viram uma linha do tempo de cada paciente.\n\n' +
      'São 14 dias grátis com tudo liberado, sem compromisso: zelusvet.com.br. ' + PRECOS + '\n\n' +
      'Se quiser, marco uma demonstração de 30 minutos para mostrar funcionando. É só me dizer o melhor horário.\n\n{assinatura}'],
    ['retorno', 'Retorno (sem resposta)', 'Zelus Vet para a {clinica}',
      '{saudacao}\n\nPassando só para não deixar meu último e-mail perdido. Dá para testar o Zelus Vet 14 dias de graça, com tudo liberado e sem compromisso: zelusvet.com.br\n\n' +
      'Se preferir, faço uma demonstração de 30 minutos no horário que for melhor para vocês. E se não for o momento, tudo bem também.\n\n{assinatura}'],
    ['demo', 'Depois da demonstração', 'Sobre a nossa demonstração',
      '{saudacao}\n\nAgradeço o tempo na demonstração de hoje. Para começar os 14 dias grátis, é só criar a conta da clínica em zelusvet.com.br, com tudo liberado.\n\n' +
      PRECOS + '\n\nSe surgir qualquer dúvida no teste, é só responder este e-mail.\n\n{assinatura}'],
  ];

  var INTENCAO = {
    quer_preco: 'Quer saber o preço', quer_demonstracao: 'Quer ver a demonstração', quer_testar: 'Quer testar',
    tem_duvida: 'Tem dúvida', pediu_retorno: 'Pediu retorno', ja_usa_outro_sistema: 'Já usa outro sistema',
    sem_interesse: 'Sem interesse', outro: 'Resposta',
  };

  var REGIOES = [['capital', 'São Paulo (capital)'], ['grande_sp', 'Grande SP e litoral'], ['outros', 'Pet shops e outros']];

  var st = {
    token: localStorage.getItem('crmzelus_token') || '',
    usuario: null,
    leads: [],
    aba: 'funil',
    funil: { q: '', prio: '', regiao: '', alerta: '', mais: {} },
    meta: Number(localStorage.getItem('crmzelus_meta')) || 15,
    filaToda: false,
    filaPor: localStorage.getItem('crmzelus_fila_por') || '',
    semana: null,
    retPor: '',
    filtro: { q: '', status: '', prio: '', regiao: '', local: '', celular: false, drigo: '', quem: '', res: '', ids: null, idsRotulo: '' },
    limite: 100,
    aberto: null,
    painelDias: 30,
    funilDias: 30, // "Onde a venda trava": 30, 90 ou 0 (tudo)
    demos: [], // demonstrações da agenda ainda sem "como foi"
    porRetomar: Number(localStorage.getItem('crmzelus_retomar_n')) || 5,
    corrida: null, // fila corrida: { ids: [...], i: n }
  };

  var app = document.getElementById('app');

  // ── utilidades ─────────────────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rotulo(lista, v) {
    for (var i = 0; i < lista.length; i++) if (lista[i][0] === v) return lista[i][1];
    return v || '';
  }
  function opcoes(lista, sel, vazio) {
    return (vazio ? '<option value="">' + esc(vazio) + '</option>' : '') +
      lista.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === sel ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
  }
  function hoje() {
    var d = new Date(Date.now() - 3 * 3600000);
    return d.toISOString().slice(0, 10);
  }
  function dataBr(iso) {
    if (!iso) return '';
    var p = String(iso).slice(0, 10).split('-');
    return p[2] + '/' + p[1];
  }
  function quando(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  function brl(n) { return Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  function digitos(s) { return String(s || '').replace(/\D/g, ''); }
  function zapLink(tel) {
    var d = digitos(tel);
    if (d.length < 10) return '';
    if (d.length <= 11) d = '55' + d;
    return 'https://wa.me/' + d;
  }
  // Quando o próximo passo traz um número ("Mandar WhatsApp para a Dra. Ana: 11999998888"), é para ele que a mensagem vai.
  function numeroDoPasso(l) { var m = String(l.proximo_passo || '').match(/(?:^|\D)(\d{10,11})(?!\d)/); return m ? m[1] : ''; }
  /** Para onde o WhatsApp pode ir: quem decide, o número que passaram e a clínica (o fixo só quando a equipe pediu para mandar). */
  function ehCelular(tel) { return /^\d\d9\d{8}$/.test(digitos(tel).replace(/^55(?=\d{10,11}$)/, '')); }
  function destinosZap(l) {
    var d = [], add = function (tel, quem) {
      var n = digitos(tel).replace(/^55(?=\d{10,11}$)/, '');
      if (n.length >= 10 && !d.some(function (x) { return x.n === n; })) d.push({ n: n, tel: tel, quem: quem });
    };
    // Quem marcou a demonstração deixou o WhatsApp na reserva: é com essa pessoa que se confirma ou remarca.
    var dm = demoDoLead(l) || st.faltou && st.faltou.lead_id === l.id && st.faltou;
    if (dm && ehCelular(dm.telefone)) add(dm.telefone, dm.nome || 'Quem marcou a demonstração');
    add(l.quem_decide_telefone, l.quem_decide || 'Quem decide');
    add(numeroDoPasso(l), 'Número que passaram');
    if (l.celular || l.prometido_canal === 'whatsapp') add(l.telefone, 'Clínica');
    return d;
  }
  function zapNumero(l) { var d = destinosZap(l)[0]; return d ? d.tel : ''; }

  // ── quem decide e o que foi prometido ──────────────────────────────────
  /** "a Dra. Renata", "o Dr. Paulo"; sem título, só o nome (não dá para saber o artigo). */
  function comArtigo(nome) { nome = String(nome || '').trim(); return (/^(dra|sra|srta|profa)\b/i.test(nome) ? 'a ' : /^(dr|sr|prof)\b/i.test(nome) ? 'o ' : '') + nome; }
  function passoFalarDecisor(nome, horario) {
    horario = String(horario || '').trim();
    return 'Falar com ' + (String(nome || '').trim() ? comArtigo(nome) : 'quem decide') + (horario ? ', ' + horario.charAt(0).toLowerCase() + horario.slice(1) : '');
  }
  function nomeCanal(c) { return c === 'email' ? 'e-mail' : 'WhatsApp'; }
  /** "hoje", "ontem" ou "em 11/12". */
  function diaPrometido(l) { var n = diasEntre(l.prometido_em, hoje()); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : 'em ' + dataBr(l.prometido_em); }
  /** Próximo passo depois de mandar (ou desistir de mandar) o prometido. Data combinada com a clínica não muda. */
  function depoisDoPrometido(l) {
    if (l.proximo_em && l.proximo_em > hoje() && !passoEhMandar(l)) return { passo: l.proximo_passo, em: l.proximo_em };
    var num = l.quem_decide_telefone ? '' : numeroDoPasso(l);
    return { passo: (l.falou_decisor ? 'Marcar a demonstração' : passoFalarDecisor(l.quem_decide, l.quem_decide_horario)) + (num ? ': ' + num : ''), em: maisDiasUteis(hoje(), 1) };
  }
  function passoEhMandar(l) { return /^mandar\b/i.test(l.proximo_passo || ''); }
  /** Como a mensagem prometida começa: conta de onde veio o pedido. */
  function origemPrometido(l) {
    var hj = l.prometido_em === hoje(), dia = hj ? 'hoje' : 'em ' + dataBr(l.prometido_em);
    if (l.falou_decisor && (!l.prometido_com || l.prometido_com === l.quem_decide)) return 'Como combinamos ' + dia + ', mando por aqui.';
    return (hj ? 'Falei' : 'Falamos') + ' ' + dia + ' com ' + (l.prometido_com && l.prometido_com !== 'a equipe' ? comArtigo(l.prometido_com) + ', da equipe,' : 'a equipe,') + ' que pediu para ' + (hj ? 'eu ' : '') + 'mandar por aqui.';
  }
  /** "Dra. Renata" para quem decide (mantém o título); senão, o primeiro nome de quem atende. */
  function tratamento(l) {
    var m = String(l.quem_decide || '').trim().match(/^((?:dra?|sra?|srta|profa?)\.?\s+)?([^\s,(·-]+)/i);
    if (m) return (m[1] || '') + m[2];
    // A mensagem prometida já cita com quem foi a conversa: não cumprimenta a mesma pessoa.
    return l.prometido_canal ? '' : primeiroNome(l);
  }
  function selo(l) {
    return ['conversou', 'interessado', 'demo_marcada', 'proposta_enviada'].indexOf(l.status) < 0 ? '' :
      l.falou_decisor ? '<span class="selo ja">Já falou com quem decide</span>' : '<span class="selo">Falta falar com quem decide</span>';
  }
  function eu() { var u = st.usuario || {}; return String(u.email_nome || u.nome || '').split(/ [/-] /)[0].trim(); }
  function preencherModelo(chave, l) {
    var m = MODELOS.filter(function (x) { return x[0] === chave; })[0] || MODELOS[0];
    var primeiro = tratamento(l);
    var vars = {
      saudacao: primeiro ? 'Olá, ' + primeiro + ',' : 'Olá, pessoal da ' + l.nome + ',',
      clinica: l.nome,
      eu: eu().split(' ')[0],
      assinatura: 'Abraço,\n' + eu() + '\nZelus Vet · Finder Lab\nzelusvet.com.br',
    };
    var troca = function (t) { return t.replace(/\{(\w+)\}/g, function (a, k) { return vars[k] != null ? vars[k] : a; }); };
    var corpo = m[3];
    if (chave === 'ligacao' && l.prometido_canal === 'email') corpo = corpo.replace('Agradeço a conversa de hoje. Como combinamos, mando um resumo do Zelus Vet.', origemPrometido(l) + ' Este é um resumo do Zelus Vet.');
    return { assunto: troca(m[2]), texto: troca(corpo) };
  }
  // Mensagens prontas de WhatsApp (curtas). {ola} já traz o nome de quem atendeu, se soubermos.
  // A pessoa pode editar antes de mandar; o envio é sempre dela, pelo próprio WhatsApp.
  var ZAP_MODELOS = [
    ['primeiro', 'Primeiro contato', 'Ver se respondeu',
      '{ola} Aqui é {eu}, do Zelus Vet. Temos um sistema para clínicas veterinárias com escriba de IA: ele ouve a consulta e entrega o prontuário pronto para o vet revisar. Posso te mostrar em 30 minutos? Também dá para testar 14 dias grátis em zelusvet.com.br.'],
    ['vetfriday', 'Vet Friday (até 31/12)', 'Ver se respondeu',
      '{ola} Aqui é {eu}, do Zelus Vet. Até 31/12 estamos com o Vet Friday: o plano anual sai 12 meses pagando 8, em até 6x sem juros. O sistema tem escriba de IA, app do tutor e leitura de exames, e dá para testar 14 dias grátis em zelusvet.com.br. Posso te mostrar em 30 minutos?'],
    ['pedido', 'A equipe pediu para mandar', 'Ver se respondeu',
      '{ola} Aqui é {eu}, do Zelus Vet. Falamos com a equipe da {clinica} e pediram para mandar por aqui. O Zelus Vet é um sistema para clínicas com escriba de IA: ele ouve a consulta e entrega o prontuário pronto para o vet revisar. Posso te mostrar em 30 minutos? Também dá para testar 14 dias grátis em zelusvet.com.br.'],
    ['retorno', 'Retorno (sem resposta)', 'Tentar de novo',
      '{ola} Aqui é {eu}, do Zelus Vet. Passando para saber se conseguiu ver o que te mandei. Se quiser, faço uma demonstração de 30 minutos no melhor horário para vocês.'],
    ['conversa', 'Depois da conversa', 'Mandar a proposta ou marcar a demonstração',
      '{ola} Aqui é {eu}, do Zelus Vet. Agradeço a conversa! Qual o melhor dia e horário para eu mostrar o sistema funcionando? São 30 minutos.'],
    ['demo', 'Confirmar demonstração', 'Fazer a demonstração',
      '{ola} Aqui é {eu}, do Zelus Vet. Passando para confirmar a nossa demonstração{quando}. Continua bom para vocês?'],
    ['remarcar', 'Remarcar a demonstração', 'Ligar para remarcar a demonstração',
      '{ola} Aqui é {eu}, do Zelus Vet. Não conseguimos nos encontrar na demonstração, tudo bem? Qual dia e horário ficam melhores para vocês? São 30 minutos.'],
    ['proposta', 'Cobrar a proposta', 'Cobrar a resposta da proposta',
      '{ola} Aqui é {eu}, do Zelus Vet. Conseguiu ver a proposta? Se ficou alguma dúvida, me fala que eu explico.{vf}'],
    ['teste', 'Acompanhar o teste', 'Acompanhar o teste',
      '{ola} Aqui é {eu}, do Zelus Vet. Como está sendo o teste? Se quiser, te ajudo a configurar a agenda e a usar o escriba nas primeiras consultas.'],
  ];
  function primeiroNome(l) { return String(l.contato || '').trim().replace(/^((dra?|sra?|srta|prof|profa)\.?\s+)+/i, '').split(/[\s,(·-]+/)[0]; }
  function zapChave(l) {
    var vf = hoje() <= VET_FRIDAY_ATE;
    if (l.prometido_canal === 'whatsapp' || numeroDoPasso(l)) return 'pedido';
    if (l.status === 'em_teste') return 'teste';
    if (l.status === 'demo_marcada') return 'demo';
    if (l.status === 'proposta_enviada') return 'proposta';
    if (l.status === 'conversou' || l.status === 'interessado') return 'conversa';
    if (!l.tentativas || l.status === 'nao_contatado') return vf ? 'vetfriday' : 'primeiro';
    return 'retorno';
  }
  function zapModelosVisiveis() { return ZAP_MODELOS.filter(function (m) { return m[0] !== 'vetfriday' || hoje() <= VET_FRIDAY_ATE; }); }
  function zapModelo(chave, l) {
    var m = ZAP_MODELOS.filter(function (x) { return x[0] === chave; })[0] || ZAP_MODELOS[0];
    var nome = tratamento(l), txt = m[3];
    if (chave === 'pedido' && l.prometido_canal === 'whatsapp') {
      txt = '{ola} Aqui é {eu}, do Zelus Vet. ' + origemPrometido(l) + ' O Zelus Vet ouve a consulta e entrega o prontuário pronto para ' + (l.quem_decide ? 'você' : 'o vet') +
        ' revisar. Posso te mostrar em 30 minutos? Também dá para testar 14 dias grátis em zelusvet.com.br.';
    }
    var vars = {
      ola: nome ? 'Olá, ' + nome + '!' : 'Olá!',
      eu: String((st.usuario || {}).nome || '').split(/[ \/-]/)[0] || 'equipe', // no WhatsApp quem fala é quem está logado
      clinica: l.nome,
      quando: quandoDaDemo(demoDoLead(l)),
      vf: hoje() <= VET_FRIDAY_ATE ? ' Lembrando que até 31/12 o anual sai 12 meses pagando 8.' : '',
    };
    return { texto: txt.replace(/\{(\w+)\}/g, function (a, k) { return vars[k] != null ? vars[k] : a; }), passo: m[2] };
  }
  function zapComTexto(tel, texto) { var z = zapLink(tel); return z ? z + '?text=' + encodeURIComponent(texto) : ''; }
  /** Registra o envio de WhatsApp (canal whatsapp, resultado enviado) com o próximo passo do modelo. */
  function registrarEnvioZap(l, texto, passo) {
    var em = maisDiasUteis(hoje(), passo === 'Fazer a demonstração' ? 1 : 2);
    var demo = passo === 'Fazer a demonstração' ? demoDoLead(l) : null, teste = passo === 'Acompanhar o teste' && st.teste && st.teste.id === l.id ? st.teste.proximo : null;
    // Confirmar não muda a data da demonstração; no teste, vale o roteiro.
    if (passo === 'Fazer a demonstração' && l.proximo_em && l.proximo_em >= hoje()) { passo = l.proximo_passo || passo; em = l.proximo_em; }
    if (passo === 'Ligar para remarcar a demonstração') em = maisDiasUteis(hoje(), 1);
    if (teste) { passo = teste.passo; em = teste.em; }
    if (l.prometido_canal === 'whatsapp') { var dp = depoisDoPrometido(l); passo = dp.passo; em = dp.em; }
    return api('/crm-zelus/leads/' + l.id + '/interacoes', { method: 'POST', body: { canal: 'whatsapp', resultado: 'enviado', nota: texto, proximo_passo: passo, proximo_em: em } })
      .then(function (r) {
        contarNaSemana('whatsapp', 'enviado');
        if (!demo) return r;
        return api('/crm-zelus/demonstracoes/' + demo.id + '/confirmacao', { method: 'POST', body: { estado: 'enviada' } })
          .then(function () { demo.confirmacao_enviada_em = new Date().toISOString(); }).catch(function () {}).then(function () { return r; });
      });
  }

  function chip(s) { return '<span class="chip st-' + esc(s) + '">' + esc(rotulo(STATUS, s)) + '</span>'; }
  function proximo(l) {
    if (!l.proximo_em) return '';
    var h = hoje();
    var cls = l.proximo_em < h ? 'atrasado' : l.proximo_em === h ? 'hoje' : '';
    return '<span class="' + cls + '">' + (l.proximo_em === h ? 'Hoje' : dataBr(l.proximo_em)) + '</span>';
  }
  function valorFaixa(faixa, ciclo) {
    for (var i = 0; i < FAIXAS.length; i++) if (FAIXAS[i][0] === faixa) return ciclo === 'anual' ? FAIXAS[i][2] * 10 : FAIXAS[i][2];
    return null;
  }

  function api(caminho, opts) {
    opts = opts || {};
    var h = { 'Content-Type': 'application/json' };
    if (st.token) h.Authorization = 'Bearer ' + st.token;
    return fetch(API + caminho, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401 && caminho !== '/crm-zelus/login') { sair(true); throw new Error('Sessão terminou'); }
          if (!r.ok) {
            var m = j && j.message;
            throw new Error(Array.isArray(m) ? m.join(' ') : m || 'Não consegui salvar. Tente de novo.');
          }
          return j;
        });
      });
  }

  // ── login ──────────────────────────────────────────────────────────────
  function telaLogin(msg) {
    app.innerHTML =
      '<div class="login"><form id="fLogin">' +
      '<div class="marca">FINDER<span>LAB</span> · Zelus Vet</div>' +
      '<h1>Prospecção de clínicas</h1><p>Entre com o usuário e a senha que você recebeu.</p>' +
      '<label for="lUser">Usuário</label><input id="lUser" type="text" autocomplete="username" autocapitalize="none" required>' +
      '<label for="lSenha">Senha</label><input id="lSenha" type="password" autocomplete="current-password" required>' +
      '<button class="btn cheio" type="submit">Entrar</button>' +
      '<div class="erro" id="lErro">' + esc(msg || '') + '</div></form></div>';
    document.getElementById('fLogin').onsubmit = function (e) {
      e.preventDefault();
      var b = e.target.querySelector('button');
      b.disabled = true;
      api('/crm-zelus/login', { method: 'POST', body: { login: document.getElementById('lUser').value, senha: document.getElementById('lSenha').value } })
        .then(function (r) {
          st.token = r.token; st.usuario = r.usuario;
          localStorage.setItem('crmzelus_token', r.token);
          carregar();
        })
        .catch(function (err) { b.disabled = false; document.getElementById('lErro').textContent = err.message; });
    };
  }

  function sair(expirou) {
    if (st.token && !expirou) api('/crm-zelus/logout', { method: 'POST' }).catch(function () {});
    st.token = ''; st.usuario = null;
    localStorage.removeItem('crmzelus_token');
    telaLogin(expirou ? 'Sua sessão terminou. Entre de novo.' : '');
  }

  function carregar() {
    app.innerHTML = '<div class="carregando">Carregando contatos…</div>';
    Promise.all([api('/crm-zelus/me'), api('/crm-zelus/leads'), api('/crm-zelus/fila').catch(function () { return null; }), api('/crm-zelus/demonstracoes').catch(function () { return []; })])
      .then(function (r) { st.usuario = r[0]; st.leads = r[1]; st.semana = r[2] && r[2].semana; st.demos = r[3] || []; render(); })
      .catch(function (err) { if (st.token) app.innerHTML = '<div class="carregando">' + esc(err.message) + '</div>'; });
  }

  // ── estrutura ──────────────────────────────────────────────────────────
  // Próximo passo sugerido pelo resultado (mesma regra da API): ninguém fica sem retorno.
  // Feriados nacionais (mesma lista da API). A Sexta-feira Santa muda todo ano.
  var FERIADOS = { '01-01': 1, '04-21': 1, '05-01': 1, '09-07': 1, '10-12': 1, '11-02': 1, '11-15': 1, '11-20': 1, '12-25': 1 };
  function feriado(dia) {
    if (FERIADOS[dia.slice(5)]) return true;
    var y = Number(dia.slice(0, 4)), a = y % 19, b = Math.floor(y / 100), c = y % 100;
    var h = (19 * a + b - Math.floor(b / 4) - Math.floor((8 * b + 13) / 25) + 15) % 30;
    var l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
    var n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    return dia === new Date(Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1) - 2 * 86400000).toISOString().slice(0, 10);
  }
  // O resumo "Sua semana" acompanha o que acabou de ser registrado, sem recarregar a página.
  function contarNaSemana(canal, resultado) {
    var s = st.semana;
    if (!s) return;
    s.tentativas++;
    s.por_canal = s.por_canal || {};
    s.por_canal[canal] = (s.por_canal[canal] || 0) + 1;
    if (['conversou', 'interessado', 'pediu_retorno', 'demo_marcada', 'proposta_enviada', 'em_teste', 'fechou', 'sem_interesse'].indexOf(resultado) >= 0) s.conversas++;
  }
  function maisDiasUteis(data, n) {
    var d = new Date(data + 'T12:00:00Z');
    while (n > 0) { d.setUTCDate(d.getUTCDate() + 1); var w = d.getUTCDay(); if (w !== 0 && w !== 6 && !feriado(d.toISOString().slice(0, 10))) n--; }
    return d.toISOString().slice(0, 10);
  }
  var ENCERRA = { fechou: 1, sem_interesse: 1, numero_errado: 1, encerrou_atividades: 1 };
  function sugestao(resultado) {
    var h = hoje();
    var t = {
      nao_atendeu: ['Ligar de novo', 1], caixa_postal: ['Ligar de novo', 1], pediu_retorno: ['Retornar como a clínica pediu', 1],
      enviado: ['Ver se recebeu e responder', 2], conversou: ['Mandar a proposta ou marcar a demonstração', 1],
      interessado: ['Mandar a proposta ou marcar a demonstração', 1], respondeu: ['Mandar a proposta ou marcar a demonstração', 1],
      demo_marcada: ['Fazer a demonstração', 1], proposta_enviada: ['Cobrar a resposta da proposta', 2], em_teste: ['Acompanhar o teste', 3],
    }[resultado];
    if (ENCERRA[resultado]) return null;
    t = t || ['Tentar de novo', 2];
    return { passo: t[0], em: maisDiasUteis(h, t[1]) };
  }
  function respostasPendentes() {
    return st.leads.filter(function (l) { return l.resposta_pendente_em; })
      .sort(function (a, b) { return a.resposta_pendente_em < b.resposta_pendente_em ? 1 : -1; });
  }
  // Fila do dia: mesma regra da API (crm-zelus-fila.ts, que também monta o e-mail das 9h).
  var GRUPOS_FILA = [
    ['prometido', 'Você prometeu e ainda não mandou', 'Mandar o que prometeu'],
    ['retorno', 'Pediu retorno hoje', 'Retornar como a clínica pediu'],
    ['resposta', 'Responderam e esperam retorno', 'Responder a clínica'],
    ['teste', 'Em teste', 'Acompanhar o teste'],
    ['demo', 'Demonstração', 'Fazer a demonstração'],
    ['proposta', 'Proposta enviada', 'Cobrar a resposta da proposta'],
    ['interesse', 'Mostraram interesse', 'Marcar a demonstração'],
    ['conversa', 'Em conversa', 'Mandar a proposta ou marcar a demonstração'],
    ['tentativa', 'Tentativas de contato', 'Tentar de novo'],
    ['sem_passo', 'Em conversa sem próximo passo', 'Definir o próximo passo'],
  ];
  var GRUPO_POR_STATUS = { em_teste: 'teste', demo_marcada: 'demo', proposta_enviada: 'proposta', interessado: 'interesse', conversou: 'conversa', tentando: 'tentativa', nao_contatado: 'tentativa' };
  var EM_CONVERSA = { conversou: 1, interessado: 1, demo_marcada: 1, proposta_enviada: 1, em_teste: 1 };
  var ENCERRADO = { fechou: 1, sem_interesse: 1, descartado: 1 };
  function diasEntre(de, ate) { return Math.round((Date.parse(ate + 'T12:00:00Z') - Date.parse(de + 'T12:00:00Z')) / 86400000); }
  function montarFila() {
    var h = hoje(), ordem = {};
    GRUPOS_FILA.forEach(function (g, i) { ordem[g[0]] = i; });
    var itens = [];
    st.leads.forEach(function (l) {
      // Quem já disse não ou já é cliente só entra se escreveu de novo.
      if ((l.status === 'fechou' || l.status === 'sem_interesse' || l.status === 'descartado') && !l.resposta_pendente_em) return;
      var g = null;
      if (l.prometido_canal && l.prometido_em && !ENCERRADO[l.status]) g = 'prometido';
      else if (l.resposta_pendente_em) g = 'resposta';
      else if (l.pediu_retorno && l.proximo_em && l.proximo_em <= h) g = 'retorno';
      else if (l.proximo_em && l.proximo_em <= h) g = GRUPO_POR_STATUS[l.status] || 'tentativa';
      else if (!l.proximo_em && EM_CONVERSA[l.status]) g = 'sem_passo';
      if (!g) return;
      // A demonstração que está na agenda já aparece no topo da aba Hoje.
      if (g !== 'prometido' && g !== 'resposta' && st.demos.some(function (d) { return d.lead_id === l.id; }) && /^demonstração às/i.test(l.proximo_passo || '')) return;
      var vence = g === 'prometido' ? l.prometido_em : l.proximo_em;
      itens.push({ l: l, grupo: g, ord: g === 'resposta' ? l.resposta_pendente_em : (vence || '9999'), atraso: vence && vence < h ? diasEntre(vence, h) : 0 });
    });
    return itens.sort(function (a, b) {
      return ordem[a.grupo] - ordem[b.grupo] || (a.ord < b.ord ? -1 : a.ord > b.ord ? 1 : 0) || ordemPrio(a.l) - ordemPrio(b.l) || (b.l.avaliacoes || 0) - (a.l.avaliacoes || 0);
    });
  }
  function ordemPrio(l) { return { A: 0, B: 1, C: 2 }[l.prioridade] == null ? 3 : { A: 0, B: 1, C: 2 }[l.prioridade]; }
  // Ritmo de uma pessoa só: quem já conversou aparece sempre; as ligações para quem ainda não respondeu entram até a meta do dia.
  function feitasHoje() {
    var h = hoje();
    return st.leads.filter(function (l) {
      return l.ultima_tentativa_em && new Date(new Date(l.ultima_tentativa_em).getTime() - 3 * 3600000).toISOString().slice(0, 10) === h &&
        (l.status === 'tentando' || l.status === 'sem_interesse' || l.status === 'descartado');
    }).length;
  }
  function filaDoDia(itens) {
    var cabem = Math.max(0, st.meta - feitasHoje()), sobra = 0;
    var lista = itens.filter(function (i) {
      if (i.grupo !== 'tentativa' || st.filaToda) return true;
      if (cabem > 0) { cabem--; return true; }
      sobra++; return false;
    });
    return { lista: lista, sobra: sobra };
  }
  function filaPendente() {
    return filaDoDia(montarFila()).lista.filter(function (i) { return i.grupo !== 'sem_passo'; }).length +
      demosVisiveis().filter(function (d) { return !leadDe(d) || diaDe(d.inicio) <= hoje(); }).length;
  }

  function abaBadge(rot, n, cls) { return rot + (n ? '<span class="badge' + (cls ? ' ' + cls : '') + '">' + n + '</span>' : ''); }

  function retornosPendentes() {
    var h = hoje();
    return st.leads.filter(function (l) { return l.proximo_em && l.proximo_em <= h && l.status !== 'fechou' && l.status !== 'sem_interesse' && l.status !== 'descartado'; }).length;
  }

  function render() {
    var admin = st.usuario && st.usuario.papel === 'admin';
    var n = retornosPendentes();
    var nr = respostasPendentes().length;
    app.innerHTML =
      '<div class="topo"><div class="marca">FINDER<span>LAB</span><span class="longo"> · Zelus Vet</span></div>' +
      '<nav class="abas">' +
      '<button data-aba="funil" class="' + (st.aba === 'funil' ? 'on' : '') + '">Funil</button>' +
      '<button data-aba="hoje" class="' + (st.aba === 'hoje' ? 'on' : '') + '">' + abaBadge('Hoje', filaPendente()) + '</button>' +
      '<button data-aba="respostas" class="' + (st.aba === 'respostas' ? 'on' : '') + '">' + abaBadge('Respostas', nr, 'novo') + '</button>' +
      '<button data-aba="contatos" class="' + (st.aba === 'contatos' ? 'on' : '') + '">Contatos</button>' +
      '<button data-aba="retornos" class="' + (st.aba === 'retornos' ? 'on' : '') + '">Retornos' + (n ? '<span class="badge">' + n + '</span>' : '') + '</button>' +
      (admin ? '<button data-aba="painel" class="' + (st.aba === 'painel' ? 'on' : '') + '">Painel</button>' : '') +
      '<button data-aba="materiais" class="' + (st.aba === 'materiais' ? 'on' : '') + '">Materiais</button>' +
      '<button data-aba="manual" class="' + (st.aba === 'manual' ? 'on' : '') + '">Manual</button>' +
      '</nav><div class="quem"><span class="nomeu">' + esc(st.usuario ? st.usuario.nome : '') + '</span><button id="bSair">Sair</button></div></div>' +
      '<main id="conteudo"></main><div id="camada"></div>';
    app.querySelectorAll('[data-aba]').forEach(function (b) { b.onclick = function () { st.aba = b.dataset.aba; st.limite = 100; render(); }; });
    document.getElementById('bSair').onclick = function () { sair(false); };
    if (st.aba === 'painel' && admin) painel();
    else if (st.aba === 'manual') manual();
    else if (st.aba === 'materiais') materiais();
    else if (st.aba === 'retornos') retornos();
    else if (st.aba === 'respostas') respostas();
    else if (st.aba === 'hoje') filaHoje();
    else if (st.aba === 'funil') funil();
    else contatos();
    if (st.aberto) abrirFicha(st.aberto);
  }

  // ── funil (quadro das etapas) ──────────────────────────────────────────
  // Cada coluna junta os status da etapa. Arrastar o cartão (ou "Mover") abre o registro do que aconteceu.
  var ETAPAS = [
    ['contatadas', 'Contatadas', ['tentando'], 'Ainda não responderam'],
    ['responderam', 'Responderam', ['conversou'], 'Alguém conversou com a gente'],
    ['evoluiram', 'Evoluíram', ['interessado'], 'Mostraram interesse'],
    ['apresentacao', 'Em apresentação', ['demo_marcada', 'proposta_enviada', 'em_teste'], 'Demonstração, proposta ou teste'],
    ['fecharam', 'Converteram', ['fechou'], 'Viraram clientes'],
    ['nao', 'Sem interesse', ['sem_interesse'], 'Disseram não'],
  ];
  var FINAL = { fechou: 1, sem_interesse: 1, descartado: 1 };
  var DIAS_PARADA = 10;
  function etapaDe(status) { return ETAPAS.filter(function (e) { return e[2].indexOf(status) >= 0; })[0] || null; }
  function diasSemContato(l) { return l.ultima_tentativa_em ? diasEntre(new Date(new Date(l.ultima_tentativa_em).getTime() - 3 * 3600000).toISOString().slice(0, 10), hoje()) : null; }
  var ALERTAS = [
    ['retorno', 'Pediu retorno hoje', function (l) { return !FINAL[l.status] && !!l.pediu_retorno && !!l.proximo_em && l.proximo_em <= hoje(); }],
    ['resposta', 'Esperam a sua resposta', function (l) { return !FINAL[l.status] && !!l.resposta_pendente_em; }],
    ['prometido', 'WhatsApp prometido', function (l) { return !FINAL[l.status] && /^mandar whatsapp/i.test(l.proximo_passo || ''); }],
    ['hoje', 'Para hoje', function (l) { return !FINAL[l.status] && l.proximo_em === hoje(); }],
    ['atrasado', 'Atrasadas', function (l) { return !FINAL[l.status] && !!l.proximo_em && l.proximo_em < hoje(); }],
    ['parada', 'Paradas há mais de ' + DIAS_PARADA + ' dias', function (l) { return !!EM_CONVERSA[l.status] && diasSemContato(l) > DIAS_PARADA; }],
    ['sem_passo', 'Sem próximo passo', function (l) { return !!EM_CONVERSA[l.status] && !l.proximo_em; }],
  ];
  // Quem pediu retorno para hoje e quem espera resposta primeiro, depois a data mais próxima, a prioridade e o tamanho.
  function ordemFunil(a, b) {
    var topo = function (l) { return l.pediu_retorno && l.proximo_em && l.proximo_em <= hoje() ? 0 : l.resposta_pendente_em ? 1 : 2; };
    var ra = topo(a), rb = topo(b);
    var da = a.proximo_em || '9999', db = b.proximo_em || '9999';
    return ra - rb || (da < db ? -1 : da > db ? 1 : 0) || ordemPrio(a) - ordemPrio(b) || (b.avaliacoes || 0) - (a.avaliacoes || 0);
  }
  function cartao(l, varios) {
    var d = diasSemContato(l), h = hoje(), aberta = !FINAL[l.status];
    var data = !aberta ? '' : l.proximo_em
      ? '<span class="' + (l.proximo_em < h ? 'atrasado' : l.proximo_em === h ? 'hoje' : '') + '">' + (l.proximo_em === h ? 'Hoje' : dataBr(l.proximo_em)) + '</span>'
      : '<span>Sem data</span>';
    return '<article class="cartao" draggable="true" tabindex="0" data-id="' + esc(l.id) + '">' +
      '<div class="ct-topo">' + (l.prioridade ? '<span class="prio ' + esc(l.prioridade) + '" title="Prioridade ' + esc(l.prioridade) + '">' + esc(l.prioridade) + '</span>' : '') +
      '<div class="nome">' + esc(l.nome) + '</div></div>' +
      '<div class="sub">' + esc([l.quem_decide || l.contato, l.bairro || l.cidade].filter(Boolean).join(' · ')) + '</div>' +
      (varios ? '<div class="ct-chip">' + chip(l.status) + '</div>' : '') +
      (l.resposta_pendente_em ? '<div class="ct-resp">Respondeu ' + dataBr(l.resposta_pendente_em) + (l.resposta_trecho ? ': “' + esc(l.resposta_trecho.slice(0, 70)) + '”' : '') + '</div>' : '') +
      (aberta && l.prometido_canal ? '<div class="ct-prom">Falta mandar o ' + nomeCanal(l.prometido_canal) + ' prometido</div>' : '') +
      (aberta && l.pediu_retorno && l.proximo_em ? '<div class="ct-ret">Pediu retorno ' + (l.proximo_em === h ? 'hoje' : 'para ' + dataBr(l.proximo_em)) + '</div>' : '') +
      (aberta && l.proximo_passo ? '<div class="ct-passo">' + esc(l.proximo_passo) + '</div>' : '') +
      '<div class="ct-pe">' + data + (d != null ? '<span class="sub">' + (d === 0 ? 'contato hoje' : 'há ' + d + (d > 1 ? ' dias' : ' dia')) + '</span>' : '') +
      '<button type="button" class="ct-mover" data-mover="' + esc(l.id) + '">Mover</button></div></article>';
  }
  function funil() {
    var c = document.getElementById('conteudo'), f = st.funil;
    var antes = c.querySelector('.quadro'), rolagem = {}, lado = antes ? antes.scrollLeft : 0;
    c.querySelectorAll('.col').forEach(function (x) { rolagem[x.dataset.etapa] = x.querySelector('.col-lista').scrollTop; });
    var por = {}; st.leads.forEach(function (l) { por[l.status] = (por[l.status] || 0) + 1; });
    var n = function (lista) { return lista.reduce(function (s, x) { return s + (por[x] || 0); }, 0); };
    var q = f.q.trim().toLowerCase(), qd = digitos(q);
    var base = st.leads.filter(function (l) {
      if (f.prio && l.prioridade !== f.prio) return false;
      if (f.regiao && l.regiao !== f.regiao) return false;
      if (q && (l.nome + ' ' + (l.bairro || '') + ' ' + (l.cidade || '') + ' ' + (l.contato || '') + ' ' + (l.quem_decide || '')).toLowerCase().indexOf(q) < 0 && !(qd.length >= 4 && digitos(l.telefone).indexOf(qd) >= 0)) return false;
      return true;
    });
    var regra = ALERTAS.filter(function (a) { return a[0] === f.alerta; })[0];
    var vis = regra ? base.filter(regra[2]) : base;
    // Chegaram: quantas passaram por aquela etapa ou foram além. Quem disse não também foi contatada e respondeu.
    var fechou = n(['fechou']), apres = n(ETAPAS[3][2]) + fechou, evol = n(['interessado']) + apres;
    var resp = n(['conversou', 'sem_interesse']) + evol, cont = n(['tentando']) + resp;
    var chegaram = { responderam: resp, evoluiram: evol, apresentacao: apres, fecharam: fechou };
    var pct = function (v) { var p = cont ? v / cont * 100 : 0; return (p && p < 10 ? p.toFixed(1).replace('.', ',') : Math.round(p)) + '%'; };
    c.innerHTML =
      '<div class="fun-topo"><h2 class="titulo-aba">Funil</h2>' +
      '<div class="fun-filtros"><input type="search" id="kQ" aria-label="Buscar no funil" placeholder="Buscar clínica, bairro ou telefone" value="' + esc(f.q) + '">' +
      '<select id="kPrio" aria-label="Prioridade">' + opcoes([['A', 'Prioridade A'], ['B', 'Prioridade B'], ['C', 'Prioridade C']], f.prio, 'Todas as prioridades') + '</select>' +
      '<select id="kReg" aria-label="Região">' + opcoes(REGIOES, f.regiao, 'Todas as regiões') + '</select></div></div>' +
      '<div class="resumo">' + ALERTAS.map(function (a) {
        var k = base.filter(a[2]).length;
        return k || f.alerta === a[0] ? '<button type="button" data-al="' + a[0] + '" class="al-' + a[0] + (f.alerta === a[0] ? ' on' : '') + '">' + esc(a[1]) + ': <b>' + k + '</b></button>' : '';
      }).join('') + (f.alerta ? '<button type="button" data-al="">Ver todas</button>' : '') + '</div>' +
      '<div class="quadro">' + ETAPAS.map(function (e) {
        var lista = vis.filter(function (l) { return e[2].indexOf(l.status) >= 0; }).sort(ordemFunil);
        var max = f.mais[e[0]] || 20;
        var semData = e[0] === 'contatadas' ? lista.filter(function (l) { return !l.proximo_em; }).length : 0;
        return '<section class="col c-' + e[0] + '" data-etapa="' + e[0] + '"><header><h3>' + esc(e[1]) + '</h3><b>' + lista.length + '</b>' +
          '<p>' + esc(e[3]) + (chegaram[e[0]] != null ? '<br><span title="Chegaram até aqui ou foram além, sobre as ' + cont + ' contatadas">Chegaram: ' + chegaram[e[0]] + ' (' + pct(chegaram[e[0]]) + ')</span>'
            : e[0] === 'contatadas' ? '<br><span>' + (lista.length - semData) + ' na agenda, ' + semData + ' em reserva</span>'
            : '<br><span>' + (por.descartado || 0) + ' fora do funil</span>') + '</p></header>' +
          '<div class="col-lista">' + (lista.length ? lista.slice(0, max).map(function (l) { return cartao(l, e[2].length > 1); }).join('') : '<div class="col-vazia">Nenhuma clínica aqui.</div>') +
          (lista.length > max ? '<button type="button" class="btn claro mais" data-mais="' + e[0] + '">Mostrar mais (' + (lista.length - max) + ')</button>' : '') +
          '</div></section>';
      }).join('') + '</div>' +
      '<p class="sub fun-pe">Fora do quadro: <button type="button" data-ver="nao_contatado">' + (por.nao_contatado || 0) + ' ainda não contatadas</button> e <button type="button" data-ver="descartado">' + (por.descartado || 0) + ' descartadas</button> (parceiras, órgãos públicos, unidades da mesma rede e clínicas que fecharam as portas).</p>';

    c.querySelector('.quadro').scrollLeft = lado;
    c.querySelectorAll('.col').forEach(function (x) { x.querySelector('.col-lista').scrollTop = rolagem[x.dataset.etapa] || 0; });
    var kq = document.getElementById('kQ');
    kq.oninput = function () {
      f.q = kq.value; clearTimeout(st.funilEspera);
      st.funilEspera = setTimeout(function () { if (st.aba !== 'funil') return; funil(); var x = document.getElementById('kQ'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 200);
    };
    document.getElementById('kPrio').onchange = function (e) { f.prio = e.target.value; funil(); };
    document.getElementById('kReg').onchange = function (e) { f.regiao = e.target.value; funil(); };
    c.querySelectorAll('[data-al]').forEach(function (b) { b.onclick = function () { f.alerta = f.alerta === b.dataset.al ? '' : b.dataset.al; funil(); }; });
    c.querySelectorAll('[data-mais]').forEach(function (b) { b.onclick = function () { f.mais[b.dataset.mais] = (f.mais[b.dataset.mais] || 20) + 40; funil(); }; });
    c.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { st.filtro.status = b.dataset.ver; st.aba = 'contatos'; render(); }; });
    c.querySelectorAll('.cartao').forEach(function (k) {
      k.onclick = function (e) { if (!e.target.closest('.ct-mover')) abrirFicha(k.dataset.id); };
      k.onkeydown = function (e) { if (e.key === 'Enter' && e.target === k) abrirFicha(k.dataset.id); };
      k.ondragstart = function (e) { e.dataTransfer.setData('text/plain', k.dataset.id); e.dataTransfer.effectAllowed = 'move'; k.classList.add('indo'); };
      k.ondragend = function () { k.classList.remove('indo'); c.querySelectorAll('.col.alvo').forEach(function (x) { x.classList.remove('alvo'); }); };
    });
    c.querySelectorAll('[data-mover]').forEach(function (b) { b.onclick = function () { moverCartao(b.dataset.mover, ''); }; });
    c.querySelectorAll('.col').forEach(function (x) {
      x.ondragover = function (e) { e.preventDefault(); x.classList.add('alvo'); };
      x.ondragleave = function (e) { if (!x.contains(e.relatedTarget)) x.classList.remove('alvo'); };
      x.ondrop = function (e) {
        e.preventDefault(); x.classList.remove('alvo');
        var id = e.dataTransfer.getData('text/plain'), l = st.leads.filter(function (y) { return y.id === id; })[0];
        if (l && (etapaDe(l.status) || [])[0] !== x.dataset.etapa) moverCartao(id, x.dataset.etapa);
      };
    });
  }

  /** Muda a clínica de etapa e registra no histórico o que aconteceu. */
  function moverCartao(id, etapa, voltarParaFicha) {
    var l = st.leads.filter(function (y) { return y.id === id; })[0];
    if (!l) return;
    var destinos = STATUS.filter(function (s) { return s[0] !== 'nao_contatado' && s[0] !== l.status; });
    var alvo = ETAPAS.filter(function (e) { return e[0] === etapa; })[0];
    var sel = alvo ? alvo[2][0] : (destinos[0] || [])[0];
    if (!alvo) { // sugere a etapa seguinte
      var ordem = STATUS.map(function (s) { return s[0]; }), i = ordem.indexOf(l.status);
      if (i >= 0 && ordem[i + 1]) sel = ordem[i + 1];
    }
    if (sel === l.status) sel = destinos[0][0];
    st.aberto = null; sairCorrida();
    var camada = document.getElementById('camada');
    camada.innerHTML = '<div class="fundo"></div><aside class="ficha"><header><h2>Mover ' + esc(l.nome) + '</h2><div class="sub">Agora em: ' + esc(rotulo(STATUS, l.status)) + '</div><button class="fechar" aria-label="Fechar">×</button></header>' +
      '<section><label for="vStatus">Nova etapa</label><select id="vStatus">' + opcoes(destinos, sel) + '</select>' +
      '<div id="vNao">' + motivoHtml() + '</div>' +
      '<div id="vDescarte"><label for="vDesc">Por que descartar</label><select id="vDesc">' + opcoes([['encerrou_atividades', 'Encerrou atividades'], ['numero_errado', 'Número errado'], ['outro', 'Outro motivo (escreva abaixo)']], '', 'Escolha o motivo') + '</select></div>' +
      '<div id="vVenda"><div class="duas"><div><label for="vPlano">Plano</label><select id="vPlano">' + opcoes(FAIXAS.map(function (x) { return [x[0], x[1]]; }), '', 'Escolha') + '</select></div>' +
      '<div><label for="vCiclo">Pagamento</label><select id="vCiclo">' + opcoes([['mensal', 'Mensal'], ['anual', 'Anual']], '', 'Escolha') + '</select></div></div>' +
      '<label for="vValor">Valor da venda (R$)</label><input type="number" step="0.01" min="0" id="vValor"></div>' +
      '<div class="duas"><div><label for="vCanal">Por onde foi o contato</label><select id="vCanal">' + opcoes(CANAIS, 'ligacao') + '</select></div></div>' +
      '<label for="vNota">O que aconteceu</label><textarea id="vNota" placeholder="Com quem falou e o que combinaram"></textarea>' +
      '<div id="vProx" class="duas"><div><label for="vPasso">Próximo passo</label><input type="text" id="vPasso"></div><div><label for="vData">Quando</label><input type="date" id="vData"></div></div>' +
      '<button class="btn cheio" id="vOk">Mover</button><div class="erro" id="vErro" role="alert"></div></section></aside>';
    ligarFechar();
    var g = function (x) { return document.getElementById(x); };
    var motivo = ligarMotivo(g('vNao'));
    var ajustar = function () {
      var s = g('vStatus').value, sg = sugestao(s === 'tentando' ? 'outro' : s);
      g('vNao').hidden = s !== 'sem_interesse'; g('vDescarte').hidden = s !== 'descartado'; g('vVenda').hidden = s !== 'fechou'; g('vProx').hidden = !!FINAL[s];
      g('vPasso').value = !FINAL[s] && sg ? sg.passo : ''; g('vData').value = !FINAL[s] && sg ? sg.em : '';
    };
    g('vStatus').onchange = ajustar; ajustar();
    var preco = function () { var v = valorFaixa(g('vPlano').value, g('vCiclo').value); if (v != null && g('vCiclo').value) g('vValor').value = v; };
    g('vPlano').onchange = preco; g('vCiclo').onchange = preco;
    g('vOk').onclick = function () {
      var s = g('vStatus').value, erro = g('vErro'), b = g('vOk'), nota = g('vNota').value.trim();
      erro.textContent = '';
      var m = s === 'sem_interesse' ? motivo() : null;
      if (s === 'sem_interesse') { if (!m) { erro.textContent = 'Escolha o motivo.'; return; } nota = m.nota + (nota ? ' ' + nota : ''); }
      if (s === 'descartado' && !g('vDesc').value) { erro.textContent = 'Escolha o motivo.'; return; }
      if (s === 'descartado' && g('vDesc').value === 'outro' && !nota) { erro.textContent = 'Escreva o motivo.'; return; }
      if (s === 'fechou' && (!g('vPlano').value || !g('vCiclo').value || !g('vValor').value)) { erro.textContent = 'Preencha o plano, o pagamento e o valor.'; return; }
      if (!FINAL[s] && (!g('vPasso').value.trim() || !g('vData').value)) { erro.textContent = 'Preencha o próximo passo e a data.'; return; }
      b.disabled = true;
      var body = { canal: g('vCanal').value, resultado: s === 'tentando' ? 'outro' : s === 'descartado' ? g('vDesc').value : s, status: s, nota: nota,
        proximo_passo: g('vPasso').value.trim() || null, proximo_em: g('vData').value || null };
      if (m) { body.motivo_nao = m.motivo_nao; body.sistema_atual = m.sistema_atual; }
      // O plano e o valor entram antes: se a etapa falhar, a pessoa tenta de novo sem perder nada.
      var venda = s === 'fechou' ? api('/crm-zelus/leads/' + id, { method: 'PATCH', body: { faixa: g('vPlano').value, ciclo: g('vCiclo').value, valor: Number(g('vValor').value) } }) : Promise.resolve();
      venda.then(function () { return api('/crm-zelus/leads/' + id + '/interacoes', { method: 'POST', body: body }); })
        .then(function (r) {
          contarNaSemana(body.canal, body.resultado); atualizarLocal(r.lead); camada.innerHTML = ''; refrescarFundo();
          if (voltarParaFicha) abrirFicha(id);
          avisar(l.nome + ': agora em ' + rotulo(STATUS, s));
        })
        .catch(function (err) { b.disabled = false; erro.textContent = err.message; });
    };
  }


  // ── contatos ───────────────────────────────────────────────────────────
  function filtrados() {
    var f = st.filtro;
    var q = f.q.trim().toLowerCase();
    var qd = digitos(q);
    return st.leads.filter(function (l) {
      if (f.ids && !f.ids[l.id]) return false;
      if (f.status && l.status !== f.status) return false;
      if (f.prio && l.prioridade !== f.prio) return false;
      if (f.regiao && l.regiao !== f.regiao) return false;
      if (f.local && (l.regiao === 'capital' ? l.zona : l.cidade) !== f.local) return false;
      if (f.celular && !l.celular) return false;
      if (f.drigo === 'drigo' && !l.drigo) return false;
      if (f.drigo === 'respondeu' && !l.respondeu_whatsapp) return false;
      if (f.quem === 'meus' && !l.meu) return false;
      if (f.quem === 'pendente' && !l.resposta_pendente_em) return false;
      if (f.quem && f.quem.indexOf('p:') === 0 && l.contato_por !== f.quem.slice(2)) return false;
      if (f.res && f.res.indexOf('c:') === 0 && l.ult_canal !== f.res.slice(2)) return false;
      if (f.res && f.res.indexOf('r:') === 0 && l.ult_resultado !== f.res.slice(2)) return false;
      if (q) {
        var alvo = (l.nome + ' ' + (l.bairro || '') + ' ' + (l.cidade || '') + ' ' + (l.contato || '') + ' ' + (l.quem_decide || '')).toLowerCase();
        if (alvo.indexOf(q) < 0 && !(qd.length >= 4 && digitos(l.telefone).indexOf(qd) >= 0)) return false;
      }
      return true;
    });
  }

  function pessoasContato() {
    var s = {};
    st.leads.forEach(function (l) { if (l.contato_por && l.contato_por !== 'Drigo') s[l.contato_por] = 1; });
    return Object.keys(s).sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); });
  }

  function locais() {
    var f = st.filtro, s = {};
    st.leads.forEach(function (l) {
      if (f.regiao && l.regiao !== f.regiao) return;
      var v = l.regiao === 'capital' ? l.zona : l.cidade;
      if (v) s[v] = (s[v] || 0) + 1;
    });
    return Object.keys(s).sort().map(function (k) { return [k, k + ' (' + s[k] + ')']; });
  }

  // Registro feito pelo Drigo (WhatsApp do Zelus Vet): canal WhatsApp e sem usuário.
  function ehDrigo(i) { return !!i && i.canal === 'whatsapp' && !i.usuario; }

  function linhaHtml(l) {
    var tel = l.telefone
      ? '<a href="tel:' + esc(digitos(l.telefone)) + '" onclick="event.stopPropagation()">' + esc(l.telefone) + '</a>' +
        (l.celular && zapLink(l.telefone) ? '<a class="zap" target="_blank" rel="noopener" href="' + zapLink(l.telefone) + '" onclick="event.stopPropagation()">WhatsApp</a>' : '')
      : '<span class="sub">sem telefone</span>';
    return '<div class="linha' + (l.drigo ? ' drigo' : '') + '" data-id="' + esc(l.id) + '">' +
      '<div><span class="prio ' + esc(l.prioridade || 'C') + '">' + esc(l.prioridade || '·') + '</span></div>' +
      '<div><div class="nome">' + esc(l.nome) + (l.drigo ? ' <span class="tag-drigo">Drigo</span>' : '') + (l.respondeu_whatsapp ? ' <span class="tag-resp">Respondeu</span>' : '') + (l.resposta_pendente_em ? ' <span class="tag-nova">Resposta nova</span>' : '') + '</div><div class="sub">' + esc([l.bairro, l.regiao === 'capital' ? l.zona : l.cidade].filter(Boolean).join(' · ')) +
      (l.nota ? ' · ★ ' + esc(l.nota) + ' (' + esc(l.avaliacoes || 0) + ')' : '') + '</div></div>' +
      '<div class="tel">' + tel + '</div>' +
      '<div>' + chip(l.status) + '</div>' +
      '<div class="sub">' + (l.proximo_em ? proximo(l) + (l.proximo_passo ? ' · ' + esc(l.proximo_passo) : '') : (l.proximo_passo ? esc(l.proximo_passo) : '')) + '</div>' +
      '<div class="sub">' + (l.ultima_tentativa_em ? quando(l.ultima_tentativa_em) + ' · ' + l.tentativas + 'x' : '') + '</div>' +
      '</div>';
  }

  function contatos() {
    var f = st.filtro;
    var c = document.getElementById('conteudo');
    var lista = filtrados();
    var porStatus = {};
    st.leads.forEach(function (l) { porStatus[l.status] = (porStatus[l.status] || 0) + 1; });
    c.innerHTML =
      '<div class="filtros">' +
      '<input class="busca" type="search" id="fQ" placeholder="Buscar clínica, bairro, cidade ou telefone" value="' + esc(f.q) + '">' +
      '<select id="fPrio">' + opcoes([['A', 'Prioridade A'], ['B', 'Prioridade B'], ['C', 'Prioridade C']], f.prio, 'Todas as prioridades') + '</select>' +
      '<select id="fRegiao">' + opcoes(REGIOES, f.regiao, 'Todas as regiões') + '</select>' +
      '<select id="fLocal">' + opcoes(locais(), f.local, 'Zona ou cidade') + '</select>' +
      '<select id="fStatus">' + opcoes(STATUS, f.status, 'Todos os status') + '</select>' +
      '<select id="fQuem">' + opcoes([['meus', 'Meus contatos'], ['pendente', 'Com resposta nova']].concat(pessoasContato().map(function (p) { return ['p:' + p, 'Último contato: ' + p]; })), f.quem, 'Quem contatou: todos') + '</select>' +
      '<select id="fRes">' + opcoes(CANAIS.filter(function (x) { return x[0] !== 'outro'; }).map(function (x) { return ['c:' + x[0], 'Última tentativa: ' + (x[1] === 'WhatsApp' ? x[1] : x[1].toLowerCase())]; })
        .concat(RESULTADOS.map(function (x) { return ['r:' + x[0], 'Resultado: ' + x[1]]; })), f.res, 'Canal e resultado: todos') + '</select>' +
      '<select id="fDrigo">' + opcoes([['drigo', 'Contatadas pelo Drigo'], ['respondeu', 'Responderam no WhatsApp']], f.drigo, 'Drigo: todas') + '</select>' +
      '<label class="chk"><input type="checkbox" id="fCel"' + (f.celular ? ' checked' : '') + '> Com WhatsApp</label>' +
      '</div>' +
      (f.ids ? '<div class="so-estas"><span><b>' + esc(f.idsRotulo) + '</b></span><button type="button" class="link" id="bTodas">Ver todas as clínicas</button></div>' : '') +
      '<div class="resumo">' + STATUS.map(function (s) {
        return porStatus[s[0]] ? '<button data-st="' + s[0] + '" class="' + (f.status === s[0] ? 'on' : '') + '">' + esc(s[1]) + ': ' + porStatus[s[0]] + '</button>' : '';
      }).join('') + (function () {
        var n = st.leads.filter(function (l) { return l.respondeu_whatsapp; }).length;
        return n ? '<button id="bResp" class="resp' + (f.drigo === 'respondeu' ? ' on' : '') + '">Responderam no WhatsApp: ' + n + '</button>' : '';
      })() + '<button id="bNovo">+ Nova clínica</button></div>' +
      '<p class="contagem">' + lista.length + ' clínica(s)</p>' +
      '<div class="lista"><div class="linha cab"><div></div><div>Clínica</div><div>Telefone</div><div>Status</div><div>Próximo passo</div><div>Última tentativa</div></div>' +
      (lista.length ? lista.slice(0, st.limite).map(linhaHtml).join('') : '<div class="vazio">Nenhuma clínica com esses filtros.</div>') +
      '</div><div id="caixaMais"></div>';

    var q = document.getElementById('fQ');
    q.oninput = function () { f.q = q.value; st.limite = 100; atualizarLista(); };
    document.getElementById('fPrio').onchange = function (e) { f.prio = e.target.value; st.limite = 100; contatos(); };
    document.getElementById('fRegiao').onchange = function (e) { f.regiao = e.target.value; f.local = ''; st.limite = 100; contatos(); };
    document.getElementById('fLocal').onchange = function (e) { f.local = e.target.value; st.limite = 100; contatos(); };
    document.getElementById('fStatus').onchange = function (e) { f.status = e.target.value; st.limite = 100; contatos(); };
    document.getElementById('fCel').onchange = function (e) { f.celular = e.target.checked; st.limite = 100; contatos(); };
    document.getElementById('fDrigo').onchange = function (e) { f.drigo = e.target.value; st.limite = 100; contatos(); };
    document.getElementById('fQuem').onchange = function (e) { f.quem = e.target.value; st.limite = 100; contatos(); };
    document.getElementById('fRes').onchange = function (e) { f.res = e.target.value; st.limite = 100; contatos(); };
    var bTodas = document.getElementById('bTodas');
    if (bTodas) bTodas.onclick = function () { f.ids = null; st.limite = 100; contatos(); };
    var bResp = document.getElementById('bResp');
    if (bResp) bResp.onclick = function () { f.drigo = f.drigo === 'respondeu' ? '' : 'respondeu'; st.limite = 100; contatos(); };
    c.querySelectorAll('[data-st]').forEach(function (b) { b.onclick = function () { f.status = f.status === b.dataset.st ? '' : b.dataset.st; contatos(); }; });
    document.getElementById('bNovo').onclick = novaClinica;
    botaoMais(lista);
    ligarLinhas(c);
  }

  function atualizarLista() {
    var lista = filtrados();
    var c = document.getElementById('conteudo');
    c.querySelector('.contagem').textContent = lista.length + ' clínica(s)';
    var box = c.querySelector('.lista');
    box.innerHTML = '<div class="linha cab"><div></div><div>Clínica</div><div>Telefone</div><div>Status</div><div>Próximo passo</div><div>Última tentativa</div></div>' +
      (lista.length ? lista.slice(0, st.limite).map(linhaHtml).join('') : '<div class="vazio">Nenhuma clínica com esses filtros.</div>');
    botaoMais(lista);
    ligarLinhas(c);
  }

  // Acompanha a busca: sempre diz quantas clínicas ainda não aparecem.
  function botaoMais(lista) {
    var caixa = document.getElementById('caixaMais');
    if (!caixa) return;
    var resto = lista.length - st.limite;
    caixa.innerHTML = resto > 0 ? '<button type="button" class="btn claro mais" id="bMais">Mostrar mais (' + resto + ')</button>' : '';
    if (resto > 0) document.getElementById('bMais').onclick = function () { st.limite += 200; atualizarLista(); };
  }

  function ligarLinhas(c) {
    c.querySelectorAll('.linha[data-id]').forEach(function (r) { r.onclick = function () { abrirFicha(r.dataset.id); }; });
  }

  // ── retornos ───────────────────────────────────────────────────────────
  // Materiais para mandar às clínicas (arquivos em crmzelus/materiais).
  var MATERIAIS = [
    {
      titulo: 'Apresentação Vet Friday',
      desc: 'Zelus Vet com a oferta do Vet Friday na capa: 12 meses pelo preço de 8, faixas e preços, como aproveitar, escriba de IA, exames, app do tutor e a conta do tempo devolvido. 11 páginas em PDF.',
      quando: 'Mande depois da ligação ou da demonstração, junto com a mensagem de WhatsApp ou o e-mail.',
      arquivo: 'materiais/Zelus-Vet-Vet-Friday.pdf',
      capa: 'materiais/vet-friday-capa.png',
      link: 'https://finderlab.com.br/materiais/Zelus-Vet-Vet-Friday.pdf',   // o link que vai para a clínica não fica no endereço do CRM
      ate: '2026-12-31',
    },
  ];
  function materiais() {
    var c = document.getElementById('conteudo');
    var lista = MATERIAIS.filter(function (m) { return !m.ate || hoje() <= m.ate; });
    c.innerHTML = '<div class="materiais"><h2>Materiais</h2><p class="sub">Para mandar às clínicas. "Copiar link" copia o endereço do PDF para colar no WhatsApp ou no e-mail.</p>' +
      (lista.length ? lista.map(function (m, i) {
        var url = m.link || new URL(m.arquivo, location.href).href;
        return '<div class="material"><a class="mat-capa" href="' + esc(m.arquivo) + '" target="_blank" rel="noopener"><img src="' + esc(m.capa) + '" alt=""></a>' +
          '<div class="mat-txt"><h3>' + esc(m.titulo) + '</h3><p>' + esc(m.desc) + '</p><p class="sub"><b>Quando usar:</b> ' + esc(m.quando) + '</p>' +
          '<div class="mat-acoes"><a class="btn" href="' + esc(m.arquivo) + '" target="_blank" rel="noopener">Abrir</a>' +
          '<a class="btn claro" href="' + esc(m.arquivo) + '" download>Baixar PDF</a>' +
          '<button type="button" class="btn cyan" data-link="' + esc(url) + '" data-i="' + i + '">Copiar link</button></div></div></div>';
      }).join('') : '<p class="sub">Nenhum material disponível no momento.</p>') + '</div>';
    c.querySelectorAll('[data-link]').forEach(function (b) {
      b.onclick = function () {
        (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.link) : Promise.reject())
          .then(function () { b.textContent = 'Link copiado!'; setTimeout(function () { b.textContent = 'Copiar link'; }, 1800); })
          .catch(function () { prompt('Copie o link:', b.dataset.link); });
      };
    });
  }

  // Manual da prospecção (manual.html): roteiro, objeções, mensagens e uso do CRM.
  function manual() {
    var c = document.getElementById('conteudo');
    c.innerHTML = '<div class="carregando">Abrindo o manual…</div>';
    fetch('manual.html?v=' + Date.now())
      .then(function (r) { if (!r.ok) throw new Error('Não foi possível abrir o manual.'); return r.text(); })
      .then(function (html) {
        if (st.aba !== 'manual') return;
        c.innerHTML = html;
        c.querySelectorAll('.m-indice a').forEach(function (a) {
          a.onclick = function (e) { e.preventDefault(); var alvo = c.querySelector(a.getAttribute('href')); if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        });
        var imp = c.querySelector('[data-imprimir]');
        if (imp) imp.onclick = function () { window.print(); };
        c.querySelectorAll('[data-copiar]').forEach(function (el) {
          var texto = el.innerText.trim();
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'm-copiar'; b.textContent = 'Copiar';
          b.onclick = function () {
            (navigator.clipboard ? navigator.clipboard.writeText(texto) : Promise.reject())
              .then(function () { b.textContent = 'Copiado!'; setTimeout(function () { b.textContent = 'Copiar'; }, 1800); })
              .catch(function () { b.textContent = 'Selecione e copie'; });
          };
          el.appendChild(b);
        });
      })
      .catch(function (err) { c.innerHTML = '<div class="carregando">' + esc(err.message) + '</div>'; });
  }

  // Filtro por quem fez o último contato (Drigo, Tatiana, Rodrigo…), igual nas abas Hoje e Respostas.
  // A escolha vale para as duas e fica salva no navegador.
  function filtroPessoas(lista, leadDe) {
    var quem = function (x) { return leadDe(x).contato_por || 'Sem registro'; };
    var cont = {};
    lista.forEach(function (x) { var q = quem(x); cont[q] = (cont[q] || 0) + 1; });
    var pessoas = Object.keys(cont).sort(function (a, b) {
      var pa = a === 'Drigo' ? 0 : a === 'Sem registro' ? 2 : 1, pb = b === 'Drigo' ? 0 : b === 'Sem registro' ? 2 : 1;
      return pa - pb || a.localeCompare(b, 'pt-BR');
    });
    var atual = st.filaPor && cont[st.filaPor] ? st.filaPor : '';
    var pilula = function (val, rot, n) {
      return '<button type="button" data-fpor="' + esc(val) + '" class="' + (atual === val ? 'on' : '') + (val === 'Drigo' ? ' drigo' : '') + '">' + esc(rot) + ' <span class="n">' + n + '</span></button>';
    };
    return {
      lista: atual ? lista.filter(function (x) { return quem(x) === atual; }) : lista,
      html: '<div class="ret-por">' + pilula('', 'Todos', lista.length) + pessoas.map(function (p) { return pilula(p, p, cont[p]); }).join('') + '</div>',
    };
  }
  function ligarFiltroPessoas(c, redesenhar) {
    c.querySelectorAll('[data-fpor]').forEach(function (b) {
      b.onclick = function () { st.filaPor = b.dataset.fpor; localStorage.setItem('crmzelus_fila_por', st.filaPor); redesenhar(); };
    });
  }

  // ── demonstrações da agenda ────────────────────────────────────────────
  // Quem marca pelo site, pelo Drigo ou pelo link da agenda chega aqui sozinho (o servidor do Drigo lê a agenda).
  var ORIGEM_DEMO = { site: 'marcada pelo site', drigo: 'marcada pelo Drigo', agenda: 'marcada pela agenda' };
  var COMO_FOI = [['vai_testar', 'Vai testar'], ['quer_proposta', 'Quer proposta'], ['vai_pensar', 'Vai pensar'], ['nao_apareceu', 'Não apareceu'], ['nao_quer', 'Não quer']];
  function leadDe(d) { return d.lead_id ? st.leads.filter(function (l) { return l.id === d.lead_id; })[0] || null : null; }
  function diaDe(iso) { return new Date(new Date(iso).getTime() - 3 * 3600000).toISOString().slice(0, 10); }
  function horaDe(iso) { var h = new Date(new Date(iso).getTime() - 3 * 3600000).toISOString().slice(11, 16).split(':'); return Number(h[0]) + 'h' + (h[1] === '00' ? '' : h[1]); }
  function demoAcabou(d) { return Date.now() >= (d.fim ? Date.parse(d.fim) : Date.parse(d.inicio) + 30 * 60000); }
  function demosVisiveis() {
    return st.demos.filter(function (d) { var l = leadDe(d); return !(l && ENCERRADO[l.status] && demoAcabou(d)); });
  }
  /** A próxima demonstração da clínica (ou a que está acontecendo). */
  function demoDoLead(l) { return st.demos.filter(function (d) { return d.lead_id === l.id && !demoAcabou(d); })[0] || null; }
  function diaDaDemo(iso) {
    var dia = diaDe(iso), n = diasEntre(hoje(), dia);
    var sem = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][new Date(dia + 'T12:00:00Z').getUTCDay()];
    return n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : n === -1 ? 'Ontem' : sem + ', ' + dataBr(dia);
  }
  /** " de hoje, às 15h", para a mensagem de confirmação. */
  function quandoDaDemo(d) {
    if (!d) return '';
    var n = diasEntre(hoje(), diaDe(d.inicio));
    return (n === 0 ? ' de hoje' : n === 1 ? ' de amanhã' : ' do dia ' + dataBr(diaDe(d.inicio))) + ', às ' + horaDe(d.inicio);
  }
  function linkDaChamada(d) { return /^https:\/\//i.test(d.link || '') ? d.link : ''; }
  function comoFoiHtml(alvo) {
    return '<div class="como-foi" data-alvo="' + esc(alvo) + '"><div class="canais" role="group" aria-label="Como foi a demonstração?">' +
      COMO_FOI.map(function (c) { return '<button type="button" data-foi="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="cf-nao" hidden>' + motivoHtml() + '<button type="button" class="btn" data-foi-nao>Salvar</button></div><div class="erro" role="alert"></div></div>';
  }
  function demoHtml(d) {
    var l = leadDe(d), nome = l ? l.quem_decide || d.nome || l.contato : d.nome;
    var quandoTxt = '<b>' + diaDaDemo(d.inicio) + ', às ' + horaDe(d.inicio) + '</b>';
    var marcada = ORIGEM_DEMO[d.origem] ? ' · ' + ORIGEM_DEMO[d.origem] + (d.marcada_em ? ' em ' + dataBr(diaDe(d.marcada_em)) : '') : '';
    if (!l) {
      return '<div class="fila-item g-agenda sem-ficha" data-demo="' + esc(d.id) + '"><div class="fi-txt"><div class="nome">' + esc([d.nome, d.clinica].filter(Boolean).join(', ') || 'Reserva da agenda') + ' <span class="selo sem">Sem ficha no CRM</span></div>' +
        '<div class="fi-motivo">' + quandoTxt + marcada + '</div><div class="sub">Não achamos o telefone, o e-mail nem o nome no CRM.' + (d.telefone ? ' WhatsApp: ' + esc(telBonito(d.telefone)) : '') + '</div></div>' +
        '<div class="fi-acoes">' + (linkDaChamada(d) && !demoAcabou(d) && diaDe(d.inicio) === hoje() ? '<a class="btn cyan" target="_blank" rel="noopener" href="' + esc(linkDaChamada(d)) + '">Entrar na chamada</a>' : '') +
        '<button type="button" class="btn" data-criar>Criar ficha</button><button type="button" class="btn claro" data-ligar-ficha>Ligar a uma ficha</button></div>' +
        '<div class="demo-extra" data-extra hidden></div><button type="button" class="link demo-fora" data-ignorar>Não é clínica: tirar daqui</button></div>';
    }
    var hj = diaDe(d.inicio) === hoje(), num = zapNumero(l);
    var conf = d.confirmada_em ? 'confirmada' : d.confirmacao_enviada_em ? 'confirmação enviada, esperando resposta' : 'falta confirmar';
    return '<div class="fila-item g-agenda" data-id="' + esc(l.id) + '" data-demo="' + esc(d.id) + '"><div class="fi-txt"><div class="nome">' + esc(l.nome) + ' ' + chip(l.status) + '</div>' +
      '<div class="fi-motivo">' + quandoTxt + (nome ? ' com ' + esc(comArtigo(nome)).replace(esc(nome), function (n) { return '<b>' + n + '</b>'; }) : '') + marcada + ' · ' + conf + '</div>' +
      '<div class="sub">' + esc([l.bairro, l.regiao === 'capital' ? l.zona : l.cidade].filter(Boolean).join(' · ')) + '</div></div>' +
      '<div class="fi-acoes">' +
      (hj && linkDaChamada(d) ? '<a class="btn cyan" target="_blank" rel="noopener" href="' + esc(linkDaChamada(d)) + '" onclick="event.stopPropagation()">Entrar na chamada</a>' : '') +
      (!d.confirmada_em && !d.confirmacao_enviada_em && num ? '<a class="btn ' + (hj && linkDaChamada(d) ? 'claro' : 'cyan') + '" target="_blank" rel="noopener" data-zapdemo href="' + esc(zapComTexto(num, zapModelo('demo', l).texto)) + '">Confirmar pelo WhatsApp</a>' : '') +
      (!d.confirmada_em && (d.confirmacao_enviada_em || !num) ? '<button type="button" class="btn claro" data-confirmou>Já confirmou</button>' : '') +
      '<button type="button" class="btn claro">Abrir</button></div>' +
      '<div class="fi-confirma" hidden>Mandou a mensagem? <button type="button" class="btn cheio" data-regdemo>Sim, registrar</button><button type="button" class="btn claro" data-naodemo>Não mandei</button><span class="erro"></span></div></div>';
  }
  function demosHtml() {
    var todas = demosVisiveis(), pend = todas.filter(function (d) { return demoAcabou(d) && leadDe(d); }), resto = todas.filter(function (d) { return pend.indexOf(d) < 0; });
    return (resto.length ? '<h3 class="fila-grupo">Demonstrações <span class="sub">(' + resto.length + ')</span></h3>' +
      '<p class="sub fila-exp">Quem marca pelo site ou pelo Drigo entra aqui sozinho, já com o dia, a hora e a ficha na etapa certa. Se remarcar ou cancelar, muda aqui também.</p><div class="fila">' + resto.map(demoHtml).join('') + '</div>' : '') +
      pend.map(function (d) {
        var l = leadDe(d);
        return '<div class="card foi"><h3>Como foi a demonstração? <button type="button" class="link" data-abrir="' + esc(l.id) + '">' + esc(l.nome) + '</button> <span class="sub">' + diaDaDemo(d.inicio).toLowerCase() + ', às ' + horaDe(d.inicio) + '</span></h3>' +
          '<p class="sub">Fica aqui até você responder.</p>' + comoFoiHtml('demonstracoes/' + d.id + '/resultado') + '</div>';
      }).join('');
  }
  function recarregarDemos() { return api('/crm-zelus/demonstracoes').then(function (r) { st.demos = r || []; }).catch(function () {}); }
  function ligarComoFoi(c) {
    c.querySelectorAll('.como-foi').forEach(function (k) {
      var erro = k.querySelector('.erro'), nao = k.querySelector('.cf-nao'), bts = k.querySelectorAll('button');
      var motivo = ligarMotivo(nao);
      var mandar = function (resultado, extra) {
        st.faltou = resultado === 'nao_apareceu' ? st.demos.filter(function (d) { return k.dataset.alvo === 'demonstracoes/' + d.id + '/resultado'; })[0] || null : null;
        var body = { resultado: resultado }; for (var x in extra || {}) body[x] = extra[x];
        bts.forEach(function (b) { b.disabled = true; }); erro.textContent = '';
        api('/crm-zelus/' + k.dataset.alvo, { method: 'POST', body: body }).then(function (r) {
          atualizarLocal(r.lead); contarNaSemana('outro', resultado === 'nao_apareceu' ? 'nao_atendeu' : 'conversou');
          return recarregarDemos().then(function () {
            refrescarFundo();
            avisar(r.lead.nome + ': ' + (r.lead.proximo_passo ? r.lead.proximo_passo + ', ' + dataBr(r.lead.proximo_em) : 'agora em Sem interesse'));
            if (resultado === 'nao_apareceu') abrirFicha(r.lead.id, 'remarcar');
          });
        }).catch(function (err) { bts.forEach(function (b) { b.disabled = false; }); erro.textContent = err.message; });
      };
      k.onclick = function (e) { e.stopPropagation(); };
      k.querySelectorAll('[data-foi]').forEach(function (b) {
        b.onclick = function () {
          k.querySelectorAll('[data-foi]').forEach(function (x) { x.classList.toggle('on', x === b); });
          nao.hidden = b.dataset.foi !== 'nao_quer';
          if (nao.hidden) mandar(b.dataset.foi);
        };
      });
      k.querySelector('[data-foi-nao]').onclick = function () {
        var m = motivo();
        if (!m) { erro.textContent = 'Escolha o motivo.'; return; }
        mandar('nao_quer', { motivo_nao: m.motivo_nao, sistema_atual: m.sistema_atual, nota: m.nota });
      };
    });
  }
  function ligarDemos(c) {
    c.querySelectorAll('[data-demo]').forEach(function (k) {
      var d = st.demos.filter(function (x) { return x.id === k.dataset.demo; })[0], l = d && leadDe(d);
      if (!d) return;
      var q = function (x) { return k.querySelector(x); };
      var post = function (caminho, body, b) {
        if (b) b.disabled = true;
        return api('/crm-zelus/demonstracoes/' + d.id + '/' + caminho, { method: 'POST', body: body || {} }).catch(function (err) { if (b) b.disabled = false; avisar(err.message); throw err; });
      };
      var entrou = function (r) { atualizarLocal(r.lead); recarregarDemos().then(function () { refrescarFundo(); abrirFicha(r.lead.id); }); };
      if (q('[data-zapdemo]')) q('[data-zapdemo]').onclick = function (e) { e.stopPropagation(); q('.fi-confirma').hidden = false; };
      if (q('[data-naodemo]')) q('[data-naodemo]').onclick = function () { q('.fi-confirma').hidden = true; };
      if (q('[data-regdemo]')) q('[data-regdemo]').onclick = function (e) {
        var b = e.target; b.disabled = true;
        registrarEnvioZap(l, zapModelo('demo', l).texto, 'Fazer a demonstração').then(function (r) { atualizarLocal(r.lead); refrescarFundo(); })
          .catch(function (err) { b.disabled = false; q('.fi-confirma .erro').textContent = err.message; });
      };
      if (q('[data-confirmou]')) q('[data-confirmou]').onclick = function (e) {
        e.stopPropagation();
        post('confirmacao', { estado: 'confirmada' }, e.target).then(function () { d.confirmada_em = new Date().toISOString(); refrescarFundo(); }).catch(function () {});
      };
      if (q('[data-ignorar]')) q('[data-ignorar]').onclick = function (e) {
        if (!confirm('Tirar esta reserva do CRM? Ela continua na sua agenda.')) return;
        post('ignorar', null, e.target).then(recarregarDemos).then(refrescarFundo).catch(function () {});
      };
      var extra = q('[data-extra]');
      if (q('[data-criar]')) q('[data-criar]').onclick = function () {
        extra.hidden = false;
        extra.innerHTML = '<label for="dxNome">Nome da clínica</label><div class="demo-linha"><input type="text" id="dxNome" maxlength="200" value="' + esc(d.clinica || d.nome || '') + '"><button type="button" class="btn">Criar</button></div>';
        extra.querySelector('input').focus();
        extra.querySelector('button').onclick = function (e) {
          var n = extra.querySelector('input').value.trim();
          if (n.length < 2) { avisar('Escreva o nome da clínica.'); return; }
          post('ficha', { nome: n }, e.target).then(entrou).catch(function () {});
        };
      };
      if (q('[data-ligar-ficha]')) q('[data-ligar-ficha]').onclick = function () {
        extra.hidden = false;
        extra.innerHTML = '<label for="dxBusca">Buscar a ficha</label><input type="search" id="dxBusca" placeholder="Nome da clínica, contato ou telefone"><div class="demo-achadas"></div>';
        var campo = extra.querySelector('input'), caixa = extra.querySelector('.demo-achadas');
        var buscar = function () {
          var t = campo.value.trim().toLowerCase(), td = digitos(t);
          var achadas = t.length < 2 ? [] : st.leads.filter(function (x) { return (x.nome + ' ' + (x.contato || '') + ' ' + (x.quem_decide || '')).toLowerCase().indexOf(t) >= 0 || (td.length >= 4 && digitos(x.telefone).indexOf(td) >= 0); }).slice(0, 6);
          caixa.innerHTML = achadas.map(function (x) { return '<button type="button" class="btn claro" data-esta="' + esc(x.id) + '">' + esc(x.nome) + ' <span class="sub">' + esc([x.bairro, x.cidade].filter(Boolean).join(' · ')) + '</span></button>'; }).join('') || (t.length < 2 ? '' : '<p class="sub">Nenhuma ficha com esse nome.</p>');
          caixa.querySelectorAll('[data-esta]').forEach(function (b) { b.onclick = function () { post('ligar', { lead_id: b.dataset.esta }, b).then(entrou).catch(function () {}); }; });
        };
        campo.oninput = buscar; campo.focus();
      };
    });
  }

  // ── motivo do "não": um toque, e o painel conta sozinho ────────────────
  var MOTIVOS = [['outro_sistema', 'Já usa outro sistema'], ['momento', 'Não é o momento'], ['caro', 'Achou caro'], ['papel', 'Papel ou planilha'], ['outro', 'Outro']];
  function motivoHtml() {
    return '<div class="perg">Por que não?</div><div class="canais motivos" role="group" aria-label="Por que não?">' +
      MOTIVOS.map(function (m) { return '<button type="button" data-motivo="' + m[0] + '" aria-pressed="false">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<div class="qual" hidden><label>Qual sistema? (se disserem)<input type="text" maxlength="80" placeholder="Nome do sistema"></label></div>';
  }
  /** Liga os botões e devolve uma função que diz o que foi escolhido (null = nada ainda). */
  function ligarMotivo(caixa) {
    var escolhido = '', bts = caixa.querySelectorAll('[data-motivo]'), qual = caixa.querySelector('.qual'), campo = qual.querySelector('input');
    bts.forEach(function (b) {
      b.onclick = function () {
        escolhido = b.dataset.motivo;
        bts.forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
        qual.hidden = escolhido !== 'outro_sistema';
      };
    });
    return function () {
      if (!escolhido) return null;
      var sis = escolhido === 'outro_sistema' ? campo.value.trim() : '';
      return { motivo_nao: escolhido, sistema_atual: sis || undefined, nota: 'Motivo: ' + rotulo(MOTIVOS, escolhido).toLowerCase() + (sis ? ' (' + sis + ')' : '') + '.' };
    };
  }

  // ── retomar quem ficou parado ──────────────────────────────────────────
  // Contatadas sem data nenhuma. O CRM escolhe poucas por dia, e a lista do dia não muda sozinha.
  function parados() {
    var h = hoje();
    return st.leads.filter(function (l) {
      return l.status === 'tentando' && !l.proximo_em && !l.resposta_pendente_em && !l.prometido_canal && l.telefone && (!l.descansar_ate || l.descansar_ate <= h);
    }).sort(function (a, b) {
      return (b.respondeu_whatsapp ? 1 : 0) - (a.respondeu_whatsapp ? 1 : 0) || ordemPrio(a) - ordemPrio(b) || (a.tentativas || 0) - (b.tentativas || 0) || (b.avaliacoes || 0) - (a.avaliacoes || 0);
    });
  }
  function retomarHoje() {
    var todos = parados(), g = {};
    try { g = JSON.parse(localStorage.getItem('crmzelus_retomar') || '{}'); } catch (e) { g = {}; }
    if (g.dia !== hoje() || !Array.isArray(g.ids)) g = { dia: hoje(), ids: [] };
    todos.forEach(function (l) { if (g.ids.length < st.porRetomar && g.ids.indexOf(l.id) < 0) g.ids.push(l.id); });
    localStorage.setItem('crmzelus_retomar', JSON.stringify(g));
    var doDia = g.ids.slice(0, st.porRetomar);
    return { total: todos.length, lista: todos.filter(function (l) { return doDia.indexOf(l.id) >= 0; }) };
  }
  function maisDias(dia, n) { return new Date(Date.parse(dia + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
  function motivoParado(l) {
    var n = l.tentativas || 0;
    return n >= 4 ? n + ' tentativas sem resposta.'
      : l.respondeu_whatsapp ? 'Já respondeu uma vez.'
      : l.ult_resultado === 'nao_atendeu' || l.ult_resultado === 'caixa_postal' ? 'Não atendeu na última ligação.'
      : !l.ult_canal && l.drigo ? 'Só recebeu mensagem, nunca uma ligação.'
      : l.ult_canal === 'whatsapp' || l.ult_canal === 'email' ? 'A última tentativa foi por mensagem.' : 'Ficou sem próximo passo.';
  }
  function retomarHtml() {
    var r = retomarHoje();
    if (!r.total) return '';
    return '<div class="ret-topo"><h3 class="fila-grupo">Retomar quem ficou parado <span class="sub">(' + r.lista.length + ' de ' + r.total + ')</span></h3>' +
      '<label class="ret-n">Quantas por dia <select id="sRet">' + opcoes(['5', '10', '15', '20'].map(function (n) { return [n, n]; }), String(st.porRetomar)) + '</select></label></div>' +
      '<p class="sub fila-exp">O CRM escolhe por você: primeiro quem já respondeu alguma vez, depois por prioridade.</p>' +
      (r.lista.length ? '<div class="fila">' + r.lista.map(function (l) {
        var cansada = (l.tentativas || 0) >= 4, n = l.tentativas || 0;
        var ligar = '<a class="btn claro" href="tel:' + esc(digitos(l.telefone)) + '" onclick="event.stopPropagation()">Ligar</a>';
        return '<div class="fila-item g-' + (cansada ? 'cansada' : 'tentativa') + '" data-id="' + esc(l.id) + '"><div class="fi-txt"><div class="nome">' + esc(l.nome) + ' ' + chip(l.status) + '</div>' +
          '<div class="fi-motivo"><b>' + motivoParado(l) + '</b>' + (l.ultima_tentativa_em ? ' Último contato em ' + dataBr(diaDe(l.ultima_tentativa_em)) : '') + '</div>' +
          '<div class="sub">' + esc([l.bairro, l.cidade, l.prioridade ? 'prioridade ' + l.prioridade : '', n + (n === 1 ? ' tentativa' : ' tentativas')].filter(Boolean).join(' · ')) + '</div></div>' +
          '<div class="fi-acoes">' + (cansada
            ? '<button type="button" class="btn" data-descansar="60">Descansar 60 dias</button><button type="button" class="btn claro">Tentar de novo</button>'
            : ligar + '<button type="button" class="btn claro" data-descansar="7">Agora não</button><button type="button" class="btn claro">Abrir</button>') + '</div></div>';
      }).join('') + '</div>' : '<p class="sub">As de hoje já foram. Amanhã aparecem outras.</p>') +
      '<p class="sub ret-pe"><b>Agora não</b> joga para a semana que vem. <b>Descansar 60 dias</b> tira da sua frente e traz de volta sozinho na data.</p>';
  }
  function ligarRetomar(c) {
    var s = document.getElementById('sRet');
    if (s) s.onchange = function () { st.porRetomar = Number(s.value); localStorage.setItem('crmzelus_retomar_n', s.value); filaHoje(); };
    c.querySelectorAll('[data-descansar]').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var id = b.closest('[data-id]').dataset.id, ate = maisDias(hoje(), Number(b.dataset.descansar));
        b.disabled = true;
        api('/crm-zelus/leads/' + id, { method: 'PATCH', body: { descansar_ate: ate } })
          .then(function (lead) { atualizarLocal(lead); refrescarFundo(); avisar(lead.nome + ': volta em ' + dataBr(ate)); })
          .catch(function (err) { b.disabled = false; avisar(err.message); });
      };
    });
  }

  // Aba Hoje: a fila do dia em ordem de prioridade (o mesmo do e-mail das 9h).
  function filaHoje() {
    var c = document.getElementById('conteudo');
    var todos = montarFila();
    var fp = filtroPessoas(todos, function (i) { return i.l; });
    var dia = filaDoDia(fp.lista), itens = dia.lista;
    var sm = st.semana;
    var canais = sm && sm.por_canal ? Object.keys(sm.por_canal).map(function (k) { return rotulo(CANAIS, k).toLowerCase().replace('whatsapp', 'WhatsApp') + ' ' + sm.por_canal[k]; }).join(', ') : '';
    var item = function (i) {
      var l = i.l, zap = zapLink(zapNumero(l));
      var prom = i.grupo === 'prometido', demoHoje = i.grupo === 'demo' && /^(fazer a demonstração|demonstração às)/i.test(l.proximo_passo || 'Fazer a demonstração');
      var motivo = prom ? (l.prometido_canal === 'email' ? 'E-mail' : 'WhatsApp') + (l.quem_decide ? ' para ' + comArtigo(l.quem_decide) : '') + ' · prometido ' + diaPrometido(l) + (l.prometido_com ? ', na conversa com ' + comArtigo(l.prometido_com) : '')
        : i.grupo === 'resposta' ? 'Respondeu por ' + (l.resposta_canal === 'email' ? 'e-mail' : 'WhatsApp') + ' · ' + quando(l.resposta_pendente_em)
        : (l.proximo_passo || GRUPOS_FILA.filter(function (g) { return g[0] === i.grupo; })[0][2]);
      return '<div class="fila-item g-' + i.grupo + '" data-id="' + esc(l.id) + '">' +
        '<div class="fi-txt"><div class="nome">' + esc(l.nome) + ' ' + chip(l.status) + (i.grupo === 'tentativa' ? '' : selo(l)) + '</div>' +
        '<div class="fi-motivo">' + (l.quem_decide ? esc(motivo).replace(esc(l.quem_decide), function (n) { return '<b>' + n + '</b>'; }) : esc(motivo)) + (i.atraso ? ' <span class="atrasado">· atrasado ' + i.atraso + (i.atraso > 1 ? ' dias' : ' dia') + '</span>' : '') + '</div>' +
        (l.resposta_pendente_em && l.resposta_trecho ? '<div class="resp-trecho">“' + esc(l.resposta_trecho) + '”</div>' : '') +
        '<div class="sub">' + esc([l.bairro, l.regiao === 'capital' ? l.zona : l.cidade].concat(l.contato_por ? ['último contato: ' + l.contato_por] : []).filter(Boolean).join(' · ')) + '</div></div>' +
        '<div class="fi-acoes">' +
        (prom ? '<button type="button" class="btn cyan" data-mandar="' + esc(l.id) + '">Mandar agora</button><button type="button" class="btn claro">Abrir</button></div></div>' :
        (l.telefone ? '<a class="btn claro" href="tel:' + esc(digitos(l.telefone)) + '" onclick="event.stopPropagation()">Ligar</a>' : '') +
        (zap ? (i.grupo === 'resposta'
          ? '<a class="btn cyan" target="_blank" rel="noopener" href="' + zap + '" onclick="event.stopPropagation()">WhatsApp</a>'
          : '<a class="btn cyan" target="_blank" rel="noopener" data-zap="' + esc(l.id) + '" href="' + esc(zapComTexto(zapNumero(l), zapModelo(zapChave(l), l).texto)) + '" title="Abre o WhatsApp com a mensagem pronta">WhatsApp com mensagem</a>') : '') +
        '<button type="button" class="btn cheio">Abrir</button></div>' +
        '<div class="fi-confirma" hidden data-conf="' + esc(l.id) + '">Mandou a mensagem? ' +
        '<button type="button" class="btn cheio" data-regzap="' + esc(l.id) + '">Sim, registrar</button>' +
        '<button type="button" class="btn claro" data-naozap="' + esc(l.id) + '">Não mandei</button><span class="erro"></span></div>' +
        (demoHoje ? '<div class="foi-linha"><span><b>Já fez?</b> Como foi a demonstração?</span>' + comoFoiHtml('leads/' + l.id + '/demonstracao') + '</div>' : '') + '</div>');
    };
    c.innerHTML = '<div class="hoje-topo"><h2 class="titulo-aba">Hoje</h2>' +
      (itens.length ? '<button type="button" class="btn" id="bCorrida">Começar a fila (' + itens.length + ')</button>' : '') + '</div>' +
      '<p class="sub" style="margin:0 0 12px">O que fazer agora, do mais importante para o menos. Ao registrar a tentativa com o próximo passo, o contato sai daqui. "Começar a fila" abre um contato atrás do outro.</p>' +
      (sm ? '<div class="semana"><b>Sua semana:</b> ' + sm.tentativas + ' tentativa' + (sm.tentativas === 1 ? '' : 's') + (canais ? ' (' + esc(canais) + ')' : '') + ' · ' + sm.conversas + ' com conversa</div>' : '') +
      '<div class="meta"><label for="sMeta">Ligações novas por dia</label><select id="sMeta">' + opcoes(['5', '10', '15', '20', '30'].map(function (n) { return [n, n]; }), String(st.meta)) + '</select>' +
      '<span class="sub">Hoje: ' + feitasHoje() + ' de ' + st.meta + '. Quem já conversou aparece sempre, fora dessa conta.</span></div>' +
      demosHtml() + fp.html +
      (itens.length ? GRUPOS_FILA.map(function (g) {
        var lista = itens.filter(function (i) { return i.grupo === g[0]; });
        if (!lista.length) return '';
        return '<h3 class="fila-grupo fg-' + g[0] + '">' + esc(g[1]) + ' <span class="sub">(' + lista.length + ')</span></h3>' +
          (g[0] === 'prometido' ? '<p class="sub fila-exp">Só sai daqui quando você mandar e registrar, ou marcar que não vai mandar.</p>' : '') + '<div class="fila">' + lista.map(item).join('') + '</div>';
      }).join('') : '<div class="vazio">Nada pendente para hoje. Bom trabalho!</div>') +
      (dia.sobra ? '<button type="button" class="btn claro mais" id="bSobra">Mostrar mais ' + dia.sobra + ' que passam da meta de hoje</button>' : '') + retomarHtml();
    ligarDemos(c); ligarComoFoi(c); ligarRetomar(c);
    c.querySelectorAll('.foi [data-abrir]').forEach(function (b) { b.onclick = function () { abrirFicha(b.dataset.abrir); }; });
    ligarFiltroPessoas(c, filaHoje);
    document.getElementById('sMeta').onchange = function (e) { st.meta = Number(e.target.value); localStorage.setItem('crmzelus_meta', e.target.value); filaHoje(); refrescarFundo(); };
    var bSobra = document.getElementById('bSobra');
    if (bSobra) bSobra.onclick = function () { st.filaToda = true; filaHoje(); };
    c.querySelectorAll('.fila-item[data-id]').forEach(function (r) {
      r.onclick = function (e) { if (e.target.closest('.fi-confirma, .foi-linha')) return; abrirFicha(r.dataset.id); };
    });
    c.querySelectorAll('[data-mandar]').forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); abrirFicha(b.dataset.mandar, true); };
    });
    var bc = document.getElementById('bCorrida');
    if (bc) bc.onclick = function () { comecarCorrida(itens.map(function (i) { return i.l.id; })); };
    var porId = {};
    itens.forEach(function (i) { porId[i.l.id] = i.l; });
    c.querySelectorAll('[data-zap]').forEach(function (a) {
      a.onclick = function (e) {
        e.stopPropagation();
        var conf = c.querySelector('[data-conf="' + a.dataset.zap + '"]');
        if (conf) conf.hidden = false;
      };
    });
    c.querySelectorAll('[data-naozap]').forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); b.parentNode.hidden = true; };
    });
    c.querySelectorAll('[data-regzap]').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var l = porId[b.dataset.regzap]; if (!l) return;
        var m = zapModelo(zapChave(l), l);
        b.disabled = true;
        registrarEnvioZap(l, m.texto, m.passo)
          .then(function (r) { atualizarLocal(r.lead); refrescarFundo(); })
          .catch(function (err) { b.disabled = false; b.parentNode.querySelector('.erro').textContent = err.message; });
      };
    });
  }

  // ── fila corrida: abre um contato atrás do outro ───────────────────────
  function comecarCorrida(ids) {
    if (!ids.length) return;
    st.corrida = { ids: ids, i: 0 };
    abrirFicha(ids[0]);
  }
  function sairCorrida() { st.corrida = null; }
  /** Depois de registrar, abre o próximo da fila (ou fecha, se acabou). */
  function proximoDaCorrida(idAtual) {
    var cr = st.corrida;
    if (!cr || cr.ids[cr.i] !== idAtual) return false;
    cr.i++;
    if (cr.i >= cr.ids.length) {
      st.corrida = null; st.aberto = null;
      document.getElementById('camada').innerHTML = '';
      avisar('Fila concluída. Bom trabalho!');
      return true;
    }
    abrirFicha(cr.ids[cr.i]);
    return true;
  }
  function barraCorrida(id) {
    var cr = st.corrida;
    if (!cr || cr.ids[cr.i] !== id) return '';
    return '<div class="corrida"><span><b>Fila do dia:</b> ' + (cr.i + 1) + ' de ' + cr.ids.length + '</span>' +
      '<button type="button" class="btn claro" id="bPular">Pular</button><button type="button" class="btn claro" id="bSairFila">Sair da fila</button></div>';
  }
  function avisar(txt) {
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = txt;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3500);
  }

  // Respostas que chegaram (e-mail ou WhatsApp) e ninguém tratou ainda.
  function respostas() {
    var todas = respostasPendentes();
    var fp = filtroPessoas(todas, function (l) { return l; });
    var lista = fp.lista;
    var c = document.getElementById('conteudo');
    c.innerHTML = '<h2 class="titulo-aba">Respostas novas</h2>' +
      '<p class="sub" style="margin:0 0 14px">Clínicas que responderam e ainda não foram tratadas. Ao registrar uma tentativa ou marcar como tratada, a resposta sai daqui.</p>' +
      (todas.length ? fp.html : '') +
      (lista.length ? '<div class="respostas">' + lista.map(function (l) {
        return '<div class="resp-card" data-id="' + esc(l.id) + '">' +
          '<div class="resp-topo"><span class="canal-' + esc(l.resposta_canal || 'x') + '">' + (l.resposta_canal === 'email' ? 'E-mail' : 'WhatsApp') + '</span>' +
          '<strong>' + esc(l.nome) + '</strong><span class="sub">' + quando(l.resposta_pendente_em) + (l.contato_por ? ' · último contato: ' + esc(l.contato_por) : '') + '</span>' + chip(l.status) + '</div>' +
          (l.resposta_trecho ? '<div class="resp-trecho">“' + esc(l.resposta_trecho) + '”</div>' : '') +
          '<div class="resp-acoes"><button type="button" class="btn cheio" data-abrir="' + esc(l.id) + '">Abrir e responder</button>' +
          '<button type="button" class="btn claro" data-tratada="' + esc(l.id) + '">Marcar como tratada</button></div></div>';
      }).join('') + '</div>' : '<div class="vazio">Nenhuma resposta nova. Quando uma clínica responder por e-mail ou WhatsApp, ela aparece aqui.</div>');
    c.querySelectorAll('[data-abrir]').forEach(function (b) { b.onclick = function () { abrirFicha(b.dataset.abrir); }; });
    c.querySelectorAll('[data-tratada]').forEach(function (b) { b.onclick = function () { marcarTratada(b.dataset.tratada, b); }; });
    ligarFiltroPessoas(c, respostas);
  }

  function marcarTratada(id, botao) {
    if (botao) botao.disabled = true;
    return api('/crm-zelus/leads/' + id + '/resposta-tratada', { method: 'POST' })
      .then(function () {
        st.leads.forEach(function (l) { if (l.id === id) { l.resposta_pendente_em = null; l.resposta_canal = null; l.resposta_trecho = null; } });
        refrescarFundo();
      })
      .catch(function (err) { if (botao) botao.disabled = false; alert(err.message); });
  }

  // Retornos separados por quem fez o último contato (Drigo, Tatiana, Rodrigo…):
  // contato_por vem da API. Uma aba por pessoa, mais "Todos".
  function retornos() {
    var h = hoje();
    var em7 = new Date(Date.now() - 3 * 3600000 + 7 * 86400000).toISOString().slice(0, 10);
    var ativos = st.leads.filter(function (l) { return l.proximo_em && l.proximo_em <= em7 && l.status !== 'fechou' && l.status !== 'sem_interesse' && l.status !== 'descartado'; })
      .sort(function (a, b) { return a.proximo_em < b.proximo_em ? -1 : 1; });
    var quem = function (l) { return l.contato_por || 'Sem registro'; };
    var cont = {};
    ativos.forEach(function (l) { var q = quem(l); cont[q] = cont[q] || { total: 0, pend: 0 }; cont[q].total++; if (l.proximo_em <= h) cont[q].pend++; });
    var pessoas = Object.keys(cont).sort(function (a, b) {
      var pa = a === 'Drigo' ? 0 : a === 'Sem registro' ? 2 : 1, pb = b === 'Drigo' ? 0 : b === 'Sem registro' ? 2 : 1;
      return pa - pb || a.localeCompare(b, 'pt-BR');
    });
    if (st.retPor && !cont[st.retPor]) st.retPor = '';
    var lista = st.retPor ? ativos.filter(function (l) { return quem(l) === st.retPor; }) : ativos;
    var pendTodos = ativos.filter(function (l) { return l.proximo_em <= h; }).length;
    var aba = function (val, rot, n, pend) {
      return '<button type="button" data-por="' + esc(val) + '" class="' + (st.retPor === val ? 'on' : '') + (val === 'Drigo' ? ' drigo' : '') + '">' + esc(rot) +
        ' <span class="n">' + n + '</span>' + (pend ? '<span class="pend" title="Atrasados ou para hoje">' + pend + '</span>' : '') + '</button>';
    };
    var grupos = [
      ['Atrasados', lista.filter(function (l) { return l.proximo_em < h; })],
      ['Hoje', lista.filter(function (l) { return l.proximo_em === h; })],
      ['Próximos 7 dias', lista.filter(function (l) { return l.proximo_em > h; })],
    ];
    var c = document.getElementById('conteudo');
    c.innerHTML = '<div class="ret-por">' + aba('', 'Todos', ativos.length, pendTodos) +
      pessoas.map(function (p) { return aba(p, p, cont[p].total, cont[p].pend); }).join('') + '</div>' +
      grupos.map(function (g) {
        return '<h3 style="margin:18px 0 8px;color:var(--ink)">' + g[0] + ' <span class="sub">(' + g[1].length + ')</span></h3>' +
          '<div class="lista">' + (g[1].length ? g[1].map(linhaHtml).join('') : '<div class="vazio">Nada aqui.</div>') + '</div>';
      }).join('');
    c.querySelectorAll('[data-por]').forEach(function (b) { b.onclick = function () { st.retPor = b.dataset.por; retornos(); }; });
    ligarLinhas(c);
  }

  // ── ficha da clínica ───────────────────────────────────────────────────
  /** mandar: abre direto no painel da mensagem prometida. */
  function abrirFicha(id, mandar) {
    st.aberto = id;
    var camada = document.getElementById('camada');
    camada.innerHTML = '<div class="fundo"></div><aside class="ficha"><header><h2>Carregando…</h2><button class="fechar" aria-label="Fechar">×</button></header></aside>';
    ligarFechar();
    api('/crm-zelus/leads/' + id).then(function (r) { if (st.aberto === id) desenharFicha(r.lead, r.interacoes, r.mensagens, mandar); })
      .catch(function (err) { camada.querySelector('h2').textContent = err.message; });
  }

  function ligarFechar() {
    var camada = document.getElementById('camada');
    var fechar = function () { st.aberto = null; sairCorrida(); camada.innerHTML = ''; };
    camada.querySelector('.fundo').onclick = fechar;
    camada.querySelector('.fechar').onclick = fechar;
  }

  function atualizarLocal(lead) {
    for (var i = 0; i < st.leads.length; i++) {
      if (st.leads[i].id === lead.id) { for (var k in lead) if (k in st.leads[i]) st.leads[i][k] = lead[k]; return; }
    }
    st.leads.unshift(lead);
  }

  // Tudo o que aconteceu com a clínica numa linha do tempo só: WhatsApp, e-mail, ligações e avisos do Drigo.
  function linhaDoTempo(l, hist, msgs) {
    msgs = msgs || [];
    var itens = [], horaMsg = {};
    msgs.forEach(function (m) {
      horaMsg[new Date(m.enviada_em).getTime()] = 1;
      var r = String(m.texto || '').match(/^\[([^,\]]+), WhatsApp [^\]]+\]\s*/), eu = m.direcao === 'enviada';
      itens.push({ em: m.enviada_em, tipo: eu ? 'nossa' : 'clinica', msg: 1, drigo: eu && !r, auto: m.tipo, canal: 'WhatsApp',
        arquivo: m.arquivo,
        autor: eu ? (r ? r[1] : 'Drigo') : (l.contato || 'Clínica'), texto: r ? m.texto.slice(r[0].length) : m.texto });
    });
    var repete = function (nota) {
      return itens.some(function (i) { var t = String(i.texto || '').trim(); return i.msg && t.length > 25 && nota.length < t.length + 160 && nota.indexOf(t.slice(0, 60)) >= 0; });
    };
    var etapa = '', avisoAnterior = '';
    hist.slice().sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; }).forEach(function (h) {
      var nota = String(h.nota || '').trim(), dr = ehDrigo(h);
      var mudou = h.status_depois && h.status_depois !== etapa ? h.status_depois : '';
      if (h.status_depois) etapa = h.status_depois;
      var quem = h.usuario ? h.usuario.nome.split(' ')[0] : dr ? 'Drigo' : '';
      if (h.email_assunto) {
        var veio = h.email_direcao === 'recebido';
        itens.push({ em: h.created_at, tipo: veio ? 'clinica' : 'nossa', canal: 'E-mail', autor: veio ? (l.contato || 'Clínica') : quem || 'Equipe', assunto: h.email_assunto, para: h.email_para, texto: nota, aberto: veio });
        return;
      }
      // Com a conversa gravada, os registros que só repetem as mensagens não entram.
      if (msgs.length && h.canal === 'whatsapp' && (repete(nota) || horaMsg[new Date(h.created_at).getTime()] || (dr && /^(Drigo enviou a mensagem de abertura|A clínica respondeu no WhatsApp do Drigo)/.test(nota)))) return;
      if (h.canal === 'whatsapp' && h.resultado === 'enviado' && nota.length > 60 && /^(ol[áa]|oi|bom dia|boa tarde|boa noite)(?=[\s,!.])/i.test(nota)) {
        itens.push({ em: h.created_at, tipo: 'nossa', drigo: dr, canal: 'WhatsApp', autor: quem || 'Equipe', texto: nota });
        return;
      }
      if (dr && (!nota || /^Drigo/.test(nota)) && nota.length < 140) {
        if (nota === avisoAnterior) return;
        avisoAnterior = nota;
        itens.push({ em: h.created_at, tipo: 'aviso', texto: nota || rotulo(RESULTADOS, h.resultado) });
        return;
      }
      itens.push({ em: h.created_at, tipo: 'evento', canal: rotulo(CANAIS, h.canal), titulo: tituloEvento(h), prometeu: h.prometeu,
        autor: (dr && !/^Drigo/.test(nota) ? 'Registro' : quem) || (h.canal === 'outro' && /demonstração/i.test(nota) ? 'Agenda' : '') || (h.canal === 'email' && h.email_direcao === 'recebido' ? 'Clínica' : 'Registro anterior'), texto: nota.toLowerCase() === 'mensagem enviada' ? '' : nota, etapa: mudou });
    });
    return itens.sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
  }
  function tituloEvento(h) {
    if (h.falou_com) {
      var eu = h.usuario && st.usuario && h.usuario.nome === st.usuario.nome;
      var quem = (h.falou_nome ? comArtigo(h.falou_nome) + (h.falou_com === 'equipe' ? ', da equipe' : ', que decide') : h.falou_com === 'equipe' ? 'a equipe' : 'quem decide');
      var fim = h.resultado === 'conversou' ? '' : ': ' + rotulo(RESULTADOS, h.resultado).toLowerCase();
      return (h.canal === 'ligacao' && h.usuario ? (eu ? 'Você' : h.usuario.nome.split(' ')[0]) + ' ligou e falou com ' : rotulo(CANAIS, h.canal) + ': conversa com ') + quem + fim;
    }
    var r = rotulo(RESULTADOS, h.resultado);
    if (h.canal === 'outro') return h.resultado === 'outro' ? 'Anotação' : r;
    if (h.resultado === 'outro' || (h.canal === 'ligacao' && h.resultado === 'enviado')) return rotulo(CANAIS, h.canal);
    return rotulo(CANAIS, h.canal) + ': ' + r.toLowerCase();
  }
  // Imagem, áudio, vídeo ou PDF que a clínica mandou no WhatsApp.
  function arquivoHtml(a) {
    if (!a.url) return '<div class="cv-txt">O arquivo não abriu agora. Feche e abra a ficha de novo.</div>';
    var u = esc(a.url), t = String(a.tipo || '');
    if (t.indexOf('image/') === 0) return '<a class="cv-img" href="' + u + '" target="_blank" rel="noopener"><img src="' + u + '" alt="Imagem enviada pela clínica (abre em tamanho grande)"></a>';
    if (t.indexOf('audio/') === 0) return '<audio class="cv-audio" controls preload="metadata" src="' + u + '"></audio>';
    if (t.indexOf('video/') === 0) return '<video class="cv-video" controls preload="metadata" src="' + u + '"></video>';
    return '<a class="link" href="' + u + '" target="_blank" rel="noopener">Abrir o PDF</a>';
  }
  // Com o arquivo na tela, a etiqueta "[a clínica enviou uma imagem]" sobra; a legenda e a transcrição ficam.
  function textoDaMidia(i) {
    var t = String(i.texto || ''), audio = /^\[áudio transcrito\]\s*/.test(t);
    t = t.replace(/^\[(a clínica enviou [^\]]+|áudio transcrito|mensagem sem texto[^\]]*)\]\s*/, '');
    return !t ? '' : audio ? '<div class="cv-txt"><b>Transcrição:</b> ' + esc(t) + '</div>' : '<div class="cv-txt">' + esc(t) + '</div>';
  }
  function telBonito(t) {
    var d = digitos(t).replace(/^55(?=\d{10,11}$)/, '');
    return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length === 10 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6) : String(t || '');
  }
  function conversaHtml(l, hist, msgs) {
    var itens = linhaDoTempo(l, hist, msgs), dia = '';
    if (!itens.length) return '<div class="conv-vazia"><b>Nenhum contato ainda.</b><br>Comece por uma ligação ou uma mensagem, nos botões abaixo.</div>';
    return itens.map(function (i) {
      var d = new Date(i.em), rot = d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'long' });
      var hora = d.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
      var sep = rot !== dia ? '<div class="cv-dia">' + rot + '</div>' : '';
      dia = rot;
      if (i.tipo === 'aviso') return sep + '<div class="cv-aviso">' + esc(i.texto) + '</div>';
      if (i.tipo === 'evento') return sep + '<div class="cv-evento"><div class="cv-ev-topo"><b>' + esc(i.titulo) + '</b><span>' + esc(i.autor) + ', ' + hora + '</span></div>' +
        (i.texto ? '<div class="cv-txt">' + esc(i.texto) + '</div>' : '') + (i.prometeu ? '<div class="cv-prom">Prometeu mandar ' + nomeCanal(i.prometeu) + '</div>' : '') + (i.etapa ? '<div class="cv-etapa">Foi para ' + chip(i.etapa) + '</div>' : '') + '</div>';
      var marca = i.auto === 'golpe' ? ' <span class="tag-auto golpe">Golpe</span>' : i.auto === 'automatica' ? ' <span class="tag-auto">Resposta automática</span>' : '';
      return sep + '<div class="cv-msg ' + i.tipo + (i.drigo ? ' drigo' : '') + (i.auto ? ' auto' : '') + '"><div class="cv-autor">' + esc(i.autor) + ' · ' + i.canal + marca + '</div>' +
        (i.assunto ? '<details' + (i.aberto ? ' open' : '') + '><summary>' + esc(i.assunto) + '</summary><div class="cv-txt">' + esc(i.texto) + '</div></details>' : i.arquivo ? arquivoHtml(i.arquivo) + textoDaMidia(i) : '<div class="cv-txt">' + esc(i.texto) + '</div>') +
        '<div class="cv-hora">' + hora + '</div></div>';
    }).join('');
  }

  function cartaoPessoa(papel, nome, detalhe, extra) {
    return '<div class="qq"><div class="sub">' + papel + '</div><b>' + esc(nome) + '</b>' + (detalhe ? '<div class="sub">' + detalhe + '</div>' : '') + (extra || '') + '</div>';
  }
  function quemEQuem(l, hist) {
    var ult = hist.filter(function (h) { return h.falou_com === 'equipe'; })[0];
    var tel = l.quem_decide_telefone ? esc(telBonito(l.quem_decide_telefone)) : '';
    return '<h3>Quem é quem</h3>' +
      cartaoPessoa('Quem decide', l.quem_decide || 'Ainda não sabemos',
        [tel, esc(l.quem_decide_horario || '')].filter(Boolean).join('<br>') || (l.quem_decide ? '' : 'Pergunte o nome e o melhor horário na próxima ligação.'), selo(l)) +
      (l.contato ? cartaoPessoa('Quem atende', l.contato, ult ? 'Última conversa: ' + quando(ult.created_at) : '') : '') +
      '<details class="f-mais"><summary>Corrigir nomes e horário</summary>' +
      '<label for="eDecide">Quem decide</label><input type="text" id="eDecide" maxlength="120" value="' + esc(l.quem_decide || '') + '" placeholder="Ex.: Dra. Renata">' +
      '<label for="eHorario">Melhor horário</label><input type="text" id="eHorario" maxlength="120" value="' + esc(l.quem_decide_horario || '') + '" placeholder="Ex.: de manhã, até as 10h">' +
      '<label for="eDecTel">WhatsApp de quem decide</label><input type="text" id="eDecTel" maxlength="40" inputmode="tel" value="' + esc(l.quem_decide_telefone || '') + '">' +
      '<label class="chk f-chk"><input type="checkbox" id="eFalou"' + (l.falou_decisor ? ' checked' : '') + '> Já falei com quem decide</label>' +
      '<label for="eContato">Quem atende</label><input type="text" id="eContato" value="' + esc(l.contato || '') + '" placeholder="Nome e cargo">' +
      '<button type="button" class="btn cheio claro" data-salvar>Salvar alterações</button></details>';
  }

  // ── teste grátis (ficha de quem está em teste) ─────────────────────────
  // Números e passos 1 e 2 vêm do Zelus Vet: só quantidades, nunca dados de tutores ou pacientes.
  function testeHtml(l, r, hist) {
    if (!r.conta) {
      var par = r.contas.filter(function (c) { return c.parecida; });
      return '<div class="card"><h3>Teste grátis</h3><p class="t-exp">Ligue esta ficha à conta que a clínica criou no Zelus Vet, para acompanhar os 14 dias daqui.</p>' +
        par.map(function (c) { return '<div class="t-conta"><span><b>' + esc(c.nome) + '</b><br><span class="sub">Conta criada em ' + dataBr(diaDe(c.criada_em)) + '</span></span><button type="button" class="btn" data-conta="' + esc(c.id) + '">É esta</button></div>'; }).join('') +
        (r.contas.length > par.length ? '<label for="tConta">' + (par.length ? 'Ou escolha outra conta' : 'Contas criadas no Zelus Vet') + '</label><div class="demo-linha"><select id="tConta">' +
          opcoes(r.contas.filter(function (c) { return !c.parecida; }).map(function (c) { return [c.id, c.nome + ', criada em ' + dataBr(diaDe(c.criada_em))]; }), '', 'Escolha') + '</select><button type="button" class="btn claro" id="tLigar">Ligar</button></div>'
          : par.length ? '' : '<p class="sub">Nenhuma conta livre. Quando a clínica criar a conta em zelusvet.com.br, ela aparece aqui.</p>') + '<div class="erro" id="tErro" role="alert"></div></div>';
    }
    var t = r.teste, u = r.conta, h = hoje();
    if (t.situacao === 'assinou' || t.situacao === 'sem_teste') return '<div class="card"><h3>' + (t.situacao === 'assinou' ? 'O teste acabou: a clínica já tem um plano no Zelus Vet' : 'Esta conta não tem teste grátis') + '</h3>' + numeros(u) + '</div>';
    var barra = ''; for (var i = 1; i <= t.total; i++) barra += '<i' + (t.situacao === 'terminou' || i <= t.dia ? ' class="on"' : '') + '></i>';
    var falou = function (p, prox) { // conversa ou mensagem da equipe entre este passo e o seguinte
      return hist.filter(function (x) { var d = diaDe(x.created_at); return x.usuario && x.canal !== 'outro' && ['nao_atendeu', 'caixa_postal', 'numero_errado'].indexOf(x.resultado) < 0 && d >= p.em && (!prox || d < prox.em); }).slice(-1)[0];
    };
    var agora = t.roteiro.filter(function (p) { return !p.automatico && p.em <= h; }).slice(-1)[0];
    return '<div class="card"><div class="t-topo"><h3>' + (t.situacao === 'ativo' ? 'Teste grátis: dia ' + t.dia + ' de ' + t.total : 'O teste grátis terminou') + '</h3><span>' + (t.situacao === 'ativo' ? 'Termina' : 'Terminou') + ' em ' + dataBr(t.termina_em) + '</span></div>' +
      '<div class="t-barra" role="img" aria-label="Dia ' + t.dia + ' de ' + t.total + '">' + barra + '</div>' + numeros(u) + '</div>' +
      (t.parou || t.situacao === 'terminou' ? '<div class="t-alerta"><span>' + (t.parou
        ? '<b>' + (u.consultas ? 'Parou de usar.' : 'Ainda não começou a usar.') + '</b> São ' + t.dias_sem_consulta + ' dias úteis sem consulta. Ligue hoje e pergunte o que travou.'
        : '<b>O prazo acabou.</b> Ligue e pergunte o que a clínica decidiu.') + '</span>' +
        (l.telefone ? '<a class="btn" id="tTel" href="tel:' + esc(digitos(l.telefone)) + '">Ligar</a>' : '') + (zapNumero(l) ? '<button type="button" class="btn claro" id="tZap">Mandar WhatsApp</button>' : '') + '</div>' : '') +
      '<div class="card"><h3>Roteiro do teste</h3><ol class="t-roteiro">' + t.roteiro.map(function (p, k) {
        var fez = p.automatico ? p.feito_em : (falou(p, t.roteiro[k + 1]) || {}).created_at;
        if (fez && !p.automatico) fez = diaDe(fez);
        return '<li class="' + (fez ? 'feito' : p === agora ? 'agora' : '') + '"><span class="t-n">' + (fez ? '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : k + 1) + '</span><div><b>Dia ' + p.dia + ': ' + esc(p.texto.charAt(0).toLowerCase() + p.texto.slice(1)) + '</b><div class="sub">' +
          (fez ? 'Feito em ' + dataBr(fez) : p.automatico ? 'Ainda não fez' : p.em === h ? 'Hoje, ' + dataBr(p.em) : p.em < h ? 'Era para ' + dataBr(p.em) : dataBr(p.em) + (l.proximo_em === p.em ? ', já marcado para você' : '')) + '</div></div></li>';
      }).join('') + '</ol></div><p class="sub">Os números e os passos 1 e 2 vêm do próprio Zelus Vet. O CRM mostra só quantidades, nunca dados de tutores ou pacientes.</p>';
    function numeros(u) {
      return '<div class="t-num"><div><b>' + esc(u.pacientes) + '</b><span>' + (u.pacientes === 1 ? 'paciente' : 'pacientes') + '</span></div><div><b>' + esc(u.consultas) + '</b><span>' + (u.consultas === 1 ? 'consulta' : 'consultas') + '</span></div><div><b>' + (u.ultima_consulta_em ? dataBr(diaDe(u.ultima_consulta_em)) : 'Nenhuma') + '</b><span>última consulta</span></div></div>';
    }
  }
  function carregarTeste(l, hist, abrirPainel) {
    var area = document.getElementById('ft'), lado = document.getElementById('contaVet');
    st.teste = null;
    var ligarConta = function (id, b) {
      b.disabled = true;
      api('/crm-zelus/leads/' + l.id + '/conta', { method: 'PUT', body: { clinic_id: id } })
        .then(function (r) { atualizarLocal(r.lead); refrescarFundo(); desenharFicha(r.lead, r.interacoes, r.mensagens); })
        .catch(function (err) { b.disabled = false; var e = document.getElementById('tErro'); if (e) e.textContent = err.message; else avisar(err.message); });
    };
    api('/crm-zelus/leads/' + l.id + '/teste').then(function (r) {
      if (st.aberto !== l.id || !document.body.contains(area)) return;
      if (r.teste) st.teste = { id: l.id, proximo: r.teste.proximo };
      area.innerHTML = testeHtml(l, r, hist);
      if (r.conta) {
        lado.innerHTML = '<div class="qq"><div class="sub">Conta no Zelus Vet</div><b>' + esc(r.conta.nome) + '</b><div class="sub">Criada em ' + dataBr(diaDe(r.conta.criada_em)) + ', ' + r.conta.equipe + (r.conta.equipe === 1 ? ' pessoa' : ' pessoas') + ' na equipe</div><button type="button" class="link" id="tDesligar">Não é esta conta</button></div>';
        document.getElementById('tDesligar').onclick = function (e) { if (confirm('Desligar esta conta da ficha? A conta da clínica não muda.')) ligarConta(null, e.target); };
      }
      area.querySelectorAll('[data-conta]').forEach(function (b) { b.onclick = function () { ligarConta(b.dataset.conta, b); }; });
      var tl = document.getElementById('tLigar');
      if (tl) tl.onclick = function () { var v = document.getElementById('tConta').value; if (v) ligarConta(v, tl); };
      if (document.getElementById('tTel')) document.getElementById('tTel').onclick = function () { abrirPainel('pReg'); };
      if (document.getElementById('tZap')) document.getElementById('tZap').onclick = function () { abrirPainel('pZap'); };
    }).catch(function (err) { if (document.body.contains(area)) area.innerHTML = '<p class="sub">' + esc(err.message) + '</p>'; });
  }

  function desenharFicha(l, hist, msgs, mandar) {
    var camada = document.getElementById('camada');
    var zap = zapLink(zapNumero(l));
    var maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l.endereco || (l.nome + ' ' + (l.bairro || '') + ' ' + (l.cidade || '')));
    var insta = l.instagram ? (l.instagram.indexOf('http') === 0 ? l.instagram : 'https://instagram.com/' + l.instagram.replace(/^@/, '')) : '';
    var site = l.site ? (l.site.indexOf('http') === 0 ? l.site : 'https://' + l.site) : '';
    var canal = 'ligacao';
    var prom = !ENCERRADO[l.status] && l.prometido_canal, promZap = prom === 'whatsapp', promMail = prom === 'email';
    var destinos = destinosZap(l), emTeste = l.status === 'em_teste';
    var titulo = function (t) { return '<div class="pn-topo"><h3>' + t + '</h3><button type="button" class="link" data-recolher>Recolher</button></div>'; };

    camada.innerHTML = '<div class="fundo"></div><aside class="ficha larga">' +
      '<header><h2>' + esc(l.nome) + ' <span id="fChip">' + chip(l.status) + '</span></h2><div class="sub">' + esc([l.bairro, l.cidade].filter(Boolean).join(' · ')) +
      (l.nota ? ' · ★ ' + esc(l.nota) + ' (' + esc(l.avaliacoes || 0) + ')' : '') + '</div>' +
      '<div class="f-passo">' + (l.proximo_passo || l.proximo_em ? '<b>Próximo passo' + (l.proximo_em ? ', ' + proximo(l).replace('>Hoje<', '>hoje<') : '') + ':</b> ' + esc(l.proximo_passo || 'sem descrição') : '<b>Sem próximo passo marcado.</b>') + '</div>' +
      '<button class="fechar" aria-label="Fechar">×</button></header>' +
      barraCorrida(l.id) +
      '<div class="f-abas"><button type="button" class="on" data-lado="conversa">' + (emTeste ? 'Teste e conversa' : 'Conversa') + '</button><button type="button" data-lado="dados">Dados da clínica</button></div>' +
      '<div class="f-corpo"><div class="f-conversa' + (emTeste ? ' tem-teste' + (mandar ? '' : ' ve-teste') : '') + '">' +
      (emTeste ? '<div class="t-abas"><button type="button" class="' + (mandar ? '' : 'on') + '" data-vista="teste">Teste grátis</button><button type="button" class="' + (mandar ? 'on' : '') + '" data-vista="conversa">Conversa</button></div><div class="t-area" id="ft"><p class="sub">Buscando o uso no Zelus Vet…</p></div>' : '') +
      '<div class="cv" id="cv" tabindex="0" aria-label="Histórico da conversa">' + conversaHtml(l, hist, msgs) + '</div>' +

      (l.resposta_pendente_em
        ? '<div class="f-espera"><span><b>Esperando a sua resposta</b> desde ' + quando(l.resposta_pendente_em) + '</span>' +
          '<button type="button" class="btn" id="bIA">Sugerir resposta com IA</button>' +
          '<button type="button" class="btn claro" id="bTratada">Não precisa responder</button></div>'
        : '') +

      (prom
        ? '<div class="f-espera f-prom"><span><b>Falta mandar o ' + nomeCanal(prom) + ' prometido</b> ' + diaPrometido(l) + (l.prometido_com ? ', na conversa com ' + esc(comArtigo(l.prometido_com)) : '') + '</span>' +
          '<button type="button" class="btn cyan" id="bMandar">Mandar agora</button>' +
          '<button type="button" class="btn claro" id="bNaoVou">Não vou mandar</button><span class="erro" id="promErro" role="alert"></span></div>'
        : '') +

      '<div class="f-painel" id="pIA" hidden>' + titulo('Resposta sugerida') + '<div id="iaBox"></div></div>' +

      (zap ? '<div class="f-painel" id="pZap" hidden>' + titulo(promZap ? 'Mandar o WhatsApp prometido' : 'WhatsApp') +
        '<div class="duas"><div><label for="zPara">Mandar para</label><select id="zPara">' + opcoes(destinos.map(function (d) { return [d.n, d.quem + ', ' + telBonito(d.n)]; }), destinos[0].n) + '</select></div>' +
        '<div><label for="zModelo">Mensagem pronta</label><select id="zModelo">' + opcoes(zapModelosVisiveis().map(function (m) { return [m[0], m[1]]; }), zapChave(l)) + '</select></div></div>' +
        '<label for="zTexto">Mensagem</label><textarea id="zTexto" style="min-height:120px"></textarea>' +
        '<div class="resp-botoes"><a class="btn cyan" id="zAbrir" target="_blank" rel="noopener" href="#">Abrir no WhatsApp</a>' + (promZap ? '<button type="button" class="btn claro" data-depois>Mando depois</button>' : '') + '</div>' +
        '<div class="fi-confirma" id="zConf" hidden>Mandou a mensagem? <button type="button" class="btn" id="zReg">Sim, registrar</button>' +
        '<button type="button" class="btn claro" id="zNao">Não mandei</button>' + (promZap ? '<span class="fi-depois">Depois de registrar, o próximo passo vira: ' + esc(depoisDoPrometido(l).passo) + ', ' + dataBr(depoisDoPrometido(l).em) + '.</span>' : '') + '</div><div class="erro" id="zErro" role="alert"></div></div>' : '') +

      '<div class="f-painel" id="pEmail" hidden>' + titulo(promMail ? 'Mandar o e-mail prometido' : 'E-mail') +
      (st.usuario && st.usuario.email
        ? '<div class="duas"><div><label for="mModelo">Modelo</label><select id="mModelo">' + opcoes(MODELOS.filter(function (m) { return m[0] !== 'vetfriday' || hoje() <= VET_FRIDAY_ATE; }).map(function (m) { return [m[0], m[1]]; }), promMail ? 'ligacao' : l.tentativas ? 'retorno' : (hoje() <= VET_FRIDAY_ATE ? 'vetfriday' : 'primeiro')) + '</select></div>' +
          '<div><label for="mPara">Para</label><input type="text" id="mPara" inputmode="email" value="' + esc(l.email || '') + '" placeholder="email@clinica.com.br"></div></div>' +
          '<label for="mAssunto">Assunto</label><input type="text" id="mAssunto">' +
          '<label for="mTexto">Mensagem</label><textarea id="mTexto" style="min-height:190px"></textarea>' +
          '<div class="duas"><div><label for="mPasso">Próximo passo</label><input type="text" id="mPasso" value="' + esc(promMail ? depoisDoPrometido(l).passo : l.proximo_passo || sugestao('enviado').passo) + '" placeholder="Ex.: ligar para ver se leu"></div>' +
          '<div><label for="mData">Quando</label><input type="date" id="mData" value="' + esc(promMail ? depoisDoPrometido(l).em : l.proximo_em && l.proximo_em > hoje() ? l.proximo_em : sugestao('enviado').em) + '"></div></div>' +
          '<div class="resp-botoes"><button type="button" class="btn cyan" id="bEnviar">Enviar e-mail</button>' + (promMail ? '<button type="button" class="btn claro" data-depois>Mando depois</button>' : '') + '</div><div class="erro" id="mErro" role="alert"></div>' +
          '<p class="sub">Sai como ' + esc(st.usuario.email_nome) + ' &lt;' + esc(st.usuario.email) + '&gt;.</p>'
        : '<p class="sub">Seu usuário ainda não tem e-mail de envio. Peça para o Rodrigo cadastrar.</p>') + '</div>' +

      '<div class="f-painel" id="pReg" hidden>' + titulo('Anotar contato') +
      '<div class="canais" id="canais" role="group" aria-label="Por onde foi">' + CANAIS.map(function (c) { return '<button type="button" data-c="' + c[0] + '" class="' + (c[0] === canal ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="duas"><div><label for="iRes">Como foi</label><select id="iRes">' + opcoes(RESULTADOS, 'nao_atendeu') + '</select></div>' +
      '<div><label for="iStatus">Etapa depois</label><select id="iStatus">' + opcoes(STATUS, '', 'Automática') + '</select></div></div>' +
      '<div id="iVenda" hidden>' +
      '<div class="duas"><div><label for="iPlano">Plano</label><select id="iPlano">' + opcoes(FAIXAS.map(function (x) { return [x[0], x[1]]; }), l.faixa, 'Escolha') + '</select></div>' +
      '<div><label for="iCiclo">Pagamento</label><select id="iCiclo">' + opcoes([['mensal', 'Mensal'], ['anual', 'Anual']], l.ciclo, 'Escolha') + '</select></div></div>' +
      '<label for="iValor">Valor da venda (R$)</label><input type="number" step="0.01" min="0" id="iValor" value="' + (l.valor != null ? esc(l.valor) : '') + '"></div>' +
      '<div id="iMotivo" hidden>' + motivoHtml() + '</div>' +
      '<div id="iPessoas" hidden>' +
      '<div class="duas"><div><div class="perg" id="pgQuem">Com quem você falou?</div><div class="canais" id="iQuem" role="group" aria-labelledby="pgQuem"><button type="button" data-q="decide" aria-pressed="false">Quem decide</button><button type="button" data-q="equipe" aria-pressed="false">Recepção ou equipe</button></div></div>' +
      '<div><label for="iNome">Nome de quem atendeu</label><input type="text" id="iNome" maxlength="120" autocomplete="off"></div></div>' +
      '<div class="decide" id="iDecide" hidden><div><b>Quem decide na clínica?</b> Pergunte antes de desligar.</div>' +
      '<div class="tres"><div><label for="dNome">Nome</label><input type="text" id="dNome" maxlength="120" autocomplete="off" value="' + esc(l.quem_decide || '') + '" placeholder="Ex.: Dra. Renata"></div>' +
      '<div><label for="dHora">Melhor horário</label><input type="text" id="dHora" maxlength="120" autocomplete="off" value="' + esc(l.quem_decide_horario || '') + '" placeholder="Ex.: de manhã"></div>' +
      '<div><label for="dTel">WhatsApp (se passarem)</label><input type="text" id="dTel" maxlength="40" inputmode="tel" autocomplete="off" value="' + esc(l.quem_decide_telefone || '') + '"></div></div></div>' +
      '<div class="perg" id="pgProm">Prometeu mandar alguma coisa?</div><div class="canais" id="iProm" role="group" aria-labelledby="pgProm"><button type="button" data-p="" class="on" aria-pressed="true">Não</button><button type="button" data-p="whatsapp" aria-pressed="false">Sim, por WhatsApp</button><button type="button" data-p="email" aria-pressed="false">Sim, por e-mail</button></div></div>' +
      '<label for="iNota">O que aconteceu</label><textarea id="iNota" placeholder="Com quem falou, o que disseram, objeções"></textarea>' +
      '<div class="duas"><div><label for="iPasso">Próximo passo <span class="obrig">*</span></label><input type="text" id="iPasso" placeholder="Ex.: ligar de novo, mandar proposta" value=""></div>' +
      '<div><label for="iData">Quando <span class="obrig">*</span></label><input type="date" id="iData" value=""></div></div>' +
      '<div class="resp-botoes"><button type="button" class="btn" id="bReg">Salvar contato</button><span class="sub" id="iAviso" hidden>Se não mandar agora, fica no topo da aba Hoje.</span></div><div class="erro" id="iErro" role="alert"></div></div>' +

      '<div class="f-acoes">' +
      (l.telefone ? '<a class="btn claro" data-painel="pReg" id="bLigar" href="tel:' + esc(digitos(l.telefone)) + '">Ligar <span class="f-num">' + esc(l.telefone) + '</span></a>' : '') +
      (zap ? '<button type="button" class="btn claro" data-painel="pZap">WhatsApp</button>' : '') +
      '<button type="button" class="btn claro" data-painel="pEmail">E-mail</button>' +
      '<button type="button" class="btn claro" data-painel="pReg">Anotar contato</button></div></div>' +

      '<div class="f-dados">' + quemEQuem(l, hist) + '<div id="contaVet"></div><h3 class="f-sobre">Situação</h3>' +
      '<div class="f-etapa"><span>Etapa: <b>' + esc(rotulo(STATUS, l.status)) + '</b></span><button type="button" class="btn claro" id="bEtapa">Mudar etapa</button></div>' +
      '<label for="eTel">Telefone da clínica</label><input type="text" id="eTel" value="' + esc(l.telefone || '') + '">' +
      '<label class="chk f-chk"><input type="checkbox" id="eCel"' + (l.celular ? ' checked' : '') + '> É celular (tem WhatsApp)</label>' +
      '<label for="eEmail">E-mail</label><input type="text" id="eEmail" value="' + esc(l.email || '') + '">' +
      '<label for="eObs">Observação</label><textarea id="eObs" style="min-height:96px">' + esc(l.observacao || '') + '</textarea>' +
      '<details class="f-mais"' + (l.status === 'fechou' || Number(l.valor) > 0 ? ' open' : '') + '><summary>Plano e valor da venda</summary>' +
      '<div class="duas"><div><label for="eFaixa">Plano</label><select id="eFaixa">' + opcoes(FAIXAS.map(function (x) { return [x[0], x[1]]; }), l.faixa, 'Escolha') + '</select></div>' +
      '<div><label for="eCiclo">Pagamento</label><select id="eCiclo">' + opcoes([['mensal', 'Mensal'], ['anual', 'Anual']], l.ciclo, 'Escolha') + '</select></div></div>' +
      '<label for="eValor">Valor da venda (R$)</label><input type="number" step="0.01" min="0" id="eValor" value="' + (l.valor != null ? esc(l.valor) : '') + '"></details>' +
      '<button class="btn cheio claro" id="bSalvar">Salvar alterações</button><div class="erro" id="eErro" role="alert"></div>' +
      '<h3 class="f-sobre">Sobre a clínica</h3><dl class="dados">' +
      (l.prioridade ? '<dt>Prioridade</dt><dd>' + esc(l.prioridade) + '</dd>' : '') +
      '<dt>Rede</dt><dd>' + esc(l.rede || 'Independente') + '</dd>' +
      '<dt>Endereço</dt><dd>' + esc(l.endereco || [l.bairro, l.cidade].filter(Boolean).join(', ')) + '</dd></dl>' +
      '<div class="f-links"><a target="_blank" rel="noopener" href="' + maps + '">Mapa</a>' +
      (site ? '<a target="_blank" rel="noopener" href="' + esc(site) + '">Site</a>' : '') +
      (insta ? '<a target="_blank" rel="noopener" href="' + esc(insta) + '">Instagram</a>' : '') + '</div>' +
      '</div></div></aside>';
    ligarFechar();

    // A conversa abre na mensagem mais recente, e cada ação abre sozinha, abaixo dela.
    var cv = document.getElementById('cv');
    var irAoFim = function () { cv.scrollTop = cv.scrollHeight; };
    irAoFim();
    // A imagem só ganha altura quando carrega: segue no fim, a menos que já tenha rolado para ler.
    var noFim = true;
    cv.addEventListener('scroll', function () { noFim = cv.scrollHeight - cv.scrollTop - cv.clientHeight < 40; });
    cv.querySelectorAll('img, video').forEach(function (m) {
      m.addEventListener(m.tagName === 'IMG' ? 'load' : 'loadedmetadata', function () { if (noFim) irAoFim(); });
    });
    var abrirPainel = function (id) {
      if (id === 'pReg') mostrarPessoas();
      camada.querySelectorAll('.f-painel').forEach(function (p) { p.hidden = p.id !== id; });
      camada.querySelector('.f-conversa').classList.toggle('com-painel', !!id);
      camada.querySelectorAll('[data-painel]').forEach(function (b) { b.classList.toggle('on', b.dataset.painel === id && b.id !== 'bLigar'); });
      irAoFim();
    };
    camada.querySelectorAll('[data-painel]').forEach(function (b) {
      b.onclick = function () {
        var p = document.getElementById(b.dataset.painel);
        abrirPainel(b.id === 'bLigar' || p.hidden ? p.id : '');
      };
    });
    camada.querySelectorAll('[data-vista]').forEach(function (b) {
      b.onclick = function () {
        camada.querySelector('.f-conversa').classList.toggle('ve-teste', b.dataset.vista === 'teste');
        camada.querySelectorAll('[data-vista]').forEach(function (x) { x.classList.toggle('on', x === b); });
        irAoFim();
      };
    });
    if (emTeste) carregarTeste(l, hist, abrirPainel);
    camada.querySelectorAll('[data-recolher]').forEach(function (b) { b.onclick = function () { abrirPainel(''); }; });
    camada.querySelectorAll('[data-lado]').forEach(function (b) {
      b.onclick = function () {
        camada.querySelector('.ficha').classList.toggle('ve-dados', b.dataset.lado === 'dados');
        camada.querySelectorAll('[data-lado]').forEach(function (x) { x.classList.toggle('on', x === b); });
        irAoFim();
      };
    });

    // fila corrida
    var bPular = document.getElementById('bPular');
    if (bPular) bPular.onclick = function () { proximoDaCorrida(l.id); };
    var bSairFila = document.getElementById('bSairFila');
    if (bSairFila) bSairFila.onclick = function () { sairCorrida(); desenharFicha(l, hist, msgs); };
    var depoisDeRegistrar = function (r, mandarAgora) {
      atualizarLocal(r.lead); refrescarFundo();
      if (mandarAgora) { desenharFicha(r.lead, r.interacoes, r.mensagens, true); return; }
      if (!proximoDaCorrida(l.id)) desenharFicha(r.lead, r.interacoes, r.mensagens);
    };

    // WhatsApp com mensagem pronta
    var zModelo = document.getElementById('zModelo');
    if (zModelo) {
      var zTexto = document.getElementById('zTexto'), zAbrir = document.getElementById('zAbrir'), zConf = document.getElementById('zConf');
      var zPasso = '';
      var zLink = function () { zAbrir.href = zapComTexto(document.getElementById('zPara').value, zTexto.value); };
      document.getElementById('zPara').onchange = function () { zLink(); };
      var zAplicar = function () { var m = zapModelo(zModelo.value, l); zTexto.value = m.texto; zPasso = m.passo; zLink(); };
      zAplicar();
      zModelo.onchange = zAplicar;
      zTexto.oninput = zLink;
      zAbrir.onclick = function () { zConf.hidden = false; };
      document.getElementById('zNao').onclick = function () { zConf.hidden = true; };
      document.getElementById('zReg').onclick = function (e) {
        var b = e.target; b.disabled = true;
        registrarEnvioZap(l, zTexto.value, zPasso || 'Ver se respondeu').then(depoisDeRegistrar)
          .catch(function (err) { b.disabled = false; document.getElementById('zErro').textContent = err.message; });
      };
    }

    // Rascunho de resposta com IA
    var bIA = document.getElementById('bIA');
    if (bIA) bIA.onclick = function () {
      var box = document.getElementById('iaBox');
      bIA.disabled = true; bIA.textContent = 'Lendo a conversa…';
      box.innerHTML = '<p class="sub">Lendo a conversa…</p>';
      abrirPainel('pIA');
      api('/crm-zelus/leads/' + l.id + '/rascunho', { method: 'POST' })
        .then(function (r) {
          bIA.disabled = false; bIA.textContent = 'Sugerir outra resposta';
          var ehZap = r.canal === 'whatsapp';
          box.innerHTML = '<div class="ia">' +
            '<div class="ia-resumo"><span class="ia-tag">' + esc(INTENCAO[r.intencao] || 'Resposta') + '</span> ' + esc(r.resumo) + '</div>' +
            '<label for="iaTexto">Rascunho para ' + (ehZap ? 'WhatsApp' : 'e-mail') + ' (revise antes de enviar)</label>' +
            '<textarea id="iaTexto" style="min-height:' + (ehZap ? 120 : 220) + 'px">' + esc(r.texto) + '</textarea>' +
            '<p class="sub">Próximo passo sugerido: ' + esc(r.proximo_passo) + ', ' + dataBr(maisDiasUteis(hoje(), r.proximo_em_dias || 0)) + '. Já deixei preenchido em "Anotar contato".</p>' +
            '<div class="resp-botoes">' +
            (ehZap && zap ? '<a class="btn cyan" id="iaZap" target="_blank" rel="noopener" href="#">Abrir no WhatsApp</a>' : '') +
            (!ehZap ? '<button type="button" class="btn cyan" id="iaEmail">Usar no e-mail</button>' : '') +
            '<button type="button" class="btn claro" id="iaCopiar">Copiar</button></div></div>';
          var iaTexto = document.getElementById('iaTexto');
          var em = maisDiasUteis(hoje(), r.proximo_em_dias || 0);
          if (!passoMexido) { iPasso.value = r.proximo_passo; iData.value = em; }
          var iaZap = document.getElementById('iaZap');
          if (iaZap) {
            var atual = function () { iaZap.href = zapComTexto(zapNumero(l), iaTexto.value); };
            atual(); iaTexto.oninput = atual;
            iaZap.onclick = function () {
              // depois de mandar, é só clicar em Registrar: canal e resultado já ficam certos
              canal = 'whatsapp';
              camada.querySelectorAll('#canais button').forEach(function (x) { x.classList.toggle('on', x.dataset.c === 'whatsapp'); });
              iRes.value = 'conversou';
              document.getElementById('iNota').value = 'Respondi: ' + iaTexto.value;
              abrirPainel('pReg');
            };
          }
          var iaEmail = document.getElementById('iaEmail');
          if (iaEmail) iaEmail.onclick = function () {
            var mA = document.getElementById('mAssunto'), mT = document.getElementById('mTexto');
            if (mA && mT) {
              if (r.assunto) mA.value = r.assunto;
              mT.value = iaTexto.value;
              document.getElementById('mPasso').value = r.proximo_passo;
              document.getElementById('mData').value = em;
            }
            abrirPainel('pEmail');
          };
          document.getElementById('iaCopiar').onclick = function (ev) {
            var b = ev.target;
            (navigator.clipboard ? navigator.clipboard.writeText(iaTexto.value) : Promise.reject())
              .then(function () { b.textContent = 'Copiado!'; setTimeout(function () { b.textContent = 'Copiar'; }, 1800); })
              .catch(function () { iaTexto.select(); });
          };
        })
        .catch(function (err) { bIA.disabled = false; bIA.textContent = 'Sugerir resposta com IA'; box.innerHTML = '<div class="erro">' + esc(err.message) + '</div>'; });
    };

    camada.querySelectorAll('#canais button').forEach(function (b) {
      b.onclick = function () {
        canal = b.dataset.c;
        camada.querySelectorAll('#canais button').forEach(function (x) { x.classList.toggle('on', x === b); });
        if (canal === 'whatsapp' || canal === 'email') { document.getElementById('iRes').value = 'enviado'; sugerirPasso(); }
      };
    });

    // Quem é quem e promessa: só quando houve conversa.
    var falouCom = '', prometeu = '';
    var CONVERSOU = { conversou: 1, interessado: 1, pediu_retorno: 1, demo_marcada: 1, proposta_enviada: 1 };
    var houveConversa = function () { return !!CONVERSOU[document.getElementById('iRes').value]; };
    var val = function (id) { return document.getElementById(id).value.trim(); };
    var mostrarPessoas = function () {
      var sim = houveConversa(), vai = sim && prometeu;
      document.getElementById('iPessoas').hidden = !sim;
      document.getElementById('iDecide').hidden = falouCom !== 'equipe';
      document.getElementById('bReg').textContent = vai ? 'Salvar e mandar agora' : 'Salvar contato';
      document.getElementById('iAviso').hidden = !vai;
    };
    var escolher = function (caixa, atributo, aoEscolher) {
      var bts = camada.querySelectorAll('#' + caixa + ' button');
      bts.forEach(function (b) {
        b.onclick = function () {
          bts.forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
          aoEscolher(b.dataset[atributo]); sugerirPasso();
        };
      });
    };
    escolher('iQuem', 'q', function (v) {
      falouCom = v;
      var n = document.getElementById('iNome');
      if (v === 'decide' && !n.value) n.value = l.quem_decide || '';
      else if (v === 'equipe' && n.value === l.quem_decide) n.value = '';
    });
    escolher('iProm', 'p', function (v) { prometeu = v; });
    ['dNome', 'dHora'].forEach(function (id) { document.getElementById(id).oninput = function () { sugerirPasso(); }; });

    // Próximo passo: preenchido pela sugestão do resultado (pode editar); recusa e fechamento não pedem.
    var iRes = document.getElementById('iRes'), iPasso = document.getElementById('iPasso'), iData = document.getElementById('iData');
    var passoMexido = false;
    iPasso.oninput = iData.oninput = function () { passoMexido = true; };
    var sugerirPasso = function () {
      mostrarPessoas();
      if (passoMexido) return;
      var sg = sugestao(iRes.value);
      if (iRes.value === 'conversou' || iRes.value === 'interessado') {
        if (prometeu) sg = { passo: 'Mandar o ' + nomeCanal(prometeu) + ' prometido', em: hoje() };
        else if (falouCom === 'equipe') sg = { passo: passoFalarDecisor(val('dNome'), val('dHora')), em: maisDiasUteis(hoje(), 1) };
        else if (falouCom === 'decide') sg = { passo: 'Marcar a demonstração', em: maisDiasUteis(hoje(), 1) };
      }
      // Em teste, o roteiro já sabe qual é a próxima ligação.
      if (l.status === 'em_teste' && !prometeu && st.teste && st.teste.id === l.id && st.teste.proximo && ['conversou', 'interessado', 'enviado', 'em_teste'].indexOf(iRes.value) >= 0) sg = st.teste.proximo;
      iPasso.value = sg ? sg.passo : '';
      iData.value = sg ? sg.em : '';
    };
    iRes.addEventListener('change', sugerirPasso);
    sugerirPasso();
    var virouCliente = function () {
      var s = document.getElementById('iStatus').value;
      return l.status !== 'fechou' && (s ? s === 'fechou' : iRes.value === 'fechou');
    };
    var motivo = ligarMotivo(document.getElementById('iMotivo'));
    var disseNao = function () { var s = document.getElementById('iStatus').value; return s ? s === 'sem_interesse' : iRes.value === 'sem_interesse'; };
    var mostrarVenda = function () { document.getElementById('iVenda').hidden = !virouCliente(); document.getElementById('iMotivo').hidden = !disseNao(); };
    iRes.addEventListener('change', mostrarVenda);
    document.getElementById('iStatus').addEventListener('change', mostrarVenda);
    var iPlano = document.getElementById('iPlano'), iCiclo = document.getElementById('iCiclo'), iValor = document.getElementById('iValor');
    iPlano.onchange = iCiclo.onchange = function () { var v = valorFaixa(iPlano.value, iCiclo.value); if (v != null && iCiclo.value) iValor.value = v; };

    // A etapa muda pelo mesmo formulário do quadro, que pede o motivo ou o plano e guarda no histórico.
    var dadosMexidos = false;
    camada.querySelector('.f-dados').addEventListener('input', function () { dadosMexidos = true; });
    document.getElementById('bEtapa').onclick = function () {
      if (dadosMexidos) { document.getElementById('eErro').textContent = 'Salve as alterações antes de mudar a etapa.'; return; }
      moverCartao(l.id, '', true);
    };
    camada.querySelectorAll('[data-salvar]').forEach(function (b) { b.onclick = function () { document.getElementById('bSalvar').click(); }; });
    var abrirPrometido = function () { abrirPainel(promZap && document.getElementById('pZap') ? 'pZap' : 'pEmail'); };
    if (prom) {
      document.getElementById('bMandar').onclick = abrirPrometido;
      camada.querySelectorAll('[data-depois]').forEach(function (b) { b.onclick = function () { if (!proximoDaCorrida(l.id)) abrirPainel(''); }; });
      document.getElementById('bNaoVou').onclick = function (e) {
        if (!confirm('Tirar esta promessa da lista sem mandar a mensagem?')) return;
        var b = e.target, body = { prometido_canal: null };
        if (passoEhMandar(l)) { var dp = depoisDoPrometido(l); body.proximo_passo = dp.passo; body.proximo_em = dp.em; }
        b.disabled = true;
        api('/crm-zelus/leads/' + l.id, { method: 'PATCH', body: body })
          .then(function (lead) { atualizarLocal(lead); refrescarFundo(); if (!proximoDaCorrida(l.id)) desenharFicha(lead, hist, msgs); })
          .catch(function (err) { b.disabled = false; document.getElementById('promErro').textContent = err.message; });
      };
    }
    var bTratada = document.getElementById('bTratada');
    if (bTratada) bTratada.onclick = function () {
      marcarTratada(l.id, bTratada).then(function () { l.resposta_pendente_em = null; if (!proximoDaCorrida(l.id)) desenharFicha(l, hist, msgs); });
    };

    var mModelo = document.getElementById('mModelo');
    if (mModelo) {
      var mAssunto = document.getElementById('mAssunto'), mTexto = document.getElementById('mTexto'), mexeu = false;
      var aplicar = function () { var p = preencherModelo(mModelo.value, l); mAssunto.value = p.assunto; mTexto.value = p.texto; mexeu = false; };
      aplicar();
      mTexto.oninput = mAssunto.oninput = function () { mexeu = true; };
      var anterior = mModelo.value;
      mModelo.onchange = function () {
        if (mexeu && !confirm('Trocar o modelo apaga o que você escreveu. Continuar?')) { mModelo.value = anterior; return; }
        anterior = mModelo.value; aplicar();
      };
      document.getElementById('bEnviar').onclick = function (e) {
        var b = e.target, erro = document.getElementById('mErro');
        var body = {
          para: document.getElementById('mPara').value.trim(),
          assunto: mAssunto.value.trim(),
          texto: mTexto.value.trim(),
          proximo_passo: document.getElementById('mPasso').value.trim() || null,
          proximo_em: document.getElementById('mData').value || null,
        };
        if (!body.para || !body.assunto || !body.texto) { erro.textContent = 'Preencha para quem, o assunto e a mensagem.'; return; }
        if (!confirm('Enviar este e-mail para ' + body.para + '?')) return;
        b.disabled = true; b.textContent = 'Enviando…'; erro.textContent = '';
        api('/crm-zelus/leads/' + l.id + '/email', { method: 'POST', body: body })
          .then(function (r) { contarNaSemana('email', 'enviado'); depoisDeRegistrar(r); })
          .catch(function (err) { b.disabled = false; b.textContent = 'Enviar e-mail'; erro.textContent = err.message; });
      };
    }

    var faixa = document.getElementById('eFaixa'), ciclo = document.getElementById('eCiclo'), valor = document.getElementById('eValor');
    var sugerir = function () { var v = valorFaixa(faixa.value, ciclo.value); if (v != null) valor.value = v; };
    faixa.onchange = sugerir; ciclo.onchange = sugerir;

    document.getElementById('bReg').onclick = function (e) {
      var b = e.target; b.disabled = true;
      var body = {
        canal: canal,
        resultado: document.getElementById('iRes').value,
        nota: document.getElementById('iNota').value,
        proximo_passo: document.getElementById('iPasso').value.trim() || null,
        proximo_em: document.getElementById('iData').value || null,
      };
      var s = document.getElementById('iStatus').value;
      if (s) body.status = s;
      if (houveConversa()) {
        if (!falouCom && (canal === 'ligacao' || canal === 'visita')) {
          b.disabled = false;
          document.getElementById('iErro').textContent = 'Marque com quem você falou: quem decide ou a recepção.';
          return;
        }
        if (falouCom) { body.falou_com = falouCom; body.falou_nome = val('iNome'); }
        if (falouCom === 'equipe') { body.quem_decide = val('dNome'); body.quem_decide_horario = val('dHora'); body.quem_decide_telefone = val('dTel'); }
        if (prometeu) body.prometeu = prometeu;
      }
      var encerra = ENCERRA[body.resultado] || s === 'sem_interesse' || s === 'descartado' || s === 'fechou';
      if (!encerra && (!body.proximo_passo || !body.proximo_em)) {
        b.disabled = false;
        document.getElementById('iErro').textContent = 'Preencha o próximo passo e a data, para o contato não sumir dos Retornos.';
        return;
      }
      if (disseNao()) {
        var m = motivo();
        if (!m) { b.disabled = false; document.getElementById('iErro').textContent = 'Escolha o motivo do "não".'; return; }
        body.motivo_nao = m.motivo_nao; body.sistema_atual = m.sistema_atual; body.nota = (m.nota + ' ' + body.nota).trim();
      }
      if (virouCliente() && (!iPlano.value || !iCiclo.value || !iValor.value)) {
        b.disabled = false;
        document.getElementById('iErro').textContent = 'Preencha o plano, o pagamento e o valor.';
        return;
      }
      // O plano entra antes: se o registro falhar, a pessoa tenta de novo sem perder nada.
      var venda = virouCliente()
        ? api('/crm-zelus/leads/' + l.id, { method: 'PATCH', body: { faixa: iPlano.value, ciclo: iCiclo.value, valor: Number(iValor.value) } })
        : Promise.resolve();
      venda.then(function () { return api('/crm-zelus/leads/' + l.id + '/interacoes', { method: 'POST', body: body }); })
        .then(function (r) { contarNaSemana(body.canal, body.resultado); depoisDeRegistrar(r, !!r.lead.prometido_canal && !!body.prometeu); })
        .catch(function (err) { b.disabled = false; document.getElementById('iErro').textContent = err.message; });
    };

    document.getElementById('bSalvar').onclick = function (e) {
      var b = e.target; b.disabled = true;
      var v = valor.value;
      var body = {
        contato: val('eContato') || null,
        quem_decide: val('eDecide') || null,
        quem_decide_horario: val('eHorario') || null,
        quem_decide_telefone: val('eDecTel') || null,
        falou_decisor: document.getElementById('eFalou').checked,
        // faixa antiga (por número de pets) não está mais na lista: mantém a que estava
        faixa: faixa.value || (l.faixa && valorFaixa(l.faixa, 'mensal') == null ? l.faixa : null),
        ciclo: ciclo.value || null,
        valor: v === '' ? null : Number(v),
        observacao: document.getElementById('eObs').value.trim() || null,
        telefone: document.getElementById('eTel').value.trim() || null,
        email: document.getElementById('eEmail').value.trim() || null,
        celular: document.getElementById('eCel').checked,
      };
      api('/crm-zelus/leads/' + l.id, { method: 'PATCH', body: body })
        .then(function (lead) {
          atualizarLocal(lead); refrescarFundo();
          if (['contato', 'quem_decide', 'quem_decide_horario', 'quem_decide_telefone', 'falou_decisor'].some(function (k) { return (lead[k] || '') !== (l[k] || ''); })) { desenharFicha(lead, hist, msgs); return; }
          document.getElementById('fChip').innerHTML = chip(lead.status);
          dadosMexidos = false; document.getElementById('eErro').textContent = '';
          b.disabled = false; b.textContent = 'Salvo ✓';
          setTimeout(function () { b.textContent = 'Salvar alterações'; }, 1800);
        })
        .catch(function (err) { b.disabled = false; document.getElementById('eErro').textContent = err.message; });
    };
    if (mandar === 'remarcar') {
      // Sem WhatsApp, a ficha abre na conversa: a falta já ficou anotada.
      if (zModelo) { abrirPainel('pZap'); zModelo.value = 'remarcar'; zAplicar(); }
    } else if (mandar && prom) abrirPrometido();
  }

  /** Atualiza a lista atrás da ficha sem fechar a ficha. */
  function refrescarFundo() {
    var ab = st.aberto;
    if (st.aba === 'funil') funil(); else if (st.aba === 'retornos') retornos(); else if (st.aba === 'respostas') respostas(); else if (st.aba === 'hoje') filaHoje(); else if (st.aba === 'contatos') atualizarListaOuTudo();
    var bh = app.querySelector('[data-aba="hoje"]');
    if (bh) bh.innerHTML = abaBadge('Hoje', filaPendente());
    var b = app.querySelector('[data-aba="retornos"]');
    if (b) b.innerHTML = abaBadge('Retornos', retornosPendentes());
    var br = app.querySelector('[data-aba="respostas"]');
    if (br) br.innerHTML = abaBadge('Respostas', respostasPendentes().length, 'novo');
    st.aberto = ab;
  }
  function atualizarListaOuTudo() { if (document.querySelector('.lista')) atualizarLista(); }

  function novaClinica() {
    var camada = document.getElementById('camada');
    camada.innerHTML = '<div class="fundo"></div><aside class="ficha"><header><h2>Nova clínica</h2><button class="fechar" aria-label="Fechar">×</button></header>' +
      '<section><label for="nNome">Nome</label><input type="text" id="nNome">' +
      '<div class="duas"><div><label for="nTel">Telefone</label><input type="text" id="nTel"></div><div><label for="nEmail">E-mail</label><input type="text" id="nEmail"></div></div>' +
      '<label class="chk" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="nCel"> Celular (tem WhatsApp)</label>' +
      '<div class="duas"><div><label for="nBairro">Bairro</label><input type="text" id="nBairro"></div><div><label for="nCidade">Cidade</label><input type="text" id="nCidade" value="São Paulo"></div></div>' +
      '<label for="nInsta">Instagram</label><input type="text" id="nInsta">' +
      '<label for="nObs">Observação</label><textarea id="nObs" placeholder="Como chegou: indicação, evento…"></textarea>' +
      '<button class="btn cheio" id="bCriar">Incluir</button><div class="erro" id="nErro"></div></section></aside>';
    ligarFechar();
    document.getElementById('bCriar').onclick = function (e) {
      var b = e.target; b.disabled = true;
      var val = function (id) { return document.getElementById(id).value.trim() || undefined; };
      api('/crm-zelus/leads', { method: 'POST', body: { nome: val('nNome') || '', telefone: val('nTel'), email: val('nEmail'), celular: document.getElementById('nCel').checked, bairro: val('nBairro'), cidade: val('nCidade'), instagram: val('nInsta'), observacao: val('nObs') } })
        .then(function (lead) { atualizarLocal(lead); contatos(); abrirFicha(lead.id); })
        .catch(function (err) { b.disabled = false; document.getElementById('nErro').textContent = err.message; });
    };
  }

  // ── painel do administrador ────────────────────────────────────────────
  function painel() {
    var c = document.getElementById('conteudo');
    c.innerHTML = '<div class="carregando">Montando o painel…</div>';
    api('/crm-zelus/painel').then(function (r) {
      st.leads = r.leads;
      var dias = st.painelDias;
      var desde = Date.now() - dias * 86400000;
      var todas = r.interacoes.filter(function (i) { return new Date(i.created_at).getTime() >= desde; });
      var ints = todas.filter(function (i) { return i.usuario || ehDrigo(i); });
      var respostas = todas.filter(function (i) { return i.resultado === 'respondeu'; }).length;
      var clinicas = {};
      ints.forEach(function (i) { if (i.lead) clinicas[i.lead.id] = 1; });
      var conta = function (st_) { return st.leads.filter(function (l) { return l.status === st_; }).length; };
      var fechados = st.leads.filter(function (l) { return l.status === 'fechou'; });
      var mrr = fechados.reduce(function (s, l) { var v = Number(l.valor || 0); return s + (l.ciclo === 'anual' ? v / 12 : v); }, 0);
      var conversas = ints.filter(function (i) { return ['conversou', 'interessado', 'pediu_retorno', 'demo_marcada', 'em_teste', 'fechou', 'sem_interesse'].indexOf(i.resultado) >= 0; }).length;

      // tentativas por dia (14 dias)
      var porDia = [];
      for (var d = 13; d >= 0; d--) {
        var dia = new Date(Date.now() - 3 * 3600000 - d * 86400000).toISOString().slice(0, 10);
        porDia.push([dia, 0]);
      }
      ints.forEach(function (i) {
        var dia = new Date(new Date(i.created_at).getTime() - 3 * 3600000).toISOString().slice(0, 10);
        porDia.forEach(function (p) { if (p[0] === dia) p[1]++; });
      });
      var max = Math.max.apply(null, porDia.map(function (p) { return p[1]; }).concat([1]));

      // por pessoa. Venda só conta para quem é cliente hoje, uma vez por clínica.
      var cliente = {};
      fechados.forEach(function (l) { cliente[l.id] = 1; });
      var pessoas = {};
      ints.forEach(function (i) {
        var n = i.usuario ? i.usuario.nome : 'Drigo';
        var p = pessoas[n] = pessoas[n] || { t: 0, conv: 0, demo: 0, prop: 0, fech: {}, ult: '' };
        p.t++;
        if (['conversou', 'interessado', 'pediu_retorno'].indexOf(i.resultado) >= 0) p.conv++;
        if (i.resultado === 'demo_marcada') p.demo++;
        if (i.resultado === 'proposta_enviada' || i.status_depois === 'proposta_enviada') p.prop++;
        if (i.resultado === 'fechou' && i.lead && cliente[i.lead.id]) p.fech[i.lead.id] = 1;
        if (!p.ult || i.created_at > p.ult) p.ult = i.created_at;
      });

      // resultados
      var res = {};
      ints.forEach(function (i) { res[i.resultado] = (res[i.resultado] || 0) + 1; });

      var funil = STATUS.map(function (s) { return [s[1], conta(s[0])]; });
      var maxF = Math.max.apply(null, funil.map(function (f) { return f[1]; }).concat([1]));

      c.innerHTML = '<div id="trava"></div><h2 class="titulo-aba pn-sec">Atividade</h2>' +
        '<div class="resumo">' + [7, 30, 90].map(function (n) { return '<button data-d="' + n + '" class="' + (n === dias ? 'on' : '') + '">Últimos ' + n + ' dias</button>'; }).join('') + '</div>' +
        '<div class="kpis">' +
        kpi(ints.length, 'tentativas no período') +
        kpi(Object.keys(clinicas).length, 'clínicas trabalhadas') +
        kpi(conversas, 'conversas') +
        kpi(respostas, 'respostas por e-mail') +
        kpi(conta('demo_marcada'), 'demonstrações marcadas') +
        kpi(conta('proposta_enviada'), 'propostas enviadas') +
        kpi(conta('em_teste'), 'em teste') +
        kpi(fechados.length, 'converteram') +
        kpi(brl(mrr), 'receita mensal dos clientes') +
        '</div>' +
        '<div class="cards"><div>' +
        semanasHtml(r.interacoes, cliente) +
        '<div class="card"><h3>Tentativas por dia (14 dias)</h3><div class="barras">' + porDia.map(function (p) {
          return '<div><em>' + (p[1] || '') + '</em><i style="height:' + Math.round(p[1] / max * 100) + '%"></i><small>' + dataBr(p[0]) + '</small></div>';
        }).join('') + '</div></div>' +
        '<div class="card"><h3>Por pessoa</h3><table class="tab"><thead><tr><th>Quem</th><th>Tentativas</th><th>Conversas</th><th>Demos</th><th>Propostas</th><th>Converteu</th><th>Última</th></tr></thead><tbody>' +
        (Object.keys(pessoas).length ? Object.keys(pessoas).map(function (n) {
          var p = pessoas[n];
          return '<tr><td>' + esc(n) + '</td><td>' + p.t + '</td><td>' + p.conv + '</td><td>' + p.demo + '</td><td>' + p.prop + '</td><td>' + Object.keys(p.fech).length + '</td><td>' + quando(p.ult) + '</td></tr>';
        }).join('') : '<tr><td colspan="7" class="sub">Nenhuma tentativa no período.</td></tr>') + '</tbody></table></div>' +
        '<div class="card"><h3>Como foram as tentativas</h3><table class="tab"><tbody>' +
        (Object.keys(res).length ? Object.keys(res).sort(function (a, b) { return res[b] - res[a]; }).map(function (k) { return '<tr><td>' + esc(rotulo(RESULTADOS, k)) + '</td><td>' + res[k] + '</td></tr>'; }).join('') : '<tr><td class="sub">Nada ainda.</td></tr>') +
        '</tbody></table></div>' +
        '<div class="card"><h3>Funil (todas as clínicas)</h3><div class="funil">' + funil.map(function (f) {
          return '<div><span>' + esc(f[0]) + '</span><i style="width:' + Math.max(2, Math.round(f[1] / maxF * 100)) + '%"></i><b>' + f[1] + '</b></div>';
        }).join('') + '</div></div>' +
        '</div><div>' +
        '<div class="card"><h3>Últimas atividades</h3><ul class="feed">' + (todas.length ? todas.slice(0, 80).map(function (i) {
          return '<li' + (ehDrigo(i) ? ' class="drigo"' : '') + '><div class="sub">' + quando(i.created_at) + ' · ' + esc(i.usuario ? i.usuario.nome : ehDrigo(i) ? 'Drigo' : 'Clínica') + ' · ' + esc(rotulo(CANAIS, i.canal)) + '</div>' +
            (i.lead ? '<a data-id="' + esc(i.lead.id) + '">' + esc(i.lead.nome) + '</a> ' : '') + '<span>' + esc(rotulo(RESULTADOS, i.resultado)) + '</span>' +
            (i.email_assunto ? '<div>E-mail: ' + esc(i.email_assunto) + '</div>' : (i.nota ? '<div>' + esc(i.nota) + '</div>' : '')) + '</li>';
        }).join('') : '<li class="sub">Nenhuma atividade no período.</li>') + '</ul></div>' +
        (fechados.length ? '<div class="card"><h3>Clientes convertidos</h3><table class="tab"><tbody>' + fechados.map(function (l) {
          return '<tr><td><a data-id="' + esc(l.id) + '" style="cursor:pointer;font-weight:700">' + esc(l.nome) + '</a></td><td>' + esc(rotulo(FAIXAS.map(function (x) { return [x[0], x[1]]; }), l.faixa)) + ' · ' + esc(l.ciclo || '') + '</td><td>' + (l.valor != null ? brl(l.valor) : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '') +
        '</div></div>';
      c.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { st.painelDias = Number(b.dataset.d); painel(); }; });
      ondeTrava();
      c.querySelectorAll('a[data-id]').forEach(function (a) { a.onclick = function () { abrirFicha(a.dataset.id); }; });
    }).catch(function (err) { c.innerHTML = '<div class="carregando">' + esc(err.message) + '</div>'; });
  }
  // Onde a venda trava: quantas clínicas chegaram a cada etapa ou foram além, sobre a etapa de cima.
  var PASSOS_VENDA = [
    ['Procuradas'],
    ['Conversaram', 'conseguir a primeira conversa', 'procuradas ainda não responderam', 'Procuradas, sem resposta'],
    ['Falou com quem decide', 'chegar em quem decide', 'em conversa ainda não chegaram em quem decide', 'Em conversa, falta quem decide'],
    ['Demonstração feita', 'fazer a demonstração', 'já falaram com quem decide e ainda não viram o sistema', 'Falta a demonstração'],
    ['Teste grátis', 'começar o teste', 'viram a demonstração e ainda não começaram o teste', 'Viram a demonstração, sem teste'],
    ['Converteram', 'fechar depois do teste', 'testaram e ainda não viraram clientes', 'Testaram, sem fechar'],
  ];
  var DECISOR_DESDE = '2026-12-30'; // antes disso o CRM não guardava com quem foi a conversa
  function ondeTrava() {
    var caixa = document.getElementById('trava'), dias = st.funilDias;
    var topo = '<div class="fun-topo"><h2 class="titulo-aba">Onde a venda trava</h2><div class="resumo">' +
      [[30, 'Últimos 30 dias'], [90, '90 dias'], [0, 'Tudo']].map(function (x) { return '<button type="button" data-tv="' + x[0] + '" class="' + (x[0] === dias ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>';
    var ligar = function () { caixa.querySelectorAll('[data-tv]').forEach(function (b) { b.onclick = function () { st.funilDias = Number(b.dataset.tv); ondeTrava(); }; }); };
    if (!caixa.innerHTML) { caixa.innerHTML = topo + '<p class="sub">Contando…</p>'; ligar(); }
    api('/crm-zelus/painel/funil?dias=' + dias).then(function (r) {
      if (!document.body.contains(caixa) || st.funilDias !== dias) return;
      var n = [0, 0, 0, 0, 0, 0], etapa = {};
      r.itens.forEach(function (x) { etapa[x.id] = x.etapa; for (var k = 0; k < x.etapa; k++) n[k]++; });
      var semDecisor = !r.desde || diaDe(r.desde) < DECISOR_DESDE;
      var taxa = n.map(function (v, k) { return k && n[k - 1] >= 10 && !(k === 2 && semDecisor) ? v / n[k - 1] : null; });
      var pior = -1; taxa.forEach(function (t, k) { if (t != null && t < 1 && (pior < 0 || t < taxa[pior])) pior = k; });
      var ver = pior < 0 ? [] : st.leads.filter(function (l) { return etapa[l.id] === pior && !FINAL[l.status]; });
      var comNome = pior === 2 ? ver.filter(function (l) { return l.quem_decide; }) : [];
      var lista = comNome.length ? comNome : ver, naos = st.leads.filter(function (l) { return l.status === 'sem_interesse' && etapa[l.id]; });
      var mot = MOTIVOS.map(function (m) { return [m[1], naos.filter(function (l) { return l.motivo_nao === m[0]; }).length]; }).filter(function (m) { return m[1]; }).sort(function (a, b) { return b[1] - a[1]; });
      var semMotivo = naos.filter(function (l) { return !l.motivo_nao; }).length, maxM = Math.max.apply(null, mot.map(function (m) { return m[1]; }).concat([1]));
      if (semMotivo) mot.push(['Sem motivo anotado', semMotivo, 1]);
      var sis = {}; naos.forEach(function (l) { if (l.sistema_atual) sis[l.sistema_atual] = (sis[l.sistema_atual] || 0) + 1; });
      caixa.innerHTML = topo + '<div class="card tv">' + PASSOS_VENDA.map(function (p, k) {
        var cem = taxa[k] == null ? '' : taxa[k] * 100, txt = cem === '' ? '' : (cem > 0 && cem < 1 ? 'Menos de 1' : Math.round(cem)) + ' de cada 100';
        return '<div class="tv-l' + (k === pior ? ' pior' : '') + '"><span>' + p[0] + '</span><div class="tv-b"><i style="width:' + (n[0] ? n[k] / n[0] * 100 : 0) + '%' + (n[k] ? '' : ';min-width:0') + '"></i><b' + (n[0] && n[k] / n[0] > .08 ? ' class="dentro"' : ' style="left:calc(' + (n[0] ? n[k] / n[0] * 100 : 0) + '% + 8px)"') + '>' + n[k] + '</b></div>' +
          '<em>' + (!k ? '' : k === 2 && semDecisor ? 'Marcado só desde 30/12' : taxa[k] == null ? 'Cedo para concluir' : txt + (k === pior ? ': trava aqui' : '')) + '</em></div>';
      }).join('') + '</div>' +
        (pior > 0 ? '<div class="t-alerta"><span><b>O maior aperto está em ' + PASSOS_VENDA[pior][1] + '.</b> ' + ver.length + (ver.length === 1 ? ' clínica' : ' clínicas') + ' ' + PASSOS_VENDA[pior][2] + '.' +
          (comNome.length ? ' Você tem o nome de quem decide em ' + comNome.length + '.' : '') + (lista.length ? ' <button type="button" class="link" id="bVerTrava">' + (lista.length === 1 ? 'Ver a clínica' : 'Ver as ' + lista.length + ' clínicas') + '</button>' : '') + '</span></div>' : '') +
        '<div class="card tv-nao"><h3>Por que disseram não <span class="sub">(' + naos.length + ')</span></h3>' + (mot.length ? mot.map(function (m) {
          return '<div class="tv-m' + (m[2] ? ' vazio-m' : '') + '"><span>' + esc(m[0]) + '</span><b>' + m[1] + '</b>' + (m[2] ? '' : '<i><u style="width:' + m[1] / maxM * 100 + '%"></u></i>') + '</div>';
        }).join('') : '<p class="sub">Ninguém disse não neste período.</p>') +
        (Object.keys(sis).length ? '<p class="sub">Sistemas citados: ' + esc(Object.keys(sis).sort(function (a, b) { return sis[b] - sis[a]; }).map(function (k) { return k + ' (' + sis[k] + ')'; }).join(', ')) + '</p>' : '') + '</div>' +
        '<p class="sub">Cada conta sai da etapa de cima e inclui quem já foi além dela. Se a etapa de cima tiver menos de 10 clínicas, o painel mostra só a quantidade. Descartadas ficam fora.</p>';
      ligar();
      var bv = document.getElementById('bVerTrava');
      if (bv) bv.onclick = function () {
        var ids = {}; lista.forEach(function (l) { ids[l.id] = 1; });
        for (var k in st.filtro) st.filtro[k] = typeof st.filtro[k] === 'boolean' ? false : '';
        st.filtro.ids = ids; st.filtro.idsRotulo = PASSOS_VENDA[pior][3]; st.aba = 'contatos'; st.limite = 100; render();
      };
    }).catch(function (err) { if (document.body.contains(caixa)) { caixa.innerHTML = topo + '<p class="sub">' + esc(err.message) + '</p>'; ligar(); } });
  }
  // Painel semanal: cada semana (segunda a domingo) com o que a equipe fez e o que andou no funil.
  // Demonstração, proposta, teste e fechamento contam clínicas diferentes que chegaram à etapa na semana.
  function semanasHtml(interacoes, cliente) {
    var seg = function (iso) {
      var d = new Date(new Date(iso).getTime() - 3 * 3600000); d.setUTCHours(12, 0, 0, 0);
      d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10);
    };
    var sem = {};
    var nova = function () { return { t: 0, conv: 0, real: 0, auto: 0, demo: {}, prop: {}, teste: {}, fech: {} }; };
    interacoes.forEach(function (i) {
      var k = seg(i.created_at), s = sem[k] = sem[k] || nova();
      var lead = i.lead && i.lead.id;
      if (i.usuario || ehDrigo(i)) {
        if (i.resultado !== 'resposta_automatica' && i.resultado !== 'respondeu') s.t++;
      }
      if (i.usuario && ['conversou', 'interessado', 'pediu_retorno', 'demo_marcada', 'proposta_enviada', 'em_teste', 'fechou', 'sem_interesse'].indexOf(i.resultado) >= 0) s.conv++;
      if (!i.usuario && (i.resultado === 'respondeu' || i.resultado === 'interessado')) s.real++;
      if (i.resultado === 'resposta_automatica') s.auto++;
      if (lead && i.status_depois === 'demo_marcada') s.demo[lead] = 1;
      if (lead && i.status_depois === 'proposta_enviada') s.prop[lead] = 1;
      if (lead && i.status_depois === 'em_teste') s.teste[lead] = 1;
      if (lead && cliente[lead] && i.status_depois === 'fechou') s.fech[lead] = 1;
    });
    var ks = Object.keys(sem).sort().reverse().slice(0, 5);
    var n = function (o) { return Object.keys(o).length; };
    return '<div class="card"><h3>Semana a semana</h3><table class="tab"><thead><tr><th>Semana</th><th>Tentativas</th><th>Conversas</th><th>Respostas reais</th><th>Automáticas</th><th>Demos</th><th>Propostas</th><th>Testes</th><th>Converteu</th></tr></thead><tbody>' +
      (ks.length ? ks.map(function (k) {
        var s = sem[k];
        return '<tr><td>' + dataBr(k) + '</td><td>' + s.t + '</td><td>' + s.conv + '</td><td>' + s.real + '</td><td>' + s.auto + '</td><td>' + n(s.demo) + '</td><td>' + n(s.prop) + '</td><td>' + n(s.teste) + '</td><td>' + n(s.fech) + '</td></tr>';
      }).join('') : '<tr><td colspan="9" class="sub">Nada no período.</td></tr>') +
      '</tbody></table><p class="sub" style="margin:8px 0 0">Semana começa na segunda. A semana mais antiga pode estar incompleta (o painel lê até 90 dias).</p></div>';
  }
  function kpi(v, t) { return '<div class="kpi"><b>' + esc(v) + '</b><span>' + esc(t) + '</span></div>'; }

  // ── início ─────────────────────────────────────────────────────────────
  if (st.token) carregar(); else telaLogin();
})();
