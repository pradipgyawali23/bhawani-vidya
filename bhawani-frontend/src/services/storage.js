const prefix='bhawani-demo-v1:';
export function read(key,fallback){try{const raw=localStorage.getItem(prefix+key);return raw?JSON.parse(raw):fallback}catch{return fallback}}
export function write(key,value){try{localStorage.setItem(prefix+key,JSON.stringify(value));return true}catch{return false}}
export const roles=['Administrator','Teacher','Student','Parent'];
export const demoAccounts=roles.map(role=>({role,email:role==='Administrator'?'admin@demo.school':role.toLowerCase()+'@demo.school',password:role==='Administrator'?'Admin@123':role+'@123',name:role==='Administrator'?'Demo Administrator':'Demo '+role}));
export function authenticate(role,email,password){const account=demoAccounts.find(a=>a.role===role&&a.email.toLowerCase()===email.trim().toLowerCase()&&a.password===password);if(!account)return null;return {role:account.role,name:account.name,email:account.email}}
export function downloadCSV(name,rows){if(!rows.length)return;const keys=Object.keys(rows[0]);const escape=v=>'"'+String(v??'').replaceAll('"','""')+'"';const data=[keys.map(escape).join(','),...rows.map(r=>keys.map(k=>escape(r[k])).join(','))].join('\n');downloadText(name+'.csv',data,'text/csv')}
export function downloadText(name,data,type='text/plain'){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function createReference(){return 'ADM-'+Date.now().toString(36).toUpperCase()}
