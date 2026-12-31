'use strict';
// Perfil "zelus-vet" do WhatsApp do Drigo (desde 26/11/2026).
//
// O número (11) 5039-9353 deixou de atender a Máquina de Decisões e passou a ser o WhatsApp comercial do
// Zelus Vet: o Drigo apresenta o sistema às clínicas veterinárias da prospecção e leva quem tem interesse ao
// teste grátis, à demonstração ou ao plano anual. O chat do site (maquina.finderlab.com.br e a Home
// da Finder Lab) segue com o prompt da Máquina; só o WhatsApp usa este perfil.
//
// Tudo o que o modelo lê neste perfil sai daqui e de knowledge/zelus-vet.md: nada do prompt da Máquina
// (inscrição, pagamento, termos da imersão) entra nas conversas com as clínicas.

const fs = require('fs');
const path = require('path');

const PERFIL = 'zelus-vet';
const ORIGEM_CLINICAS = 'Clínicas Vet SP';
// O Vet Friday acaba em 31/12/2026 (dia inteiro, horário de Brasília). Depois disso o Drigo para de oferecer
// sozinho: some da base, das instruções, e os textos de abertura e follow-up que citam a oferta não saem mais.
const VET_FRIDAY_ATE = '2026-12-31';
const hojeBrasilia = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const vetFridayAtivo = (dia = hojeBrasilia()) => dia <= VET_FRIDAY_ATE;
// O lembrete de quem parou de responder vale até lá.
const ULTIMO_DIA_FOLLOWUP = '2026-12-31';

// Na base, {{ate31}}...{{/ate31}} vale durante o Vet Friday e {{depois31}}...{{/depois31}} depois dele.
const BASE = fs.readFileSync(path.join(__dirname, '..', 'knowledge', 'zelus-vet.md'), 'utf8');
function montarPrompt(dia) {
  const [fica, sai] = vetFridayAtivo(dia) ? ['ate31', 'depois31'] : ['depois31', 'ate31'];
  return BASE
    .replace(new RegExp(`\\{\\{${sai}\\}\\}[\\s\\S]*?\\{\\{/${sai}\\}\\}`, 'g'), '')
    .replace(new RegExp(`\\{\\{/?${fica}\\}\\}`, 'g'), '');
}

// Texto igual ao do template aprovado pela Meta (NOME_MODELO). É o que fica gravado na
// conversa para o Drigo saber o que a clínica recebeu. {{1}} = nome da clínica.
const TEXTO_CONVITE = [
  'Oi, pessoal da {{1}}! Tudo bem?',
  '',
  'Aqui é o Drigo, do Zelus Vet. Queria apresentar uma solução que pode mudar bastante a rotina de vocês.',
  '',
  'Uma pergunta: quanto tempo do dia de vocês vai em prontuário, exames e tarefas administrativas?',
  '',
  'O Zelus Vet nasceu para resolver isso.',
  '',
  'O veterinário conversa com o paciente, a IA estrutura o prontuário e ele só precisa revisar e assinar. Quem já utiliza relata uma economia de 8 a 10 minutos por consulta.',
  '',
  'E não para por aí. A clínica também tem, em um único sistema:',
  '🐾 Histórico dos pacientes, com a evolução dos exames e dos marcadores.',
  '📅 Agenda, financeiro, estoque e notas fiscais.',
  '📱 App para os tutores, com receitas, exames e lembretes, que aproximam o tutor da clínica.',
  '',
  'E tem uma oportunidade especial chegando: a *VET FRIDAY!*',
  'Até 31/12, o plano anual sai por 8 mensalidades, a partir de R$ 66/mês.',
  '',
  'Quero te mostrar como funciona na prática. Podemos marcar uma demonstração rápida?',
  '',
  'Se não quiser receber, responda PARAR.',
].join('\n');
// Sem botões (pedido do Rodrigo, 26/11): a mensagem é texto puro e quem quiser sair escreve PARAR.
// Follow-up (lib/crm-followup-vet.js): texto igual ao do template zelus_vet_fup_v1. Também começa com
// "Oi, pessoal da", então o Drigo trata a conversa a partir dele como a partir da abertura.
const TEXTO_FOLLOWUP = [
  'Oi, pessoal da {{1}}! Aqui é o Drigo, do Zelus Vet. Semana passada mandei uma mensagem sobre o sistema em que a IA escreve o prontuário enquanto o veterinário atende.',
  '',
  'Quem aí cuida do sistema da clínica? Se fizer sentido, mostro em 15 minutos como funciona com os pacientes de vocês. O Vet Friday, anual por 8 mensalidades, vai até 31/12.',
  '',
  'Se não quiser receber, responda PARAR.',
].join('\n');
const BOTOES_CONVITE = [];
// Modelo aprovado na Meta com este texto (o nome muda a cada versão do texto).
const NOME_MODELO = 'zelus_vet_abertura_clinica_v5';

const MINUSCULAS = new Set(['a', 'as', 'o', 'os', 'e', 'de', 'da', 'das', 'do', 'dos', 'em', 'na', 'no', 'para', 'com']);
const SIGLAS = /^(vet|pet|sp|24h|hv|cv|ltda|me|eireli)$/i;

// Nome da clínica para o cumprimento: sem o sufixo de unidade ou endereço que o Google Maps traz
// ("Clínica X - Unidade Y", "Clínica X | Banho e Tosa"), em caixa normal quando veio todo em maiúsculas,
// e curto o bastante para a frase ficar natural. '' se não sobrar nada útil.
const MAX_NOME = 48;
// Começo genérico que pode sair do nome longo: tipo do lugar e "24h"/"24 horas".
const PREFIXO_GENERICO = /^((cl[ií]nica|hospital|centro|consult[óo]rio|espa[çc]o|policl[ií]nica|pronto[- ]atendimento)\s+(m[ée]dico\s+)?(veterin[áa]ri[oa]s?|vet)\b\.?|veterin[áa]ri[oa]|pet\s*shop)(\s*(e|&)\s*(pet\s*shop|banho\s*(e|&)\s*tosa))?(\s+24\s*(h|hs|hrs|horas)\b)?\s*[-:]?\s*/i;
const CONECTIVOS = /^(de|da|do|das|dos|e|&|por|para|com|em|na|no|a|o|-)$/i;

function nomeClinica(nome) {
  let n = String(nome || '').replace(/\s+/g, ' ').trim();
  const partes = n.replace(/\s*\(.*$/, (m) => (n.replace(m, '').trim().length >= 3 ? '' : m)).split(/\s+[-|–—]\s+|(?<=\S)-\s+|\s*\|\s*/).map((x) => x.trim()).filter(Boolean);
  n = partes[0] || '';
  // "Hospital Veterinário 24h - Patinhas de Assis": a primeira parte é só o tipo do lugar, o nome está depois.
  if (partes[1] && n.replace(PREFIXO_GENERICO, '').trim().length < 3) n = partes[1];
  n = n.replace(/[.,;:!]+$/, '').trim();
  if (!/\p{L}/u.test(n)) return '';
  if (n === n.toUpperCase()) {
    n = n.toLowerCase().split(' ').map((p, i) => {
      if (SIGLAS.test(p) && p.length <= 4 && !/^(vet|pet)$/i.test(p)) return p.toUpperCase();
      if (i > 0 && MINUSCULAS.has(p)) return p;
      return p.charAt(0).toUpperCase() + p.slice(1);
    }).join(' ');
  }
  // Nome longo (02/12): primeiro sai o começo genérico ("Clínica Veterinária 24h Apaixonados por Quatro Patas"
  // vira "Apaixonados por Quatro Patas"); só se ainda passar do limite corta no fim, sem terminar em "de", "por"...
  if (n.length > MAX_NOME) {
    const semPrefixo = n.replace(PREFIXO_GENERICO, '').trim();
    if (semPrefixo.length >= 4 && /\p{L}{3}/u.test(semPrefixo) && !/^(em|de|da|do|a|no|na|para|p[úu]blico)\b/i.test(semPrefixo)) n = semPrefixo.charAt(0).toUpperCase() + semPrefixo.slice(1);
  }
  if (n.length > MAX_NOME) {
    const palavras = n.slice(0, MAX_NOME + 1).split(' ');
    if (n.charAt(MAX_NOME) !== ' ' && n.length > MAX_NOME) palavras.pop(); // última palavra ficou pela metade
    while (palavras.length > 1 && CONECTIVOS.test(palavras[palavras.length - 1])) palavras.pop();
    n = palavras.join(' ').replace(/[,;:&]+$/, '').trim();
  }
  return n.length >= 3 ? n : '';
}

// Bloco extra de sistema para a conversa que o Drigo puxou pelo convite: quem é a clínica (dados do Google
// que vieram com a lista) e como a conversa começou.
function contextoConvite({ nome, empresa, observacoes } = {}, dia) {
  const clinica = nomeClinica(empresa || nome);
  const linhas = [
    '# CONTEXTO DESTA CONVERSA',
    '',
    vetFridayAtivo(dia)
      ? '- O Zelus Vet mandou a mensagem de apresentação com o Vet Friday para esta clínica, e ela está respondendo. A mensagem está no histórico.'
      : '- O Zelus Vet mandou uma mensagem de apresentação para esta clínica, e ela está respondendo. A mensagem está no histórico. O Vet Friday que aparece nela acabou em 31/12/2026: não ofereça.',
    '- O número é o telefone comercial da clínica, público no perfil dela no Google Maps. Ela não se cadastrou nem pediu contato.',
    clinica ? '- Clínica: ' + clinica + '.' : '- Você não sabe o nome da clínica.',
  ];
  const obs = String(observacoes || '').replace(/\s+/g, ' ').trim();
  if (obs) linhas.push('- Dados públicos da lista (bairro, nota, avaliações): ' + obs.slice(0, 400) + '. Use no máximo um detalhe, com naturalidade, e só se ajudar.');
  linhas.push('- Você ainda não sabe quem está respondendo (pode ser a recepção, um veterinário ou o dono).');
  return linhas.join('\n');
}

// Posição da última abertura do Zelus Vet no histórico (mensagem do Drigo que começa com "Oi, pessoal da"),
// ou -1 se não houver. O histórico usado pelo modelo começa nela.
function inicioDaConversaVet(history) {
  for (let i = (history || []).length - 1; i >= 0; i -= 1) {
    const m = history[i];
    if (m && m.role === 'assistant' && /^Oi, pessoal d[ao] /.test(String(m.content || ''))) return i;
  }
  return -1;
}

// Conversa que a pessoa começou no WhatsApp (sem convite).
function contextoWhatsApp() {
  return [
    '# CONTEXTO DESTA CONVERSA',
    '',
    '- A pessoa chamou o WhatsApp do Zelus Vet por conta própria. Siga "Quando a pessoa chegou sozinha no WhatsApp".',
  ].join('\n');
}

// Instrução para o modelo escrever o lembrete de quem respondeu e parou de responder.
// Cumprimento do lembrete. O nome do perfil do WhatsApp de uma clínica quase sempre é o nome da clínica
// ("GA Medicina Veterinária", "Clio Pet Guarulhos"), não o de quem conversa: o primeiro nome dele virava
// "Oi, Ga" ou "Oi, Vet". O modelo usa o nome de quem conversa só quando a própria pessoa disse ou assinou.
function pedidoFollowup({ perfil = '', empresa = '' } = {}, dia) {
  const clinica = nomeClinica(String(empresa || '').replace(/\s*\(.*$/, '').replace(/\s+(ltda|me|eireli|s\/?a)\.?(?=\s|$|\s*-)/gi, ''));
  const p = String(perfil || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  return [
    '[INSTRUÇÃO INTERNA, não é mensagem da pessoa] A clínica parou de responder há algumas horas. Escreva UMA mensagem curta de WhatsApp para retomar a conversa.',
    'Cumprimento: se nesta conversa a pessoa disse o próprio nome ou assinou (por exemplo "Dra Tabatha aqui", "*Francini*", "Paolla - Assistente"), comece com "Oi, <nome>," usando o nome como ela escreveu, com Dra. ou Dr. quando ela usou.',
    p ? `O nome do perfil do WhatsApp é "${p}": use só se for claramente o nome de uma pessoa (nome e sobrenome de gente); nome de clínica, de empresa ou com palavras como vet, pet, clínica, hospital, centro, medicina, patas nunca é nome de pessoa.` : '',
    clinica ? `Sem nome de pessoa, comece com "Oi, pessoal da ${clinica},". Nunca use só uma parte do nome da clínica como se fosse o nome de alguém.` : 'Sem nome de pessoa, comece com "Oi,".',
    'Retome o ponto exato em que a conversa parou (a dúvida, o horário da demonstração, o teste grátis) e ofereça um próximo passo simples. Não repita o que já foi dito.',
    'Se ela ainda não recebeu o link do teste grátis e mostrou interesse, pode mandar https://app.zelusvet.com.br/assinar. ' + (vetFridayAtivo(dia)
      ? 'Pode lembrar que o Vet Friday vale até 31/12 só se o preço já apareceu na conversa.'
      : 'O Vet Friday acabou em 31/12/2026: não cite nem ofereça.'),
    'Nada de "passando só para lembrar" nem cobrança. No máximo 3 linhas, no máximo uma pergunta, sem emoji, sem travessão, sem lista, sem markdown. Responda só com o texto da mensagem.',
    'Se no histórico a clínica nunca escreveu de verdade (só atendimento automático), responda exatamente SEM_RESPOSTA.',
    'Se em algum momento a clínica recusou ("não temos interesse", "agora não", "por enquanto não", "não estamos buscando", "retornamos o contato") ou pediu para parar, responda exatamente SEM_RESPOSTA: depois de um não, não se retoma.',
  ].filter(Boolean).join(' ');
}

const MOTIVOS_VET = ['quer_demonstracao', 'quer_testar', 'quer_contratar', 'falar_com_rodrigo', 'decisor', 'outro'];

const TOOLS = [
  {
    name: 'atualizar_status_crm',
    description:
      'Anota internamente, no CRM, em que pé está esta clínica. Use só quando ela deixar claro, com as palavras dela: (a) "interessado": quer testar, ver a demonstração, contratar ou pergunta preço para valer (um "sim" a "posso mostrar?", "obrigado", "bom dia" ou curiosidade não contam); (b) "sem_interesse": diz que não tem interesse; (c) "nao_quer_receber": pede para não receber mais mensagens. Nunca mencione essa anotação. Pode ser chamada de novo se ela mudar de ideia.',
    input_schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['interessado', 'sem_interesse', 'nao_quer_receber'], description: 'O que a clínica deixou claro.' },
      },
      required: ['status'],
    },
  },
  {
    name: 'registrar_dados_contato',
    description:
      'Guarda no CRM o nome da pessoa, o cargo (veterinária, dona, sócio, recepção) e o nome da clínica que ela DISSE nesta conversa, com as palavras dela. Só preenche o que está vazio e nunca sobrescreve. Chame assim que ela disser um desses dados, sem pedir confirmação e sem avisar. Não deduza.',
    input_schema: {
      type: 'object',
      properties: {
        nome: { type: 'string', description: 'Nome da pessoa, como ela disse. Omita se ela não disse.' },
        empresa: { type: 'string', description: 'Nome da clínica, como ela disse. Omita se ela não disse.' },
        cargo: { type: 'string', description: 'Cargo ou função (ex.: veterinária responsável, dono, recepção). Omita se ela não disse.' },
      },
    },
  },
  {
    name: 'avisar_rodrigo',
    description:
      'Avisa a equipe do Zelus Vet na hora, por e-mail, que esta clínica precisa de uma pessoa. Use quando a clínica: quiser uma demonstração (quer_demonstracao, com o dia e horário pedidos no resumo); disser que vai testar ou pedir o link do teste (quer_testar); quiser contratar um plano (quer_contratar); pedir para falar ou ligar com alguém da equipe (falar_com_rodrigo); disser que vai levar ao sócio ou ao dono (decisor); ou trouxer dúvida ou pedido que você não resolve com a base, como condição especial (outro). Não use para curiosidade solta, recusa ou resposta automática. O número da clínica o sistema já tem. Não mencione e-mail nem detalhes do aviso: diga que a equipe vai chamar, sem prometer prazo.',
    input_schema: {
      type: 'object',
      properties: {
        motivo: { type: 'string', enum: MOTIVOS_VET, description: 'Por que a equipe precisa entrar.' },
        resumo: { type: 'string', description: 'Duas ou três frases para a equipe: quem respondeu (cargo), o que a clínica quer, o plano indicado (Autônomo, Essencial, Profissional ou Completo) se souber, o dia e horário pedidos para a demonstração e qualquer objeção.' },
        nome: { type: 'string', description: 'Nome que a pessoa disse. Omita se ela não disse.' },
        empresa: { type: 'string', description: 'Nome da clínica.' },
      },
      required: ['motivo', 'resumo'],
    },
    cache_control: { type: 'ephemeral' },
  },
];

const INSTRUCAO_AVISO_OK = 'Equipe avisada. Agora escreva a resposta completa para a pessoa (o texto que você escreveu antes de chamar a ferramenta não chega a ela). Se for pedido de demonstração e ela ainda não disse um horário: só a frase curta com o link https://cal.com/rodrigomoraes/zelus-vet-apresentacao para ela escolher o horário, e nada depois do link (sem "a equipe vai chamar" e sem pergunta). Se ela já disse o horário: confirme que anotou e que a equipe confirma por aqui; não diga que está marcada. Nos outros casos: responda ao que ela perguntou com o que você sabe da base e termine com uma frase dizendo que a equipe do Zelus Vet vai chamar por aqui, sem prometer prazo e sem citar e-mail.';

module.exports = {
  PERFIL, ORIGEM_CLINICAS, ULTIMO_DIA_FOLLOWUP, vetFridayAtivo, montarPrompt,
  // Lido a cada conversa: vira sozinho na passagem do ano, sem reiniciar o servidor.
  get PROMPT() { return montarPrompt(); },
  TEXTO_CONVITE, TEXTO_FOLLOWUP, BOTOES_CONVITE, NOME_MODELO, TOOLS, MOTIVOS_VET, INSTRUCAO_AVISO_OK,
  nomeClinica, contextoConvite, contextoWhatsApp, pedidoFollowup, inicioDaConversaVet,
};
