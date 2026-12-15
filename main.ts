import{readdirSync,readFileSync,writeFileSync}from'node:fs';
const id=readdirSync('/input')[0],rows=JSON.parse(readFileSync('/input/'+id,'utf8'));
const colIdx=new Map(),cols=[],all=[],root=new Map();
const esc=s=>/[,"\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
function flat(o,map,p,idxs,vals){for(const k in o){const v=o[k];
let nd=map.get(k);if(nd===undefined){nd={n:p?p+'.'+k:k,i:-1,c:null};map.set(k,nd)}
if(v!==null&&typeof v==='object'&&!Array.isArray(v)){if(nd.c===null)nd.c=new Map();flat(v,nd.c,nd.n,idxs,vals)}
else{if(nd.i<0){let i=colIdx.get(nd.n);if(i===undefined){i=cols.length;colIdx.set(nd.n,i);cols.push(nd.n)}nd.i=i}
idxs.push(nd.i);vals.push(v===null?'':typeof v==='string'?esc(v):Array.isArray(v)?esc(JSON.stringify(v)):''+v)}}}
for(const r of rows){const a=[],b=[];flat(r,root,'',a,b);all.push(a,b)}
const sorted=[...cols].sort(),pos=new Int32Array(cols.length);
for(let i=0;i<sorted.length;i++)pos[colIdx.get(sorted[i])]=i;
const n=sorted.length,commas=[''];
for(let i=1;i<=n;i++)commas.push(commas[i-1]+',');
let out=sorted.map(esc).join(',')+'\n';
for(let r=0;r<all.length;r+=2){const idxs=all[r],vals=all[r+1],m=idxs.length;
if(!n){out+='\n';continue}
if(!m){out+=commas[n-1]+'\n';continue}
if(m*2>=n){const cells=new Array(n).fill('');
for(let j=0;j<m;j++)cells[pos[idxs[j]]]=vals[j];
out+=cells.join(',')+'\n'}
else{const keys=new Float64Array(m);
for(let j=0;j<m;j++)keys[j]=pos[idxs[j]]*4194304+j;
keys.sort();let prev=-1;
for(let j=0;j<m;j++){const key=keys[j],p=Math.floor(key/4194304);
out+=commas[prev<0?p:p-prev]+vals[key-p*4194304];prev=p}
out+=commas[n-1-prev]+'\n'}}
writeFileSync('/output/'+id.replace(/\.in$/,'.out'),out);
