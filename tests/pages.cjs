// Exercise the real Pages output below a repository prefix. Only an ephemeral
// loopback port and the static files in docs/ are exposed during the test.
const {createServer}=require('node:http');
const {readFile,realpath}=require('node:fs/promises');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const assert=require('node:assert/strict');

const prefix='/artikel-thrower/';
const types={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp',
  '.svg':'image/svg+xml','.avif':'image/avif','.woff2':'font/woff2','.woff':'font/woff',
  '.wasm':'application/wasm','.ogg':'audio/ogg','.mp3':'audio/mpeg'
};
const full=['smoke','flows','feedback','layout','sweep','book'];

async function main(){
  const args=process.argv.slice(2);
  const tasks=!args.length?['smoke']:args.length===1&&args[0]==='--full'?full:args;
  for(const name of tasks)assert.ok(full.includes(name),'Choose --full or any of: '+full.join(', '));
  const docs=await realpath(path.join(__dirname,'..','docs'));
  const served=new Set();
  const server=createServer(async(req,res)=>{
    const reject=status=>res.writeHead(status).end();
    if(!['GET','HEAD'].includes(req.method))return reject(405);
    try{
      const request=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
      if(!request.startsWith(prefix))return reject(404);
      const key=request.slice(prefix.length)||'index.html';
      if(/[\\:\0]/.test(key)||key.split('/').some(s=>!s||s.startsWith('.')))return reject(404);
      const mime=types[path.extname(key).toLowerCase()];
      if(!mime)return reject(404);
      const file=await realpath(path.join(docs,key));
      if(!file.startsWith(docs+path.sep))return reject(404);
      const content=await readFile(file);
      served.add(key);
      res.writeHead(200,{'Content-Type':mime,'Content-Length':content.length,
        'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
      res.end(req.method==='HEAD'?undefined:content);
    }catch{reject(404)}
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try{
    const address='http://127.0.0.1:'+server.address().port+prefix;
    console.log('Testing '+address);
    for(const name of tasks){
      console.log('Running '+name);
      const child=spawn(process.execPath,[path.join(__dirname,name+'.cjs')],{
        stdio:'inherit',env:{...process.env,GAME_URL:address}
      });
      const [code,signal]=await once(child,'close');
      if(code!==0)throw Error(name+' failed ('+(signal||code)+')');
    }
    assert.ok(served.has('index.html'),'No request for the game');
    assert.ok([...served].some(k=>k.startsWith('assets/')),'The app did not load assets from its project directory');
    console.log('Pages checks passed with '+served.size+' local files.');
  }finally{
    server.close();
    server.closeAllConnections();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1});
