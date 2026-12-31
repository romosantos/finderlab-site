'use strict';
// Follow-up do Zelus Vet (desde 01/12/2026): uma segunda mensagem, UMA vez por clínica, para quem recebeu a
// abertura e não conversou com o Drigo (silêncio ou só o atendimento automático da clínica respondeu).
// Roda ao lado do disparo das aberturas (lib/crm-disparo.js), com fila, limite diário e travas próprias:
//   - só clínicas da lista (origem "Clínicas Vet SP") com a abertura ENTREGUE há pelo menos N dias (padrão 4);
//   - fora quem conversou com o Drigo, recusou, pediu PARAR, se interessou ou já recebeu o follow-up;
//   - horário e ritmo próprios (crm_followup_config: das 9h30 às 19h, 20 a 35 s entre envios, lotes de 20 com 3 min);
//   - pausa sozinho com 3 falhas reais de entrega no dia, com 10% de PARAR entre os follow-ups do dia
//     ou se a nota de qualidade do número na Meta deixar de ser alta.
// Liga e desliga em crm_followup_config.ativo (começa desligado).

const FUSO = 'America/Sao_Paulo';
const LOCK_ID = 7331003;
const TEMPLATE_PADRAO = 'HXe414fa85b4eb82046e251534f3972364'; // zelus_vet_fup_v1 (Marketing, pt_BR)
// 63024 (01/12): o número da lista não tem WhatsApp. É problema da lista, não do nosso número: também não pausa.
const ERROS_LIMITE_META = ['Twilio 63032', 'Twilio 63049', 'Twilio 63024'];

function agoraBrasilia(d = new Date()) {
  const p = {};
  for (const x of new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d)) p[x.type] = x.value;
  const hora = Number(p.hour) % 24;
  return { dia: `${p.year}-${p.month}-${p.day}`, hora, minutos: hora * 60 + Number(p.minute) };
}

// Quem pode receber o follow-up hoje, na ordem em que recebeu a abertura (a ordem do ranking).
function sqlElegiveis(crmChaveSql, limite) {
  const k = crmChaveSql('c.whats');
  return `SELECT c.id, c.nome, c.empresa, c.whats FROM crm_contatos c
      JOIN crm_disparos d ON d.contato_id = c.id
     WHERE c.origem = $1
       AND c.whats ~ '^55[0-9]{10,11}$'
       AND c.status NOT IN ('sem_interesse','nao_quer_receber','interessado','inscrito')
       AND c.optout_em IS NULL
       AND d.status = 'enviado' AND d.status_final IN ('delivered','read')
       AND d.enviado_em <= now() - ($2::int * interval '1 day')
       AND NOT EXISTS (SELECT 1 FROM crm_followups f WHERE f.contato_id = c.id)
       AND NOT EXISTS (
         SELECT 1 FROM whatsapp_messages w
          WHERE ${crmChaveSql('w.phone')} = ${k} AND w.direction = 'out' AND w.body NOT LIKE 'Oi, pessoal d%')
     ORDER BY d.id
     ${limite ? 'LIMIT ' + Number(limite) : ''}`;
}

function init(app, deps) {
  const { pool, twilioClient, from, saveWhatsAppMessage, toWhatsAppAddress, crmChaveSql, clean, avisa, vet } = deps;
  const TEMPLATE_SID = deps.templateSid || TEMPLATE_PADRAO;
  const relogio = deps.agora || agoraBrasilia;
  const qualidade = deps.qualidade || (async () => 'desconhecida');
  let tickRodando = false;
  let proximoEm = 0;
  let aprov = { em: 0, st: 'desconhecido' };
  let qual = { em: 0, st: 'desconhecida' };
  let timer = null;

  async function migrate() {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS crm_followup_config (
        id          INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
        ativo       BOOLEAN NOT NULL DEFAULT false,
        limite_dia  INT NOT NULL DEFAULT 80,
        dias_min    INT NOT NULL DEFAULT 4,
        motivo_pausa TEXT NOT NULL DEFAULT '',
        pausado_em  TIMESTAMPTZ,
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS crm_followups (
        id            SERIAL PRIMARY KEY,
        contato_id    INT NOT NULL,
        whats         TEXT NOT NULL DEFAULT '',
        dia           DATE NOT NULL,
        enviado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
        message_sid   TEXT NOT NULL DEFAULT '',
        status        TEXT NOT NULL DEFAULT 'pendente',
        status_final  TEXT NOT NULL DEFAULT '',
        erro          TEXT NOT NULL DEFAULT ''
      );
      -- Horário e ritmo próprios (01/12): começa às 9h30, antes das aberturas, e anda mais rápido.
      ALTER TABLE crm_followup_config ADD COLUMN IF NOT EXISTS inicio_min INT NOT NULL DEFAULT 570;
      ALTER TABLE crm_followup_config ADD COLUMN IF NOT EXISTS fim_min INT NOT NULL DEFAULT 1140;
      ALTER TABLE crm_followup_config ADD COLUMN IF NOT EXISTS pausa_min_s INT NOT NULL DEFAULT 20;
      ALTER TABLE crm_followup_config ADD COLUMN IF NOT EXISTS pausa_max_s INT NOT NULL DEFAULT 35;
      ALTER TABLE crm_followup_config ADD COLUMN IF NOT EXISTS lote INT NOT NULL DEFAULT 20;
      ALTER TABLE crm_followup_config ADD COLUMN IF NOT EXISTS pausa_lote_min INT NOT NULL DEFAULT 3;
      CREATE UNIQUE INDEX IF NOT EXISTS crm_followups_contato_uidx ON crm_followups (contato_id);
      CREATE INDEX IF NOT EXISTS crm_followups_dia_idx ON crm_followups (dia, status);
    `);
    await pool.query('INSERT INTO crm_followup_config (id) VALUES (1) ON CONFLICT DO NOTHING');
  }

  async function aprovacao() {
    if (Date.now() - aprov.em < (aprov.st === 'approved' ? 30 * 60e3 : 3 * 60e3)) return aprov.st;
    let st = 'desconhecido';
    try {
      const r = await twilioClient.content.v1.contents(TEMPLATE_SID).approvalFetch().fetch();
      st = String((r && r.whatsapp && r.whatsapp.status) || 'desconhecido').toLowerCase();
    } catch (e) {
      st = aprov.st === 'approved' ? 'approved' : 'desconhecido';
    }
    aprov = { em: Date.now(), st };
    return st;
  }

  // Nota de qualidade do número na Meta (HIGH, MEDIUM, LOW). Lida a cada 30 minutos; erro de leitura não pausa.
  async function qualidadeAtual() {
    if (Date.now() - qual.em < 30 * 60e3) return qual.st;
    let st = qual.st;
    try { st = String((await qualidade()) || 'desconhecida').toUpperCase(); } catch (_) { /* mantém a última */ }
    qual = { em: Date.now(), st };
    return st;
  }

  async function pausar(motivo) {
    await pool.query(`UPDATE crm_followup_config SET ativo=false, motivo_pausa=$1, pausado_em=now(), updated_at=now() WHERE id=1`, [motivo]);
    console.error('follow-up vet: pausado. ' + motivo);
    try { await avisa('Follow-up do Zelus Vet pausado', 'O follow-up das clínicas foi pausado automaticamente.\n\nMotivo: ' + motivo); } catch (_) { /* best-effort */ }
  }

  async function verificaSinais(dia) {
    const pend = await pool.query(
      `SELECT id, message_sid FROM crm_followups
        WHERE status='enviado' AND message_sid <> '' AND enviado_em > now() - interval '6 hours'
          AND status_final NOT IN ('delivered','read','failed','undelivered')
        ORDER BY enviado_em DESC LIMIT 15`);
    for (const p of pend.rows) {
      try {
        const m = await twilioClient.messages(p.message_sid).fetch();
        await pool.query(`UPDATE crm_followups SET status_final=$2, erro=CASE WHEN $3::text <> '' THEN $3 ELSE erro END WHERE id=$1`, [p.id, m.status || '', m.errorCode ? 'Twilio ' + m.errorCode : '']);
      } catch (_) { /* tenta de novo */ }
    }
    const c = (await pool.query(
      `SELECT count(*) FILTER (WHERE f.status IN ('enviado','pendente'))::int AS enviados,
              count(*) FILTER (WHERE f.status_final IN ('failed','undelivered') AND f.erro <> ALL($2::text[]))::int AS falhas,
              count(*) FILTER (WHERE c.status = 'nao_quer_receber')::int AS parar
         FROM crm_followups f LEFT JOIN crm_contatos c ON c.id = f.contato_id
        WHERE f.dia = $1`, [dia, ERROS_LIMITE_META])).rows[0];
    if (c.falhas >= 3) { await pausar(`${c.falhas} follow-ups não foram entregues hoje.`); return true; }
    if (c.parar >= 3 && c.parar * 100 >= c.enviados * 10) { await pausar(`${c.parar} clínicas pediram PARAR (de ${c.enviados} follow-ups hoje).`); return true; }
    const q = await qualidadeAtual();
    if (q === 'MEDIUM' || q === 'LOW') { await pausar(`a nota de qualidade do número na Meta caiu para ${q}.`); return true; }
    return false;
  }

  async function envia(contato, dia) {
    const nome = vet.nomeClinica(contato.empresa || contato.nome || '');
    if (!nome) return 'pula';
    const ins = await pool.query(
      `INSERT INTO crm_followups (contato_id, whats, dia, status) VALUES ($1,$2,$3,'pendente') ON CONFLICT DO NOTHING RETURNING id`,
      [contato.id, contato.whats, dia]);
    if (!ins.rowCount) return 'pula';
    const id = ins.rows[0].id;
    try {
      const m = await twilioClient.messages.create({
        from, to: toWhatsAppAddress(contato.whats), contentSid: TEMPLATE_SID, contentVariables: JSON.stringify({ 1: nome }),
      });
      await pool.query(`UPDATE crm_followups SET status='enviado', message_sid=$2, status_final=$3, enviado_em=now() WHERE id=$1`, [id, m.sid || '', m.status || '']);
      await saveWhatsAppMessage({ phone: '+' + contato.whats, direction: 'out', body: vet.TEXTO_FOLLOWUP.replace('{{1}}', nome), messageSid: m.sid || '' });
      await pool.query(`UPDATE crm_contatos SET ultima_interacao=now(), updated_at=now() WHERE id=$1`, [contato.id]);
      if (deps.aoEnviar) Promise.resolve(deps.aoEnviar(contato.whats)).catch(() => {});
      return 'enviado';
    } catch (e) {
      await pool.query(`UPDATE crm_followups SET status='erro', erro=$2 WHERE id=$1`, [id, clean(e && e.message ? e.message : e, 300)]);
      console.error('follow-up vet: falha ao enviar para o contato', contato.id, e && e.message ? e.message : e);
      return 'erro';
    }
  }

  async function passo() {
    const cfg = (await pool.query('SELECT * FROM crm_followup_config WHERE id=1')).rows[0];
    if (!cfg || !cfg.ativo) return;
    // Horário e ritmo do próprio follow-up (crm_followup_config), em minutos desde a meia-noite.
    const ritmo = cfg;
    const { dia, hora, minutos } = relogio();
    if (!vet.vetFridayAtivo(dia)) return; // o template cita o Vet Friday: não sai depois de 31/12
    const agoraMin = minutos == null ? hora * 60 : minutos;
    if (agoraMin < cfg.inicio_min || agoraMin >= cfg.fim_min) return;
    const hoje = (await pool.query(
      `SELECT count(*)::int AS n, max(enviado_em) AS ultimo FROM crm_followups WHERE dia = $1 AND status IN ('pendente','enviado')`, [dia])).rows[0];
    if (hoje.n >= cfg.limite_dia) return;
    if ((await aprovacao()) !== 'approved') return;
    if (await verificaSinais(dia)) return;
    if (!proximoEm && hoje.ultimo) proximoEm = new Date(hoje.ultimo).getTime() + ritmo.pausa_min_s * 1000;
    if (Date.now() < proximoEm) return;
    const cand = (await pool.query(sqlElegiveis(crmChaveSql, 10), [vet.ORIGEM_CLINICAS, cfg.dias_min])).rows;
    for (const c of cand) {
      const r = await envia(c, dia);
      if (r === 'pula') continue;
      const enviadosAgora = hoje.n + (r === 'enviado' ? 1 : 0);
      const fimDeLote = r === 'enviado' && enviadosAgora % ritmo.lote === 0;
      const espera = fimDeLote
        ? ritmo.pausa_lote_min * 60e3
        : (ritmo.pausa_min_s + Math.random() * Math.max(0, ritmo.pausa_max_s - ritmo.pausa_min_s)) * 1000;
      proximoEm = Date.now() + espera;
      return;
    }
  }

  async function tick() {
    if (tickRodando) return;
    tickRodando = true;
    let client;
    try {
      client = await pool.connect();
      const { rows } = await client.query('SELECT pg_try_advisory_lock($1) AS ok', [LOCK_ID]);
      if (!rows[0].ok) return;
      try { await passo(); } finally { await client.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]); }
    } catch (e) {
      console.error('follow-up vet: erro no ciclo', e && e.message ? e.message : e);
    } finally {
      if (client) client.release();
      tickRodando = false;
    }
  }

  function start() {
    if (!twilioClient || !from || !vet) return;
    if (timer) return;
    timer = setInterval(tick, 20000);
    if (timer.unref) timer.unref();
  }

  // Situação do follow-up (painel e conferência).
  app.get('/admin/api/followup-vet', async (_req, res) => {
    try {
      const cfg = (await pool.query('SELECT * FROM crm_followup_config WHERE id=1')).rows[0];
      const elegiveis = (await pool.query(`SELECT count(*)::int AS n FROM (${sqlElegiveis(crmChaveSql, 0)}) x`, [vet.ORIGEM_CLINICAS, cfg.dias_min])).rows[0].n;
      const dias = (await pool.query(
        `SELECT to_char(dia,'YYYY-MM-DD') AS dia, count(*) FILTER (WHERE status IN ('pendente','enviado'))::int AS enviados,
                count(*) FILTER (WHERE status_final IN ('delivered','read'))::int AS entregues,
                count(*) FILTER (WHERE status_final IN ('failed','undelivered'))::int AS falhas
           FROM crm_followups GROUP BY dia ORDER BY dia`)).rows;
      res.json({ ativo: cfg.ativo, limite_dia: cfg.limite_dia, dias_min: cfg.dias_min, motivo_pausa: cfg.motivo_pausa, template: { sid: TEMPLATE_SID, status: await aprovacao() }, qualidade: await qualidadeAtual(), elegiveis, dias });
    } catch (e) {
      res.status(500).json({ error: 'Não foi possível carregar o follow-up.' });
    }
  });

  app.post('/admin/api/followup-vet/ativar', async (req, res) => {
    try {
      const ativo = !!(req.body && req.body.ativo);
      await pool.query(`UPDATE crm_followup_config SET ativo=$1, motivo_pausa=CASE WHEN $1 THEN '' ELSE motivo_pausa END, pausado_em=CASE WHEN $1 THEN NULL ELSE pausado_em END, updated_at=now() WHERE id=1`, [ativo]);
      if (ativo) proximoEm = 0;
      res.json({ ok: true, ativo });
    } catch (e) { res.status(500).json({ error: 'Não foi possível salvar.' }); }
  });

  return { migrate, start, tick, sqlElegiveis: (lim) => sqlElegiveis(crmChaveSql, lim) };
}

module.exports = { init, sqlElegiveis };
