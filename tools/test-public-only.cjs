'use strict';
const fs=require('node:fs'),path=require('node:path');
const {spawnSync,execFileSync}=require('node:child_process');
const {publicFiles}=require('./public-source.cjs');
const {createTestRun}=require('./test-run.cjs');
const root=path.resolve(__dirname,'..'),scratch=path.join(root,'.codex-temp');
const snapshotRun=createTestRun(scratch,'public-only-');
const snapshot=snapshotRun.directory;
console.log('Public-only test snapshot: '+snapshot);
fs.mkdirSync(path.join(snapshot,'.codex-temp'));
for(const relative of publicFiles(root)) {
  const destination=path.join(snapshot,relative);fs.mkdirSync(path.dirname(destination),{recursive:true});
  fs.copyFileSync(path.join(root,relative),destination);
}
// Share only the installed public toolchain, never the private checkout or build output.
fs.symlinkSync(path.join(root,'node_modules'),path.join(snapshot,'node_modules'),process.platform==='win32'?'junction':'dir');
function run(args) {
  const result=spawnSync(process.execPath,args,{cwd:snapshot,windowsHide:true,encoding:'utf8'});
  fs.appendFileSync(path.join(snapshot,'.codex-temp','checks.log'),(result.stdout||'')+(result.stderr||''));
  return result;
}
const compiled=run(['tools/compile.cjs']);
if(compiled.error||compiled.status!==0) throw new Error('Public-only compilation failed: '+snapshot);
const tested=run(['--test','tests/*.test.cjs']);
if(tested.error||tested.status!==0) throw new Error('Public-only tests failed: '+snapshot);
const full=run(['tools/build.cjs']);
if(full.error||full.status!==0) throw new Error('Public-only full build failed: '+snapshot);
// Reserve only a disposable fixture version, never the actual release version.
const manifestPath=path.join(snapshot,'package.json'), lockPath=path.join(snapshot,'package-lock.json');
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8')), lock=JSON.parse(fs.readFileSync(lockPath,'utf8'));
manifest.version=lock.version=lock.packages[''].version='0.0.0';
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(lockPath,JSON.stringify(lock,null,2)+'\n');
const git=args=>execFileSync('git',['-C',snapshot,...args],{windowsHide:true,stdio:'pipe'});
git(['init','--quiet']); git(['add','--all']);
git(['-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','commit.gpgsign=false','commit','--quiet','-m','public-only fixture']);
const packaged=run(['tools/package.cjs']);
if(packaged.error||packaged.status!==0) throw new Error('Public-only production packaging failed: '+snapshot);
if(fs.existsSync(path.join(snapshot,'proprietary'))) throw new Error('Public snapshot contains private source.');
snapshotRun.clean([],[
  [path.join('.codex-temp','checks.log'),'checks.log'],
  [path.join('dist','codex-navigator-0.0.0.vsix.json'),'package-receipt.json'],
]);
console.log(JSON.stringify({snapshot,publicTests:'passed',fullBuild:'passed',productionPackaging:'passed',fixtureVersion:'0.0.0',privateSourceIncluded:false},null,2));
