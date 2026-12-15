// Flatten nested JSON objects to dotted columns, write exact CSV bytes.
// Pass 1 walks every row once, interning each key path in a trie so a dotted
// column name is built once per distinct path, not once per cell; leaf cells
// are stored as (column index, formatted text) pairs per row. Columns are
// then sorted with the default string sort (UTF-16 code-unit order), and
// pass 2 emits each row either dense (fill + join) or sparse (packed-key
// sort + cached comma runs for the empty cells between present ones).
import{readdirSync,readFileSync,writeFileSync}from'node:fs';
// The grader mounts /input and /output; grade-local passes the same two
// directories through the environment instead, so honour those when set.
const inDir=process.env.MAKEFUN_INPUT_DIR||'/input';
const outDir=process.env.MAKEFUN_OUTPUT_DIR||'/output';
const id=readdirSync(inDir)[0],rows=JSON.parse(readFileSync(inDir+'/'+id,'utf8'));
const colIdx=new Map(),cols=[],all=[],root=new Map();
// Quote exactly when the field holds a comma, quote, LF or CR; inner quotes
// are doubled. Checking the quote first lets the common comma/newline cases
// skip the replaceAll scan entirely, since there is nothing to double.
const esc=s=>s.indexOf('"')>=0?'"'+s.replaceAll('"','""')+'"'
:s.indexOf(',')>=0||s.indexOf('\n')>=0||s.indexOf('\r')>=0?'"'+s+'"':s;
function flat(o,map,p,idxs,vals){for(const k in o){const v=o[k];
// p is the dotted prefix, or null at the root. A null sentinel (not '')
// keeps an empty-string key distinct from the root: {"":{"b":1}} names
// the column ".b", not "b".
let nd=map.get(k);if(nd===undefined){nd={n:p===null?k:p+'.'+k,i:-1,c:null};map.set(k,nd)}
if(v!==null&&typeof v==='object'&&!Array.isArray(v)){if(nd.c===null)nd.c=new Map();flat(v,nd.c,nd.n,idxs,vals)}
else{if(nd.i<0){let i=colIdx.get(nd.n);if(i===undefined){i=cols.length;colIdx.set(nd.n,i);cols.push(nd.n)}nd.i=i}
idxs.push(nd.i);
// One typeof dispatch formats the leaf: strings as their decoded text,
// arrays as compact JSON (never flattened), null as an empty cell that
// still names its column, numbers/booleans in JSON.stringify form via ''+v.
const t=typeof v;
vals.push(t==='string'?esc(v):t==='object'?v===null?'':esc(JSON.stringify(v)):''+v)}}}
for(const r of rows){const a=[],b=[];flat(r,root,null,a,b);all.push(a,b)}
const sorted=[...cols].sort(),pos=new Int32Array(cols.length);
for(let i=0;i<sorted.length;i++)pos[colIdx.get(sorted[i])]=i;
const n=sorted.length,commas=[''];
// Cache comma runs for empty-cell gaps, but cap the cache: caching every
// length up to n costs O(n^2) characters, which explodes on a table with
// tens of thousands of columns. Gaps past the cap are rare and repeat-built.
const cap=Math.min(n,2048);
for(let i=1;i<=cap;i++)commas.push(commas[i-1]+',');
const run=k=>k<=cap?commas[k]:','.repeat(k);
let out=sorted.map(esc).join(',')+'\n';
for(let r=0;r<all.length;r+=2){const idxs=all[r],vals=all[r+1],m=idxs.length;
if(!n){out+='\n';continue}
if(!m){out+=run(n-1)+'\n';continue}
// Dense rows (at least half the columns present) fill an array and join;
// sparse rows sort only their present cells and emit comma runs between.
if(m*2>=n){const cells=new Array(n).fill('');
for(let j=0;j<m;j++)cells[pos[idxs[j]]]=vals[j];
out+=cells.join(',')+'\n'}
else{
// Pack (sorted position, cell index) into one double: position*2^22+index.
// A row holds far fewer than 2^22 cells (the input is at most 4 MiB), and
// the product stays exact in a double, so the typed-array numeric sort
// orders cells by column and the index is recovered by subtraction.
const keys=new Float64Array(m);
for(let j=0;j<m;j++)keys[j]=pos[idxs[j]]*4194304+j;
keys.sort();let prev=-1;
for(let j=0;j<m;j++){const key=keys[j],p=Math.floor(key/4194304);
out+=run(prev<0?p:p-prev)+vals[key-p*4194304];prev=p}
out+=run(n-1-prev)+'\n'}}
writeFileSync(outDir+'/'+id.replace(/\.in$/,'.out'),out);
