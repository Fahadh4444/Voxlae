// Test-only loader for the existing TypeScript sources; no build output or new runtime dependency.
import fs from 'node:fs';
import path from 'node:path';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const original = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  return original.call(this,request.startsWith('@/') ? path.join(root,'src',request.slice(2)) : request,parent,...rest);
};
Module._extensions['.ts'] = (loadedModule,filename) => {
  const output = ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
  loadedModule._compile(output,filename);
};
