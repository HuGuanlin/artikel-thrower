// Build the standalone edition and, with --pages, the static GitHub Pages site.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const src=path.join(root,'src');
const assets=path.join(root,'assets');
const read=name=>fs.readFileSync(path.resolve(src,name),'utf8');
const asset=name=>fs.readFileSync(path.join(assets,name),'base64');
const kit=name=>asset('kenney-food-kit/'+name);
const props=[...require('../data/study-props.json'),...require('../data/dining-props.json'),'apple','tomato','loaf','loaf-round','carton','cheese-cut','egg',
  'lemon','orange','chocolate-wrapper','salad','soda-bottle','soda-glass','glass','cake',
  'cup-coffee','cake-birthday','utensil-fork','utensil-spoon','plate','pot-lid','soda-can','mug'];
const {buildSync,transformSync}=require('esbuild');
const js=buildSync({
  entryPoints:[path.join(src,'main.js')],
  banner:{js:require('../src/license.cjs')({three:true})},
  bundle:true,platform:'browser',format:'iife',write:false,minify:true,
  target:['chrome99','safari15.4','firefox101'],legalComments:'inline',charset:'utf8',
}).outputFiles[0].text.replace(/[ \t]+$/gm,'');
const closet=read('../tools/preview/index.html').split('<section id="closet"')[1].split('</section>')[0];
const sheets=Array.from({length:6},(_,i)=>'places-'+(i+1));
const styles=['../tools/preview/style.css','effects.css','game.css','closet-fix.css',
  'panel-fix.css','home.css','account.css','learn.css'].map(read).join('\n');
const book=require('../src/wordbook.cjs')();
const models=JSON.stringify(Object.fromEntries(props.map(name=>[name,kit(name+'.glb')])));
const icon=read('favicon.svg');
const output=path.join(root,'build');
const common={
  LICENSE:read(path.join(root,'node_modules/three/LICENSE')),
  CLOSET:'<section id="closet"'+closet.replace('穿这套去试投 ','')+'</section>',
  PALETTE:kit('Textures/colormap.png')
};

function render(web){
  const scene=sheets.map((name,i)=>{
    const url=web?'assets/'+name+'.webp':'data:image/png;base64,'+asset('art/'+name+'.png');
    return '[data-sheet="'+(i+1)+'"]{background-image:url('+url+')}';
  }).join('\n');
  const css=web?transformSync(styles,{loader:'css',minify:true,target:['chrome99','safari15.4','firefox101']}).code:styles;
  const fields={
    ...common,
    ICON:web?'favicon.svg':'data:image/svg+xml;base64,'+Buffer.from(icon).toString('base64'),
    STYLE:require('../src/fonts.cjs')(web?'assets/':'')+css+'\n'+scene,
    SCENE:web?'assets/bins-clean.webp':'data:image/png;base64,'+asset('art/bins-clean.png'),
    BOOK:web?'':'<script type="application/json" id="vocabulary-file">'+book+'</script>',
    BOOKLINK:web?' href="vocabulary.html"':'',
    PROPFILE:web?' data-src="assets/props.json"':'', PROPS:web?'':models,
    HANDFILE:web?' data-src="assets/player-hand.glb"':'', HAND:web?'':asset('models/player-hand.glb'),
    SECONDFILE:web?' data-src="assets/character02.glb"':'', SECOND:web?'':asset('models/character02.glb'),
    SCRIPT:web?'<script src="assets/game.js"></script>':'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>'
  };
  return read('index.html').replace(/@@([A-Z]+)@@/g,(_,name)=>{
    if(!Object.hasOwn(fields,name))throw Error('Unknown template field '+name);
    return fields[name];
  });
}

const page=render(false);
fs.writeFileSync(path.join(output,'Artikel thrower.html'),page);
console.log('Standalone',Buffer.byteLength(page),'bytes');
if(process.argv.includes('--pages')){
  // Only game assets belong here. Never copy the project, raw photos, or databases.
  const site=path.join(root,'docs');
  const web=path.join(output,'web-optimized');
  fs.mkdirSync(path.join(site,'assets'),{recursive:true});
  const files=new Map([
    ['index.html',render(true)],['favicon.svg',icon],['.nojekyll',''],
    ['assets/game.js',js],['assets/props.json',models],
    ['assets/player-hand.glb',fs.readFileSync(path.join(assets,'models/player-hand.glb'))],
    ['vocabulary.html',Buffer.from(book,'base64')]
  ]);
  for(const name of ['NotoSansSC.woff2','NotoSansLatin.woff2']){
    files.set('assets/'+name,fs.readFileSync(path.join(assets,'fonts',name)));
  }
  for(const name of [...sheets,'bins-clean']){
    files.set('assets/'+name+'.webp',fs.readFileSync(path.join(web,name+'.webp')));
  }
  files.set('assets/character02.glb',fs.readFileSync(path.join(web,'character02.glb')));
  let total=0;
  for(const [name,content] of files){
    fs.writeFileSync(path.join(site,name),content);
    total+=Buffer.byteLength(content);
  }
  console.log('GitHub Pages',files.size,'files,',total,'bytes');
}
