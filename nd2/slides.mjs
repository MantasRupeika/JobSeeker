import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const helperPath='C:/Users/manta/.codex/plugins/cache/openai-primary-runtime/presentations/26.1130.10127/skills/presentations/container_tools/artifact_tool_utils.mjs';
const {makeSpeakerNotesParagraphs}=await import(pathToFileURL(helperPath).href);
const FONT='Tw Cen MT';
function text(slide,name,value,x,y,w,h,size=22,color='#FFFFFF',bold=false) {
  const shape=slide.shapes.add({geometry:'textbox',name,position:{left:x,top:y,width:w,height:h},fill:'none',line:{fill:'none',width:0}});
  shape.text=value; shape.text.style={fontFamily:FONT,fontSize:`${size}pt`,color,bold,insets:0,verticalAlignment:'top',wrap:'word'};
  return shape;
}
function circuit(slide) {
  // Editable vector motif and palette taken from the ND1 reference theme.
  for (const [x,y,h] of [[15,0,200],[30,0,150],[45,0,105],[16,500,220],[33,565,155],[1260,0,170],[1240,540,180]]) {
    slide.shapes.add({geometry:'rect',position:{left:x,top:y,width:1.6,height:h},fill:'#63CDE3',line:{fill:'none',width:0}});
    slide.shapes.add({geometry:'ellipse',position:{left:x-6,top:y+(y===0?h:0)-6,width:13,height:13},fill:'#171B20',line:{fill:'#82FFFF',width:1.5}});
  }
}
function table(slide,values,widths,y=192,height=330,size=19) {
  const t=slide.tables.add({rows:values.length,columns:values[0].length,left:120,top:y,width:1040,height,values,columnWidths:widths});
  t.borders.assign({fill:'#FFFFFF',width:1});
  for(let r=0;r<values.length;r++)for(let c=0;c<values[0].length;c++) {
    const cell=t.getCell(r,c); cell.fill=r===0?'#000000':r%2?'#D0D0D0':'#E6E6E6';
    cell.text.style={fontFamily:FONT,fontSize:`${size}pt`,color:r===0?'#FFFFFF':'#121212',bold:r===0,insets:6,verticalAlignment:'middle'};
  }
  return t;
}
export async function build({presentation,input}) {
  const {start=0,end=1}=input||{};
  const specs=JSON.parse(await fs.readFile(path.join(here,'slides.json'),'utf8'));
  for(let i=start;i<end;i++) {
    const spec=specs[i];
    const slide=i===0&&presentation.slides.items.length===1 ? presentation.slides.getItem(0):presentation.slides.add({width:1280,height:720});
    slide.size={width:1280,height:720}; slide.background.fill=i===0?'#134770':'#171B20'; circuit(slide);
    if(i===0) {
      text(slide,'Title',spec.title,170,230,980,190,42);
      text(slide,'Subtitle',spec.subtitle,172,433,980,85,24);
      const date=text(slide,'Date','2026 m. gruodžio 7 d.',172,540,750,36,19,'#C6EEF6');
      date.text.style={fontFamily:FONT,fontSize:'19pt',color:'#C6EEF6',italic:true,insets:0};
    } else {
      text(slide,'Title',spec.title,120,72,1050,66,32);
      if(spec.subtitle)text(slide,'Subtitle',spec.subtitle,120,143,1040,52,19,'#BDECF5');
      if(spec.table)table(slide,spec.table,spec.widths,spec.tableY||220,spec.tableHeight||330,spec.tableSize||19);
      if(spec.body) {
        const top=spec.bodyY||215;
        spec.body.forEach((p,j)=>text(slide,'Body '+j,p,125,top+j*(spec.bodyStep||86),1030,spec.bodyHeight||76,spec.bodySize||23));
      }
      if(spec.columns)spec.columns.forEach((col,j)=>{
        text(slide,'Panel heading',col.heading,125+j*540,214,495,44,24,'#82FFFF');
        text(slide,'Code or explanation',col.text,125+j*540,276,495,290,col.size||21);
      });
      if(spec.image)slide.images.add({path:path.join(here,spec.image),position:{left:170,top:210,width:940,height:385},fit:'contain'});
      if(spec.note)text(slide,'Qualification',spec.note,125,592,1035,48,18,'#BDECF5');
      text(slide,'Source','Šaltinis: '+spec.source,120,660,1000,30,11,'#ADB7C0');
      text(slide,'Page',String(i+1),1160,660,40,30,12,'#ADB7C0');
    }
    slide.speakerNotes.text=makeSpeakerNotesParagraphs({cues:spec.cues||[],sources:[spec.source||'PSK ND1.pptx, ND2 užduotis ir nd2/evidence']});
  }
  return {slides:presentation.slides.items.length,batch:[start,end]};
}
