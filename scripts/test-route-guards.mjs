/** Regression: sign-out must land on sign-in even when route guards rerender first. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
const nativeRequire=createRequire(import.meta.url);
let state;
const Navigate=()=>null;
const Loader=()=>null;
function load(path) {
  const loaded={exports:{}};
  const code=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const dependency=name=>{
    if(name.endsWith('UserContext'))return {useUser:()=>state};
    if(name==='@/lib/router')return {Navigate};
    if(name.endsWith('roleRoutes'))return {getDashboardRoute:()=>'/influencer/dashboard'};
    if(name.endsWith('VoxlaeLoader'))return {__esModule:true,default:Loader};
    if(name.endsWith('api/types'))return {};
    return nativeRequire(name);
  };
  new Function('require','module','exports',code)(dependency,loaded,loaded.exports);
  return loaded.exports;
}
const routes=load('src/components/guards/RouteGuards.tsx');
const RoleGuard=load('src/components/guards/RoleGuard.tsx').default;
const AdminGuard=load('src/components/guards/AdminGuard.tsx').default;
const content='private content';
for(const render of [()=>routes.ProtectedRoute({children:content}),()=>routes.RoleProtectedRoute({children:content,allowedRoles:['INFLUENCER']}),()=>RoleGuard({children:content,requiredRole:'INFLUENCER'}),()=>AdminGuard({children:content})]) {
  state={isAuthenticated:false,isAuthLoading:false,user:null,activeRole:null};
  const result=render();assert.equal(result.type,Navigate);assert.equal(result.props.to,'/signin');assert.equal(result.props.replace,true);
  state={isAuthenticated:true,isAuthLoading:false,user:{isAdmin:true},activeRole:'INFLUENCER'};
  assert.equal(render().props.children,content,'Authorized content remains accessible');
}
state={isAuthenticated:true,isAuthLoading:false,user:{isAdmin:false},activeRole:'INFLUENCER'};
assert.equal(AdminGuard({children:content}).props.to,'/','Non-admin account still denied admin access');
assert.equal(routes.PublicOnlyRoute({children:'signin'}).props.to,'/influencer/dashboard','Signed-in auth-page redirect remains intact');
console.log('PASS: protected/role/admin guards send signed-out visitors to sign-in; authorized content and admin denial remain correct.');
