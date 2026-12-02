'use strict';
let scanPhotos=[], scanBusy=false;
const photoUrls=new WeakMap();
function photoImage(blob){const img=el('img');img.alt='Originalfoto des Rezepts';const url=URL.createObjectURL(blob);img.src=url;photoUrls.set(img,url);return img;}
function clearImages(node){for(const img of node.querySelectorAll('img')){const url=photoUrls.get(img);if(url)URL.revokeObjectURL(url);}node.replaceChildren();}
function drawPhotos(){const node=$('photoPreview');clearImages(node);scanPhotos.forEach((p,i)=>{const box=el('div');box.append(photoImage(p),btn('Entfernen',()=>{if(scanBusy)return;scanPhotos.splice(i,1);drawPhotos();}));node.append(box);});$('scanButton').disabled=scanBusy||!scanPhotos.length;}
function resetScanner(r){scanPhotos=(r?.photos||[]).filter(p=>p instanceof Blob);$('rawText').value=r?.rawText||'';$('reviewLabel').hidden=true;$('scanStatus').textContent='';$('tagSuggestions').replaceChildren();$('unassignedBox').hidden=true;$('unassigned').textContent='';drawPhotos();}
$('scanHome').onclick=()=>{edit();if(mode==='editor')$('photoInput').click();};
$('photoInput').onchange=async e=>{if(scanBusy)return;scanBusy=true;const files=Array.from(e.target.files);const keep=$('recipeOriginal').checked;try{for(const f of files){if(!f.type.startsWith('image/')||f.size>20*1024*1024){$('scanStatus').textContent='Bitte Bilddateien bis 20 MB auswählen.';continue;}scanPhotos.push(await optimizedPhoto(f,keep));}}finally{scanBusy=false;e.target.value='';drawPhotos();}};
let library;
function loadOCR(){if(globalThis.Tesseract)return Promise.resolve();if(!library)library=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';s.onload=resolve;s.onerror=()=>{s.remove();library=null;reject(new Error('Texterkennung konnte nicht geladen werden. Internetverbindung prüfen.'));};document.head.append(s);});return library;}
$('scanButton').onclick=async()=>{if(scanBusy||!scanPhotos.length)return;if($('rawText').value.trim()&&!confirm('Vorhandenen erkannten Text durch neuen Scan ersetzen?'))return;scanBusy=true;const controls=[...form.elements,...document.querySelectorAll('nav button'),$('cancelTop')];const old=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);let worker;const texts=[];try{$('scanStatus').textContent='Texterkennung wird geladen …';await loadOCR();worker=await Tesseract.createWorker('deu',1,{logger:m=>{$('scanStatus').textContent=m.status==='recognizing text'?'Text wird erkannt: '+Math.round(m.progress*100)+' %':'Texterkennung wird vorbereitet …';}});for(const photo of scanPhotos){const result=await worker.recognize(photo);texts.push(result.data.text);}$('rawText').value=texts.join('\n\n');$('scanStatus').textContent='Erkennung abgeschlossen. Text prüfen und einsortieren.';}catch(e){if(texts.length)$('rawText').value=texts.join('\n\n');$('scanStatus').textContent='Erkennung fehlgeschlagen: '+e.message+' Du kannst Text auch manuell einfügen.';}finally{try{if(worker)await worker.terminate();}catch{}scanBusy=false;controls.forEach((c,i)=>c.disabled=old[i]);drawPhotos();}};
function parseRecipe(text){
 const out={}, uncertain=[]; let current=null;
 const headings={title:'rezeptname|titel|rezept',ingredients:'zutaten(?:liste)?|bestandteile(?: und mengen)?|inhaltsstoffe|das brauchst du|du brauchst|material',instructions:'zubereitung|herstellung|anleitung|so geht.s|so wird.s gemacht',indications:'indikationen|anwendungsgebiete|wirkung(?:en)?|wofür|einsatzgebiete',usage:'anwendung(?: und dosierung)?|dosierung|einnahme|verwendung',warnings:'sicherheitshinweise|warnhinweise|gegenanzeigen|kontraindikationen|wechselwirkungen|nebenwirkungen|achtung|hinweise',tags:'schlagwörter|tags',source:'quelle|literatur'};
 const append=(key,value)=>{if(value)out[key]=[out[key],value].filter(Boolean).join('\n');};
 for(const raw of text.split(/\r?\n/)){
  const line=raw.trim(); if(!line){current=null;continue;}
  const clean=line.replace(/^#{1,4}\s*|^\*\*|\*\*$/g,'').trim();
  let matched=false;
  for(const [key,pattern] of Object.entries(headings)){
   const m=clean.match(new RegExp('^(?:'+pattern+')\\s*(?:(?:[:–—]| - )\\s*(.*)|$)','i'));
   if(m){current=key;append(key,m[1]);matched=true;break;}
  }
  if(matched)continue;
  if(current){append(current,line);continue;}
  // Conservative suggestions for unlabelled lines; never invent information.
  const plain=line.replace(/^[-•]\s*/, '');
  if(/^(?:\d+(?:[.,]\d+)?|[½¼¾])\s*(?:g|kg|mg|ml|l|EL|TL|Tropfen|Prise|Handvoll)\b/i.test(plain)&&!/[.!?]$/.test(plain)){append('ingredients',line);continue;}
  if(/^(?:achtung|nicht anwenden|nicht einnehmen|gegenanzeige|bei schwangerschaft|vorsicht)\b/i.test(plain)){append('warnings',line);continue;}
  if(/^(?:übergieße[n]?|vermische[n]?|mische[n]?|erhitze[n]?|filtere[n]?|abseihen|zerkleinern|abfüllen)\b/i.test(plain)){append('instructions',line);continue;}
  uncertain.push(line);
 }
 return {out,uncertain};
}
const tagVocabulary=['Ringelblume','Kamille','Lavendel','Salbei','Thymian','Rosmarin','Spitzwegerich','Brennnessel','Pfefferminze','Melisse','Johanniskraut','Schafgarbe','Holunder','Eibisch','Fenchel','Anis','Kümmel','Ingwer','Arnika','Löwenzahn','Hagebutte','Beifuß','Echinacea','Frauenmantel','Schlüsselblume','Gänseblümchen','Efeu','Malve','Zitronenmelisse','Tee','Tinktur','Salbe','Sirup','Öl','Umschlag','Bad','Pulver','Hautpflege','Husten','Erkältung','Verdauung','Schlaf','Entspannung','Magen','Hals','Wunde','Bienenwachs'];
function suggestTags(text){const words=text.toLocaleLowerCase('de');return tagVocabulary.filter(tag=>new RegExp('(?:^|[^\\p{L}])'+tag.toLocaleLowerCase('de')+'(?:n|en|e|s)?(?=$|[^\\p{L}])','u').test(words));}
function showTags(){const box=$('tagSuggestions');box.replaceChildren();const text=[$('rawText').value,...['title','ingredients','indications','instructions'].map(k=>form.elements[k].value)].join(' ');const existing=form.elements.tags.value.split(',').map(t=>t.trim().toLocaleLowerCase('de'));const tags=suggestTags(text).filter(t=>!existing.includes(t.toLocaleLowerCase('de')));for(const tag of tags){box.append(btn('+ '+tag,()=>{const f=form.elements.tags;f.value=[f.value.trim(),tag].filter(Boolean).join(', ');$('reviewLabel').hidden=false;$('reviewCheck').checked=false;showTags();}));}if(!tags.length)box.append(el('span','Keine weiteren passenden Vorschläge.','muted'));}
$('suggestTags').onclick=showTags;
$('assignText').onclick=()=>{const {out,uncertain}=parseRecipe($('rawText').value);let count=0;for(const [key,value] of Object.entries(out)){const input=form.elements[key];if(input&&!input.value.trim()){input.value=value;count++;}}if(count){$('reviewLabel').hidden=false;$('reviewCheck').checked=false;}$('unassigned').textContent=uncertain.join('\n');$('unassignedBox').hidden=!uncertain.length;showTags();$('scanStatus').textContent=count?count+' leere Felder gefüllt. Bitte alle Angaben prüfen.':'Keine leeren passenden Felder gefunden. Bitte Text manuell zuordnen.';};
async function optimizedPhoto(file,keep){if(keep)return file;let image;try{image=await createImageBitmap(file);const ratio=Math.min(1,2000/Math.max(image.width,image.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',0.85));return blob&&blob.size<file.size?blob:file;}catch{return file;}finally{image?.close();}}
