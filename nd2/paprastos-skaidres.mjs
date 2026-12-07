import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const {makeSpeakerNotesParagraphs}=await import(pathToFileURL('C:/Users/manta/.codex/plugins/cache/openai-primary-runtime/presentations/26.1130.10127/skills/presentations/container_tools/artifact_tool_utils.mjs').href);
function text(slide,name,value,x,y,w,h,size=26,color='#FFFFFF',font='Arial'){
 const s=slide.shapes.add({geometry:'textbox',name,position:{left:x,top:y,width:w,height:h},fill:'none',line:{fill:'none',width:0}});
 s.text=value;s.text.style={typeface:font,fontSize:`${size}pt`,color,insets:0,verticalAlignment:'top',wrap:'word'};return s;
}
function table(slide,values,widths,size){
 const t=slide.tables.add({rows:values.length,columns:values[0].length,left:105,top:210,width:1070,height:335,values,columnWidths:widths});
 t.borders.assign({fill:'#E3F0F5',width:1});
 for(let r=0;r<values.length;r++)for(let c=0;c<values[0].length;c++){
  const cell=t.getCell(r,c);cell.fill=r===0?'#163E52':r%2?'#E7EFF3':'#FFFFFF';
  cell.text.style={typeface:'Arial',fontSize:`${size||22}pt`,color:r===0?'#FFFFFF':'#152D39',bold:r===0,insets:8,verticalAlignment:'middle'};
 }
}
export async function build({presentation,input}){
 const {start=0,end=1,replace=false}=input||{};
 const specs=JSON.parse(await fs.readFile(path.join(here,'paprastos-skaidres.json'),'utf8'));
 if(replace)presentation.slides.delete(presentation.slides.items.map((s,i)=>i));
 for(let i=start;i<end;i++){
  const spec=specs[i];const slide=presentation.slides.add({width:1280,height:720});
  slide.background.fill=i===0?'#134770':'#17232B';
  slide.shapes.add({geometry:'rect',position:{left:35,top:40,width:4,height:640},fill:'#82FFFF',line:{fill:'none',width:0}});
  if(i===0){
   text(slide,'Title',spec.title,100,215,1080,110,44);
   text(slide,'Subtitle',spec.subtitle,102,365,1040,130,28);
   text(slide,'Date','2026 m. gruodžio 7 d.',102,535,1040,50,21,'#BDECF5');
  }else{
   text(slide,'Title',spec.title,100,60,1080,90,32);
   if(spec.table)table(slide,spec.table,spec.widths,spec.tableSize);
   if(spec.body)spec.body.forEach((v,j)=>text(slide,'Body '+j,v,105,205+j*90,1050,85,spec.bodySize||28));
   if(spec.columns)spec.columns.forEach((v,j)=>{
    text(slide,'Panel heading',v.heading,105+j*545,198,500,50,27,'#82FFFF');
    text(slide,v.code?'Code':'Explanation',v.text,105+j*545,270,500,275,v.code?18:25,'#FFFFFF',v.code?'Consolas':'Arial');
   });
   if(spec.code){
    slide.shapes.add({geometry:'rect',position:{left:98,top:205,width:660,height:330},fill:'#102E3F',line:{fill:'#2E5368',width:1}});
    text(slide,'Code',spec.code,117,226,623,300,18.5,'#FFFFFF','Consolas');
    spec.side.forEach((v,j)=>text(slide,'Explanation '+j,v,800,220+j*105,370,100,25));
   }
   if(spec.note)text(slide,'Qualification',spec.note,105,585,1060,65,20,'#BDECF5');
   text(slide,'Source','Šaltinis: '+spec.source,105,672,1020,28,10.5,'#A9BFCA');
   text(slide,'Page',String(i+1),1195,670,40,30,12,'#A9BFCA');
  }
  slide.speakerNotes.text=makeSpeakerNotesParagraphs({cues:spec.cues,sources:[spec.source]});
 }
 return {slides:presentation.slides.items.length,batch:[start,end]};
}
