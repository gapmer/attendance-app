function doOptions(){return ContentService.createTextOutput('')
  .setMimeType(ContentService.MimeType.TEXT)
  .setHeaders({'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type'});}

function doGet(e){
  const out={ ok:true, ping:e&&e.parameter&&e.parameter.ping?true:false, time:new Date() };
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders({'Access-Control-Allow-Origin':'*'});
}

function doPost(e){
  try{
    const body=JSON.parse(e.postData.contents);
    const sheetId=body.sheetId || PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    if(!sheetId) return _err('Missing sheetId');
    const ss=SpreadsheetApp.openById(sheetId);
    const sh=_getOrCreate(ss,'Attendance',['Timestamp','Key','Type','Label','Class','FullM','FullF','FullT','AttM','AttF','AttT','AbsM','AbsF','AbsT','Pct','PreparedBy','AcademicYear','Term','Note']);
    const now=new Date();
    const rows=(body.entries||[]).map(r=>[
      now, body.key||'', body.type||'', body.label||'', r.className||'',
      r.fullM||0, r.fullF||0, r.fullT||0, r.attM||0, r.attF||0, r.attT||0, r.absM||0, r.absF||0, r.absT||0, r.pct||0,
      body.preparedBy||'', body.academicYear||'', body.term||'', body.note||''
    ]);
    if(rows.length){ sh.getRange(sh.getLastRow()+1,1,rows.length,rows[0].length).setValues(rows); return _ok({startRow: sh.getLastRow()-rows.length+1, added: rows.length}); }
    return _ok({added:0});
  }catch(err){ return _err(err.message||'Unknown error'); }
}

function _getOrCreate(ss,name,headers){
  let sh=ss.getSheetByName(name);
  if(!sh){ sh=ss.insertSheet(name); sh.appendRow(headers); }
  const first=sh.getRange(1,1,1,headers.length).getValues()[0];
  if(first.join('|')!==headers.join('|')) sh.getRange(1,1,1,headers.length).setValues([headers]);
  return sh;
}
function _ok(obj){ return ContentService.createTextOutput(JSON.stringify(Object.assign({ok:true},obj))).setMimeType(ContentService.MimeType.JSON).setHeaders({'Access-Control-Allow-Origin':'*'}); }
function _err(msg){ return ContentService.createTextOutput(JSON.stringify({ok:false,error:msg})).setMimeType(ContentService.MimeType.JSON).setHeaders({'Access-Control-Allow-Origin':'*'}); }
