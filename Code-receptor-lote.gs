/**
 * BLC - Receptor de gravação em lote (Resumo do grupo + Saúde)
 * Recebe um JSON por POST e grava direto nas abas FeedbackResumo e FeedbackSaude.
 *
 * COMO PUBLICAR (uma vez só):
 * 1) Abra a planilha > Extensões > Apps Script. Apague o que houver e cole este código.
 * 2) Troque SENHA abaixo por uma senha sua (qualquer texto longo) e salve.
 * 3) Implantar > Nova implantação > tipo "App da Web".
 *    Executar como: Eu.  Quem tem acesso: Qualquer pessoa.  Implantar. Autorize quando pedir.
 * 4) Copie a URL que termina em /exec e a senha e passe para o Claude.
 */
const SENHA = 'TROQUE-ESTA-SENHA';
const PLANILHA = '1i_EW9U-kZ7sw_73f100ZlFFVa3IkktxNp0rdV0onKNA';

function doGet() { return saida({ ok: true, msg: 'receptor BLC ativo' }); }

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.token !== SENHA) return saida({ ok: false, erro: 'senha incorreta' });
    const ss = SpreadsheetApp.openById(PLANILHA);
    const at = lerAtletas(ss);
    const r = d.resumo && d.resumo.length ? gravaResumo(ss, at, d.resumo) : null;
    const s = d.saude && d.saude.length ? gravaSaude(ss, at, d.saude) : null;
    return saida({ ok: true, resumo: r, saude: s });
  } catch (err) {
    return saida({ ok: false, erro: String(err) });
  }
}

function saida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function lerAtletas(ss) {
  const v = ss.getSheetByName('FeedbackAtletas').getDataRange().getDisplayValues();
  const m = {};
  for (let i = 1; i < v.length; i++) if (v[i][2]) m[String(v[i][2])] = { grupo: v[i][0], nome: v[i][1] };
  return m;
}

function fimSemana(ini) {
  const p = ini.split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + 6));
  return Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd');
}

// item: {id, ini, F, G, H, I, J, K, L}  (textos; vazio = "")
function gravaResumo(ss, at, itens) {
  const sh = ss.getSheetByName('FeedbackResumo');
  const v = sh.getDataRange().getDisplayValues();
  const idx = {};
  for (let i = 1; i < v.length; i++) idx[v[i][2] + '|' + v[i][3]] = i + 1; // linha na planilha
  let atualizadas = 0, novas = [];
  itens.forEach(it => {
    const vals = [it.F, it.G, it.H, it.I, it.J, it.K, it.L].map(x => x == null ? '' : String(x));
    const lin = idx[it.id + '|' + it.ini];
    if (lin) {
      const rg = sh.getRange(lin, 6, 1, 7);
      rg.setNumberFormat('@');
      rg.setValues([vals]);
      atualizadas++;
    } else {
      const a = at[String(it.id)] || { grupo: '', nome: '' };
      novas.push([a.grupo, a.nome, String(it.id), it.ini, fimSemana(it.ini)].concat(vals));
    }
  });
  if (novas.length) {
    const ini = sh.getLastRow() + 1;
    const rg = sh.getRange(ini, 1, novas.length, 12);
    rg.setNumberFormat('@');
    rg.setValues(novas);
  }
  return { atualizadas: atualizadas, novas: novas.length };
}

// item: {id, ini, hrv, fc, bb, sono, dias, G}  (G = "dd/MM/yyyy HH:mm")
function gravaSaude(ss, at, itens) {
  const sh = ss.getSheetByName('FeedbackSaude');
  const v = sh.getDataRange().getDisplayValues();
  const idx = {};
  for (let i = 1; i < v.length; i++) idx[v[i][0] + '|' + v[i][2]] = i + 1;
  let atualizadas = 0, novas = [];
  itens.forEach(it => {
    const a = at[String(it.id)] || { nome: '' };
    const fim = fimSemana(it.ini);
    const num = x => (x === '' || x == null) ? '' : Number(x);
    const resto = [num(it.hrv), num(it.fc), num(it.bb), num(it.sono), num(it.dias), it.G];
    const lin = idx[it.id + '|' + it.ini];
    if (lin) {
      const rg = sh.getRange(lin, 5, 1, 6);
      sh.getRange(lin, 10).setNumberFormat('@');
      rg.setValues([resto]);
      atualizadas++;
    } else {
      novas.push([String(it.id), a.nome, it.ini, fim].concat(resto));
    }
  });
  if (novas.length) {
    const ini = sh.getLastRow() + 1;
    sh.getRange(ini, 1, novas.length, 4).setNumberFormat('@');
    sh.getRange(ini, 10, novas.length, 1).setNumberFormat('@');
    sh.getRange(ini, 1, novas.length, 10).setValues(novas);
  }
  return { atualizadas: atualizadas, novas: novas.length };
}
