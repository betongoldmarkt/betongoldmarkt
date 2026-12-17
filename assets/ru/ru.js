/* Русская анкета поверх формы сайта (investor-check). Только выставляет значения в уже
   существующих полях формы и передаёт отправку штатному скрипту сайта. Новых полей не создаёт. */
(function(){
  var box=document.getElementById('anketa'); if(!box) return;
  var form=document.getElementById('ic-form'); if(!form) return;
  var steps=[].slice.call(box.querySelectorAll('.ru-step'));
  function F(name){var el=form.elements?form.elements[name]:null; if(el&&el.length!==undefined&&el.tagName===undefined) el=el[0]; return (el&&el.tagName)?el:null;}
  function setField(name,val){var el=F(name); if(el) el.value=val;}
  function pick(v){setField('level_raw',v); setField('asset_type',v); setField('suchtyp',v);}
  function go(n){steps.forEach(function(s){s.classList.toggle('active',s.getAttribute('data-step')===String(n));});}
  function val(id){var el=document.getElementById(id); return el?el.value.trim():'';}
  function msg(t){var m=document.getElementById('ru-msg'); if(m){m.textContent=t; m.style.display=t?'block':'none';}}
  var picked='', extra={}, kap='';
  function presets(){
    var d=box.getAttribute('data-level'); if(d) pick(d); else if(picked) pick(picked);
    d=box.getAttribute('data-access'); if(d) setField('access_type',d);
    d=box.getAttribute('data-region'); if(d) setField('region_wunsch',d);
    if(kap) setField('kapital_raw',kap);
    d=box.getAttribute('data-note')||''; var parts=[]; ['budget','srok'].forEach(function(k){ if(extra[k]) parts.push(extra[k]); });
    if(d||parts.length) setField('nachricht',[d].concat(parts).filter(Boolean).join(' · ').slice(0,500));
  }
  presets();
  var last=0;
  function send(){
    var now=Date.now(); if(last&&now-last<30000) return;
    var hp=F('website'); if(hp&&hp.value) return;
    var n=val('ru-name'), ph=val('ru-phone'), em=val('ru-email');
    if(!n){msg('Напишите, как к вам обращаться.');return;}
    if(!ph){msg('Укажите телефон: по нему удобнее всего связаться.');return;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){msg('Проверьте адрес электронной почты.');return;}
    msg(''); last=now;
    presets();
    setField('name',n); setField('email',em); setField('telefon',ph);
    if(box.getAttribute('data-demo')==='1'){
      try{sessionStorage.setItem('bgm_lead_name',n.slice(0,60));}catch(e){}
      window.location.href=form.getAttribute('action'); return;
    }
    var btn=box.querySelector('[data-send]'); if(btn){btn.disabled=true; btn.textContent='Отправляем…';}
    // Штатный скрипт сайта записывает служебные поля и вызывает form.submit(). Здесь этот вызов
    // заменён фоновой отправкой тех же полей: иначе Netlify после отправки показывает немецкую
    // страницу «спасибо», закреплённую за формой investor-check. Если фоновая отправка не удалась,
    // выполняется обычная отправка формы — заявка не теряется.
    var called=false, done=false, target=form.getAttribute('action');
    function nativeSubmit(){ if(done) return; done=true; HTMLFormElement.prototype.submit.call(form); }
    form.submit=function(){
      if(called) return; called=true;
      try{
        var body=new URLSearchParams(new FormData(form)).toString();
        fetch(target,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body})
          .then(function(r){ if(done) return; if(r.ok){ done=true; window.location.href=target; } else { nativeSubmit(); } })
          .catch(nativeSubmit);
      }catch(e){ nativeSubmit(); }
    };
    form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    setTimeout(function(){ if(!called) form.submit(); },1500);  // штатный скрипт не загрузился
  }
  box.addEventListener('click',function(e){
    var t=e.target.closest('[data-set],[data-go],[data-send]'); if(!t||!box.contains(t)) return;
    if(t.hasAttribute('data-set')){
      var f=t.getAttribute('data-set'), v=t.getAttribute('data-val');
      if(f==='pick'){picked=v; pick(v);}
      else if(f.indexOf('note:')===0){ extra[f.slice(5)]=v; if(t.getAttribute('data-kap')) kap=t.getAttribute('data-kap'); }
      else setField(f,v);
      go(t.getAttribute('data-next'));
    } else if(t.hasAttribute('data-go')){ go(t.getAttribute('data-go')); }
    else { send(); }
  });
})();
