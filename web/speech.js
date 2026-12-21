// Use sentence boundaries first, then clause/word boundaries for very long prose.
// Keep punctuation and separators so every code point can be accounted for.
export function passages(text){
 const out=[]
 let current=''
 for(const {segment} of new Intl.Segmenter('en',{granularity:'sentence'}).segment(text)){
  let tail=segment
  const target=()=>out.length?142:72
  if(current && current.length+tail.length>target()){out.push(current);current=''}
  while(tail.length>target()+35){
   const prefix=tail.slice(0,target()+1)
   const clause=Array.from(prefix.matchAll(/[,;:—]\s+/g)).pop()?.index??-1
   let cut=clause>target()*.48?clause+2:prefix.lastIndexOf(' ')+1
   if(cut<target()*.38)cut=target()
   if(/[\uD800-\uDBFF]/.test(tail[cut-1]))cut--
   out.push(tail.slice(0,cut));tail=tail.slice(cut)
  }
  current+=tail
 }
 if(current)out.push(current)
 return out
}
export function pronounce(s){
 return s.replace(/\b(ALPINE|WHITEOUT|BARROS)\b/g,w=>w[0]+w.slice(1).toLowerCase())
  .replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[*_`#]/g,' ').replace(/\s+/g,' ').trim()
}
