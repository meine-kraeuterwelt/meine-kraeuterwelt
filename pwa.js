'use strict';
let installPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installApp').hidden=false;});
$('installApp').onclick=async()=>{if(!installPrompt)return;try{await installPrompt.prompt();await installPrompt.userChoice;}finally{installPrompt=null;$('installApp').hidden=true;}};
window.addEventListener('appinstalled',()=>{$('installApp').hidden=true;});
if('serviceWorker' in navigator&&['https:','http:'].includes(location.protocol)&&window.isSecureContext){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('pwaStatus').textContent='App-Grunddateien offline verfügbar. Texterkennung benötigt gegebenenfalls Internet.';}).catch(e=>{$('pwaStatus').textContent='Offline-Vorbereitung fehlgeschlagen: '+e.message;});}else{$('pwaStatus').textContent='Handy-Installation benötigt eine HTTPS-Webadresse. Die lokale Testversion funktioniert weiterhin.';}
