// Include both font subsets and their notices in standalone and hosted exports.
const fs=require('node:fs');
const path=require('node:path');
const read=(file,encoding)=>fs.readFileSync(path.resolve(__dirname,'../assets/fonts',file),encoding);
module.exports=function fonts(prefix=''){
  function face(family,file,license){
    const src=prefix?prefix+file:'data:font/woff2;base64,'+read(file,'base64');
    return '/*! '+read(license,'utf8').replace(/[ \t]+$/gm,'')+' */\n'+
      '@font-face{font-family:"'+family+'";font-weight:400 900;font-style:normal;font-display:swap;'+
      'src:url('+src+') format("woff2")}\n';
  }
  return face('Noto Sans SC','NotoSansSC.woff2','OFL.txt')+
    face('Noto Sans','NotoSansLatin.woff2','OFL-Latin.txt')+
    ':root{--ui:"Noto Sans SC","Noto Sans",sans-serif}\n';
};
