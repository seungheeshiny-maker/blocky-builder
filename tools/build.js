#!/usr/bin/env node
/* content/의 엑셀을 앱이 읽는 data.js로 바꾼다. 사용: node tools/build.js
   변환·검사 규칙은 lib.js에 있고, 앱의 "엑셀 미리보기"도 같은 규칙을 쓴다. */
const fs=require('fs'),path=require('path');
const ROOT=path.dirname(__dirname);
const XLSX=require(path.join(ROOT,'vendor','xlsx.mini.min.js'));
const L=require(path.join(ROOT,'lib.js'));
const dir=path.join(ROOT,'content');let units={},terms=[],bad=0;
fs.readdirSync(dir).filter(f=>/\.xlsx$/.test(f)&&!f.startsWith('~')).sort().forEach(f=>{
  const sheets=L.sheetsOf(XLSX,XLSX.read(fs.readFileSync(path.join(dir,f)),{type:'buffer'}));
  if(sheets['용어']){terms=L.convertTerms(sheets);return;}
  const r=L.convertBook(sheets,f);Object.assign(units,r.units);
  r.report.forEach(x=>{if(x.level==='오류')bad++;console.log('['+x.level+'] '+f+' · '+x.where+' — '+x.msg);});});
fs.writeFileSync(path.join(ROOT,'data.js'),'/* tools/build.js가 만든 파일. 직접 고치지 않는다. */\nwindow.BB_UNITS='+JSON.stringify(units)+';\nwindow.BB_TERMS='+JSON.stringify(terms)+';\n');
console.log('units',Object.keys(units).join(', '),'· terms',terms.length,'· 오류',bad);
