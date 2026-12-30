'use strict';
// Arquivos que chegam no WhatsApp do Drigo (imagem, áudio, vídeo, PDF): ficam guardados na Twilio e só abrem
// com a autenticação da conta.

const MAX_BYTES = 16 * 1024 * 1024;
// Tipos que o CRM do Zelus guarda e mostra na ficha.
const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/amr',
  'video/mp4', 'video/3gpp', 'application/pdf'];

const tipoLimpo = (t) => String(t || '').split(';')[0].trim().toLowerCase();
const urlDaTwilio = (u) => /^https:\/\/api\.twilio\.com\//.test(String(u || ''));

// Buffer do arquivo, ou null se não der.
async function baixar(url, { sid, token, fetchFn } = {}) {
  try {
    if (!urlDaTwilio(url) || !sid || !token) return null;
    const auth = Buffer.from(sid + ':' + token).toString('base64');
    const r = await (fetchFn || fetch)(url, { headers: { Authorization: 'Basic ' + auth }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
    if (!r.ok) { console.error('WhatsApp arquivo: download falhou (%d)', r.status); return null; }
    const buf = Buffer.from(await r.arrayBuffer());
    if (!buf.length || buf.length > MAX_BYTES) { console.error('WhatsApp arquivo: tamanho não aceito (%d bytes)', buf.length); return null; }
    return buf;
  } catch (err) {
    console.error('WhatsApp arquivo', err && err.message ? err.message : err);
    return null;
  }
}

module.exports = { baixar, tipoLimpo, urlDaTwilio, TIPOS };
