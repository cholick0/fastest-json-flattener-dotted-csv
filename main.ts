import{readdirSync,readFileSync,writeFileSync}from'node:fs';
const id=readdirSync('/input')[0];
const rows=JSON.parse(readFileSync('/input/'+id,'utf8'));
const colIdx=new Map(),cols=[],allRows=[];
const esc=s=>/[,"\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
function flat(o,p,idxs,vals){
 for(const k in o){
  const v=o[k],name=p?p+'.'+k:k;
  if(v!==null&&typeof v==='object'&&!Array.isArray(v))flat(v,name,idxs,vals);
  else{
   let i=colIdx.get(name);
   if(i===undefined){i=cols.length;colIdx.set(name,i);cols.push(name)}
   idxs.push(i);
   vals.push(v===null?'':typeof v==='string'?esc(v):Array.isArray(v)?esc(JSON.stringify(v)):''+v);
  }
 }
}
for(const r of rows){const idxs=[],vals=[];flat(r,'',idxs,vals);allRows.push(idxs,vals)}
const sorted=[...cols].sort();
const pos=new Int32Array(cols.length);
for(let i=0;i<sorted.length;i++)pos[colIdx.get(sorted[i])]=i;
const n=sorted.length;
let out=sorted.map(esc).join(',')+'\n';
for(let r=0;r<allRows.length;r+=2){
 const idxs=allRows[r],vals=allRows[r+1];
 if(n===0){out+='\n';continue}
 const cells=new Array(n).fill('');
 for(let j=0;j<idxs.length;j++)cells[pos[idxs[j]]]=vals[j];
 out+=cells.join(',')+'\n';
}
writeFileSync('/output/'+id.replace(/\.in$/,'.out'),out);
