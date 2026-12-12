/* Tamil script data and the reading guide (transliteration). */
const V_IND={'அ':0,'ஆ':1,'இ':2,'ஈ':3,'உ':4,'ஊ':5,'எ':6,'ஏ':7,'ஐ':8,'ஒ':9,'ஓ':10,'ஔ':11};
const V_SIGN={'ா':1,'ி':2,'ீ':3,'ு':4,'ூ':5,'ெ':6,'ே':7,'ை':8,'ொ':9,'ோ':10,'ௌ':11};
const SIGN_LIST=['','ா','ி','ீ','ு','ூ','ெ','ே','ை','ொ','ோ','ௌ'];
const VOWELS=['அ','ஆ','இ','ஈ','உ','ஊ','எ','ஏ','ஐ','ஒ','ஓ','ஔ'];
const CONS='கஙசஜஞடணதநனபமயரறலளழவஶஷஸஹ';
const V_ISO=['a','ā','i','ī','u','ū','e','ē','ai','o','ō','au'];
const V_SP=['a','aa','i','ee','u','oo','e','ē','ai','o','ō','au'];
const C_ISO={'க':'k','ங':'ṅ','ச':'c','ஜ':'j','ஞ':'ñ','ட':'ṭ','ண':'ṇ','த':'t','ந':'n','ன':'ṉ','ப':'p','ம':'m','ய':'y','ர':'r','ற':'ṟ','ல':'l','ள':'ḷ','ழ':'ḻ','வ':'v','ஶ':'ś','ஷ':'ṣ','ஸ':'s','ஹ':'h'};
const C_SP={'ங':'ng','ஞ':'ny','ண':'n','ந':'n','ன':'n','ம':'m','ய':'y','ர':'r','ல':'l','வ':'v','ழ':'zh','ள':'l','ஜ':'j','ஷ':'sh','ஸ':'s','ஹ':'h','ஶ':'sh'};
const CODA_SP=Object.assign({'க':'k','ச':'t','ட':'t','த':'t','ப':'p','ற':'r','ங':'n','ஞ':'n'},C_SP,{'ங':'n','ஞ':'n'});
const HARD=new Set(['க','ச','ட','த','ப','ற']);
const NASAL=new Set(['ங','ஞ','ண','ந','ம','ன']);

function units(word){
  const s=[...word.normalize('NFC')],out=[];
  for(let i=0;i<s.length;i++){
    const ch=s[i];
    if(ch in V_IND){out.push({v:V_IND[ch]});continue}
    if(ch==='ஃ'){out.push({ay:1});continue}
    if(CONS.includes(ch)){
      const nx=s[i+1];
      if(nx==='்'){out.push({c:ch,v:-1});i++}
      else if(nx in V_SIGN){out.push({c:ch,v:V_SIGN[nx]});i++}
      else out.push({c:ch,v:0});
      continue;
    }
    out.push({raw:ch});
  }
  return out;
}
function isoWord(w){
  return units(w).map(u=>u.raw!==undefined?u.raw:u.ay?'ḵ':u.c?C_ISO[u.c]+(u.v>=0?V_ISO[u.v]:''):V_ISO[u.v]).join('');
}
// A reading guide that follows how Tamil is actually pronounced:
// க is k at the start, g between vowels, kk when doubled; ற்ற reads "tr", ன்ற reads "ndr", and so on.
function spokenWord(w){
  const u=units(w);let out='';
  for(let i=0;i<u.length;i++){
    const x=u[i],prev=u[i-1],next=u[i+1];
    if(x.raw!==undefined){out+=x.raw;continue}
    if(x.ay){out+='h';continue}
    if(!x.c){out+=V_SP[x.v];continue}
    if(x.v===-1){
      if(x.c==='ச'){out+=(next&&next.c==='ச')?'t':'ch';continue}
      if(x.c==='த'){out+=(next&&next.c==='த')?'t':'th';continue}
      if(x.c==='ங'){out+=(next&&next.c==='க')?'n':'ng';continue}
      out+=(x.c==='ற'&&next&&next.c==='ற')?'t':(x.c==='ட'&&next&&next.c&&!HARD.has(next.c))?'d':(CODA_SP[x.c]||C_ISO[x.c]);continue}
    const initial=!prev||prev.raw!==undefined;
    const pc=prev&&prev.c&&prev.v===-1?prev.c:null;
    let cs;
    if(HARD.has(x.c)){
      const gem=pc===x.c,nas=pc&&NASAL.has(pc),vl=(pc&&HARD.has(pc))||(prev&&prev.ay);
      switch(x.c){
        case'க':cs=initial||gem||vl?'k':'g';if(nas)cs='g';break;
        case'ச':cs=initial?'s':gem||vl?'ch':nas?'j':'s';break;
        case'ட':cs=initial||gem||vl?'t':'d';if(nas)cs='d';break;
        case'த':cs=initial||gem||vl?'th':'dh';if(nas)cs='dh';break;
        case'ப':cs=nas||(prev&&prev.v>=0)?'b':'p';break;
        case'ற':cs=gem?'r':pc==='ன'?'dr':'r';break;
      }
    } else cs=C_SP[x.c]||C_ISO[x.c];
    out+=cs+V_SP[x.v];
  }
  return out;
}
const clean=s=>s.replace(/\|/g,'');
function trWith(fn,s){return s.replace(/[஀-௿|]+/g,m=>m.split('|').map(fn).join(''))}
function tr(s){return trWith(prefs.tr==='iso'?isoWord:spokenWord,s)}
const TD='௦௧௨௩௪௫௬௭௮௯';
const taNum=n=>String(n).split('').map(d=>TD[d]).join('');

