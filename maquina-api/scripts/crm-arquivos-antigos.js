'use strict';
// Leva para o CRM do Zelus os arquivos de mensagens antigas do WhatsApp (de antes de o Drigo mandar o arquivo junto).
// Roda dentro do serviço (railway ssh): node scripts/crm-arquivos-antigos.js. Pode repetir: o CRM ignora o que já tem.
const { Pool } = require('pg');
const midia = require('../lib/midia-twilio');

(async () => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const crm = require('../lib/crm-zelus-sync').init({ url: process.env.ZELUS_CRM_INTEGRACAO_URL || '', token: process.env.ZELUS_CRM_INTEGRACAO_TOKEN || '' });
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query(
    `SELECT id, message_sid FROM whatsapp_messages
     WHERE direction = 'in' AND message_sid <> '' AND created_at >= '2026-11-26'
       AND (body LIKE '[a clínica enviou%' OR body LIKE '[áudio transcrito]%' OR body LIKE '[mensagem sem texto%') ORDER BY id`
  );
  const auth = 'Basic ' + Buffer.from(sid + ':' + token).toString('base64');
  for (const m of rows) {
    const base = 'https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Messages/' + m.message_sid + '/Media';
    const r = await fetch(base + '.json', { headers: { Authorization: auth } });
    const item = r.ok ? ((await r.json()).media_list || [])[0] : null;
    if (!item) { console.log('wm:%s sem arquivo na Twilio (%d)', m.id, r.status); continue; }
    const buf = await midia.baixar(base + '/' + item.sid, { sid, token });
    console.log('wm:%s %s: %s', m.id, item.content_type, buf ? await crm.arquivo('wm:' + m.id, buf, item.content_type) : 'não baixou');
  }
  await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
