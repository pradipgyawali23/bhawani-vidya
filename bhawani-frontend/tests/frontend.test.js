import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFileSync,readdirSync} from 'node:fs';
import {authenticate,demoAccounts,createReference} from '../src/services/storage.js';
import {menu,allowedEdit} from '../src/data/portal.js';
test('all four role accounts authenticate; incorrect password is rejected',()=>{
 for(const a of demoAccounts){assert.equal(authenticate(a.role,a.email,a.password).role,a.role);assert.equal(authenticate(a.role,a.email,'bad'),null);assert.ok(menu[a.role].length>3)}
 assert.equal(allowedEdit('Student','Results'),false);
 assert.equal(allowedEdit('Teacher','Results'),true);
 assert.match(createReference(),/^ADM-[A-Z0-9]+$/);
});
test('built React app routes, filters, logs in and saves demo applications',async()=>{
 const dom=new JSDOM('<html><body><div id="root"></div></body></html>',{url:'http://localhost/#home',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document;
 const tick=()=>new Promise(r=>setTimeout(r,80));
 w.scrollTo=()=>{};
 const js=readdirSync('dist/assets').find(x=>x.endsWith('.js'));
 w.eval(readFileSync('dist/assets/'+js,'utf8'));
 await tick();
 assert.match(d.querySelector('h1').textContent,/Rooted in community/);
 assert.ok(d.querySelector('img[src*="school-logo.webp"]'));
 for(const route of ['about','academics','updates','gallery','admissions','contact','portal']){
  w.location.hash=route;await tick();assert.ok(d.querySelector('h1'),route);
 }
 const button=(text)=>[...d.querySelectorAll('button')].find(b=>b.textContent.trim()===text);
 const click=async text=>{const b=button(text);assert.ok(b,text);b.click();await tick()};
 for(const [role,label] of [['Administrator','Admin'],['Teacher','Teacher'],['Student','Student'],['Parent','Parent']]){
  await click(label); await click('Use account'); await click('Sign in as '+label);
  assert.match(d.querySelector('.dashboard-welcome').textContent,new RegExp('Demo '+role));
  await click('Sign out');
 }
 w.location.hash='gallery';await tick();await click('Culture');
 assert.equal(d.querySelectorAll('.gallery-card').length,2);
 d.querySelector('.gallery-card').click();await tick();
 assert.ok(d.querySelector('[role=dialog]'));
 d.querySelector('.modal-close').click();await tick();assert.equal(d.querySelector('[role=dialog]'),null);
 w.location.hash='admissions';await tick();
 const form=d.querySelector('.form-card');
 form.querySelector('[name=name]').value='Test Applicant';
 form.querySelector('[name=dob]').value='2013-01-01';
 form.querySelector('[name=grade]').value='Grade 7';
 form.querySelector('[name=phone]').value='9800000000';
 form.querySelector('[type=checkbox]').checked=true;
 form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 await tick();
 const saved=JSON.parse(w.localStorage.getItem('bhawani-demo-v1:admissions'));
 assert.equal(saved[0].name,'Test Applicant');assert.equal(saved[0].status,'Submitted');
 assert.match(d.querySelector('.status-msg').textContent,/Demo application saved/);
 dom.window.close();
});
