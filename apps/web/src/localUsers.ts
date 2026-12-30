import type {SessionUser} from './Shell';
interface User extends SessionUser {password:string;salt?:string}
export const demoUser:User={name:'Андрей',identity:'investor@tbank.ru',password:'vira2026',goal:'Дивиденды'};
export const usersKey='vira_users_v1';
export function loadUsers():User[]{try{const raw=JSON.parse(localStorage.getItem(usersKey)||'[]');const list:User[]=Array.isArray(raw)?raw.filter(u=>u&&typeof u.identity==='string'&&typeof u.password==='string'&&typeof u.name==='string'):[];if(!list.some(u=>u.identity.toLowerCase()===demoUser.identity))list.unshift(demoUser);return list;}catch{return [demoUser];}}

async function digest(password:string,salt:string){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:600000},key,256);
 return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
export async function credentials(password:string){
 const salt=crypto.randomUUID();
 return {salt,password:await digest(password,salt)};
}
export async function matches(user:User,password:string){
 // Older local accounts have no salt.
 return user.password===(user.salt?await digest(password,user.salt):password);
}
export async function changePassword(identity:string,current:string,next:string){
 const users=loadUsers();
 const user=users.find(u=>u.identity.toLowerCase()===identity.toLowerCase());
 if(!user||user.identity===demoUser.identity||!await matches(user,current))return false;
 Object.assign(user,await credentials(next));
 localStorage.setItem(usersKey,JSON.stringify(users));
 return true;
}
