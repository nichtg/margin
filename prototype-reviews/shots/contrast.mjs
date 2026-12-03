const hex = h => { h=h.replace('#',''); return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255); };
const lin = c => c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;
const L = h => { const [r,g,b]=hex(h).map(lin); return 0.2126*r+0.7152*g+0.0722*b; };
const cr = (a,b) => { const [x,y]=[L(a),L(b)].sort((p,q)=>q-p); return ((x+0.05)/(y+0.05)).toFixed(2); };
const pairs = JSON.parse(process.argv[2]);
for (const [name,a,b] of pairs) console.log(name.padEnd(42), a, 'on', b, cr(a,b));
