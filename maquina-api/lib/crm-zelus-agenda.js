'use strict';
// Leva para o CRM do Zelus Vet (finderlab.com.br/crmzelus) as demonstrações marcadas na agenda.
// De poucos em poucos minutos lê no Cal.com as reservas do evento da demonstração (só leitura) e manda as que
// mudaram para POST /v1/crm-zelus/integracao/agenda. As outras reuniões da agenda são pessoais e nunca saem daqui.
// Falha só vira log, e a próxima leitura tenta de novo. Não manda mensagem para ninguém.

const EVENTO = 'zelus-vet-apresentacao';
const DIA_MS = 24 * 60 * 60 * 1000;

// Reserva do Cal.com -> o que o CRM guarda. null = não é demonstração do Zelus Vet ou ainda não vale.
function paraCrm(b, evento = EVENTO) {
  if (!b || !b.uid || !b.start || !b.eventType || b.eventType.slug !== evento) return null;
  const status = b.status === 'accepted' ? 'marcada' : b.status === 'cancelled' || b.status === 'rejected' ? 'cancelada' : '';
  if (!status) return null;
  // A antiga de uma remarcação: quem conta é a nova, que diz de qual ela veio.
  if (status === 'cancelada' && b.rescheduledToUid) return null;
  const a = (Array.isArray(b.attendees) && b.attendees[0]) || {};
  const campos = b.bookingFieldsResponses || {};
  const meta = b.metadata || {};
  const link = [b.meetingUrl, b.location].find((x) => /^https:\/\//i.test(String(x || ''))) || '';
  const t = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  const r = {
    uid: t(b.uid, 120), status, inicio: b.start, fim: b.end, remarcada_de: t(b.rescheduledFromUid, 120),
    nome: t(a.name || campos.name, 200), email: t(a.email || campos.email, 200),
    telefone: t(meta.whatsapp, 40), clinica: t(meta.empresa, 200), link: link.length <= 500 ? link : '',
    notas: t(campos.notes, 4000), origem: t(meta.origem, 120), marcada_em: b.createdAt,
  };
  Object.keys(r).forEach((k) => { if (!r[k]) delete r[k]; });
  return r;
}

function init({ calKey, token, url, evento, fetchFn, intervaloMs = 3 * 60 * 1000 } = {}) {
  const f = fetchFn || fetch;
  const destino = url || 'https://api.zelus-pet.ia.br/v1/crm-zelus/integracao/agenda';
  const ligado = !!(calKey && token);
  const enviadas = new Map(); // uid -> assinatura da última versão que o CRM recebeu
  let rodando = false;

  async function reservas() {
    const qs = new URLSearchParams({
      status: 'upcoming,past,cancelled', afterStart: new Date(Date.now() - 3 * DIA_MS).toISOString(), take: '100', sortCreated: 'desc',
    });
    const r = await f('https://api.cal.com/v2/bookings?' + qs, {
      headers: { 'cal-api-version': '2024-08-13', Authorization: 'Bearer ' + calKey }, signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error('Cal.com respondeu ' + r.status);
    const j = await r.json();
    return Array.isArray(j && j.data) ? j.data : [];
  }

  // Devolve quantas reservas o CRM recebeu nesta passada.
  async function sincronizar() {
    if (!ligado || rodando) return 0;
    rodando = true;
    let n = 0;
    try {
      const lista = (await reservas()).map((b) => paraCrm(b, evento)).filter(Boolean)
        // Marcadas antes das canceladas, na ordem em que foram criadas: a remarcação acha a reserva de onde veio.
        .sort((a, b) => (a.status === 'marcada' ? 0 : 1) - (b.status === 'marcada' ? 0 : 1) || String(a.marcada_em || '').localeCompare(String(b.marcada_em || '')));
      for (const r of lista) {
        const versao = [r.status, r.inicio, r.link].join('|');
        if (enviadas.get(r.uid) === versao) continue;
        const resp = await f(destino, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Zelus-Integracao': token }, body: JSON.stringify(r), signal: AbortSignal.timeout(15000),
        });
        if (!resp.ok) { console.error('crm-zelus-agenda: o CRM respondeu %d', resp.status); continue; }
        enviadas.set(r.uid, versao);
        n++;
      }
    } catch (err) {
      console.error('crm-zelus-agenda: %s', err && err.message ? err.message : err);
    } finally {
      rodando = false;
    }
    return n;
  }

  function start() {
    if (!ligado) { console.log('crm-zelus-agenda: desligada (falta a chave da agenda ou do CRM)'); return; }
    setTimeout(sincronizar, 15000).unref();
    setInterval(sincronizar, intervaloMs).unref();
  }

  return { sincronizar, start };
}

module.exports = { init, paraCrm, EVENTO };
