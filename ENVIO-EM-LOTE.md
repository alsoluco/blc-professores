# Gravação em lote (Apps Script) — Resumo do grupo + Saúde (decisão de 06/12/2026)

Problema: gravar linha por linha pelo conector do Google Sheets é lento e pesado (cada linha tem ~2 KB de JSON); numa execução só 8 de ~116 linhas foram gravadas.

Solução: um Apps Script publicado como "App da Web" na planilha (`Code.gs`, em `claude/feedback-treino/Code-receptor-lote.gs`). O navegador (aba do TrainingPeaks) coleta tudo e envia UM pacote JSON por POST; o script atualiza as linhas (mesmo ID + mesmo Início) ou acrescenta as que faltam, em FeedbackResumo (F:L) e FeedbackSaude (E:J).

## Dados da publicação (preencher pelo Beto, uma vez)
- URL do app da web (termina em /exec): `COLE_AQUI`
- A senha fica no próprio Code.gs (constante SENHA) e deve ser informada ao Claude na primeira vez.

## Pacote enviado
```json
{"token":"SENHA",
 "resumo":[{"id":"1881507","ini":"2026-11-30","F":"...","G":"06/12/2026 11:44","H":"...","I":"...","J":"...","K":"...","L":"..."}],
 "saude":[{"id":"1881507","ini":"2026-11-30","hrv":52.2,"fc":50.8,"bb":41.4,"sono":7.01,"dias":5,"G":"06/12/2026 11:44"}]}
```
Textos vazios = "". O script devolve `{ok:true,resumo:{atualizadas,novas},saude:{...}}`.

## Envio pelo navegador (aba do TP, depois de coletar em window.RES e window.SAUR)
```js
window.PAY=function(ini){const resumo=Object.values(RES).filter(r=>RES[r.id+'|'+ini]).map(r=>({id:r.id,ini,F:r.F,G:now,H:r.H,I:r.I,J:r.J,K:r.K,L:r.L}));
const saude=Object.entries(SAUR).filter(([k,v])=>v&&k.endsWith('|'+ini)).map(([k,v])=>({id:k.split('|')[0],ini,hrv:v[0],fc:v[1],bb:v[2],sono:v[3],dias:v[4],G:now}));return {resumo,saude};};
window.ENVIA=async function(url,senha,ini){const p=PAY(ini);p.token=senha;
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(p)});return await r.text();};
```
(Se `fetch` com resposta falhar por CORS, usar `mode:'no-cors'` e conferir na planilha.) Enviar em pacotes de ~40 atletas se o tamanho passar de ~1 MB.

## Regras que continuam valendo
Coleta, formato das colunas e janela (última atualização − 3 dias) seguem `COLETA-DIARIA-RESUMO-GRUPO.md`, `COLETA-RESUMO-GRUPO.md` e `COLETA-ANCORA-E-SAUDE.md`. Atleta sem acesso no TP (ex.: 5245359 Italo Carvalho deu erro em 06/12): não enviar, avisar.
