/* Tap-for-meaning hints for every word that appears in a lesson sentence or story but isn't
   itself a vocabulary item. Vocabulary words and kural words get their hints from their own entries. */
const HINTS={
"அணிந்தேன்":"I wore","அணை":"turn off, put out","அதன்":"its","அதன்படி":"according to it","அதிகமாக":"a lot, too much","அதுவும்":"that too","அந்தக்":"that (before a noun)",
"அப்படியென்றால்":"then, in that case","அம்மாவிடம்":"to Amma, with Amma","அருண்":"Arun (a name)","அலுவலகத்துக்குப்":"to the office","அழகாக":"beautiful, beautifully","அழாதே":"don't cry",
"அவனுக்குக்":"to him","அவன்":"he (familiar)","அவருக்குப்":"to him or her (respectful)","அவளுடைய":"her (possessive)","அவள்":"she","ஆமாம்":"yes","இது":"this","இதைத்":"this (as the object)",
"இதோ":"here it is, here you are","இந்த":"this (before a noun)","இந்தச்":"this (before a noun)","இந்தப்":"this (before a noun)","இனிப்பாக":"sweet","இருக்கின்றன":"are, there are (things)",
"இருக்கிறதா":"is there?","இருக்கிறான்":"is, there is (he)","இருக்கிறாய்":"are (you, familiar)","இருக்கிறார்":"is (respectful)","இருக்கிறார்கள்":"are (they)","இருக்கிறாள்":"is (she)",
"இருக்கிறீர்கள்":"are (you, polite)","இறங்குவேன்":"I will get off","இல்லாமல்":"without","இவன்":"he, this boy","இவள்":"she, this girl","உங்களுக்கு":"to you, for you (polite)",
"உங்களுக்குத்":"to you (polite)","உங்களைப்":"you (polite, as the object)","உட்காருங்கள்":"please sit","உட்கார்":"sit","உதவ":"to help","உறவினர்கள்":"relatives","உலகம்":"world",
"உள்ளே":"inside, in","எங்கள்":"our (not yours)","எடுங்கள்":"please take","எனக்குக்":"to me, for me","எனக்குத்":"to me, for me","எனக்குப்":"to me, for me","எப்படிச்":"how",
"எளிதாக":"easy, easily","எழுந்திருக்கிறேன்":"I get up","ஏறுங்கள்":"please get on","ஏற்றுங்கள்":"please light","ஏழாம்":"seventh","கசடறக்":"thoroughly, without a flaw",
"கடற்கரைக்கு":"to the beach","கடினமாக":"difficult, hard","கடைசி":"last, final","கட்டிலின்":"of the bed","கண்ணாடி":"glasses, mirror","கண்ணே":"my dear (literally “eye”)",
"கண்ணை":"the eyes (as the object)","கதவைத்":"the door (as the object)","கதை":"story","கத்தரிக்காய்":"brinjal, eggplant","கனமாக":"heavy","கப்பல்":"boat, ship","கருப்பாக":"dark, black",
"கற்றுக்கொடுக்கிறாள்":"she teaches","கற்றுக்கொள்கிறேன்":"I am learning","கற்றுக்கொள்வேன்":"I will learn","களைப்பாக":"tired","கவலைப்படாதே":"don't worry","காகிதக்":"paper (before a noun)",
"காரமாக":"spicy","கார்":"car","காற்றும்":"the wind too","காலையில்":"in the morning","குடிக்கிறாள்":"she drinks","குடிக்கிறேன்":"I drink","குமார்":"Kumar (a name)","குறளா":"a kural?",
"குறைத்துக்":"lowering, having reduced","குளிக்கிறேன்":"I bathe","குளிராக":"cold","குழந்தைகள்":"children","குழந்தைக்கு":"to the child","கேட்டார்":"asked (respectful)","கொடுங்கள்":"please give",
"கொண்டாடுகிறோம்":"we celebrate","கோயிலுக்குப்":"to the temple","சமைக்கிறார்":"is cooking (respectful)","சமையலறையில்":"in the kitchen","சர்க்கரை":"sugar","சாப்பிடுகிறேன்":"I eat, I am eating",
"சாப்பிடுகிறோம்":"we eat, we are eating","சாப்பிடுங்கள்":"please eat, please take","சாப்பிடுவோம்":"we will eat, let's eat","சாப்பிட்ட":"(having) eaten","சாப்பிட்டார்கள்":"they ate",
"சிரிக்கிறது":"is laughing (it)","சிவப்புப்":"red (before a noun)","சீக்கிரம்":"soon, quickly","சுடுகிறார்":"is making dosa (respectful)","சூடாக":"hot","சூப்பர்":"super","சூரியனுக்கு":"to the sun",
"சூரியனும்":"the sun too, and the sun","சென்னைக்குப்":"to Chennai","சென்னையில்":"in Chennai","செய்கிறார்":"does, is doing (respectful)","செய்தாய்":"you did","செய்யலாம்":"(we) can do, shall we do",
"செய்வோம்":"we will make, let's make","சொன்னார்":"said (respectful)","சொல்கிறார்":"is telling (respectful)","சொல்கிறீர்கள்":"you are saying (polite)","சொல்லுங்கள்":"please say, please tell",
"சொல்வது":"to say, saying","சொல்வோம்":"we will say, let's say","சோகமாக":"sad","ஜன்னலை":"the window (as the object)","ஞாயிற்றுக்கிழமை":"Sunday","தங்குகிறோம்":"we are staying",
"தண்ணீரில்":"in the water","தமிழில்":"in Tamil","தமிழ்":"Tamil","திங்கள்கிழமை":"Monday","திருமணத்திற்குப்":"to the wedding","திரும்புங்கள்":"please turn","திறங்கள்":"please open",
"துணி":"cloth, clothes","தூங்குகிறது":"is sleeping (it)","தூங்குகிறேன்":"I sleep","தூரமா":"is it far?","தூறும்":"springs up (அனைத்து + ஊறும்)","தெரியுமா":"do (you) know?","தேதி":"date",
"தொடங்கும்":"will start","தொட்டனைத்":"as much as is dug","தொலைக்காட்சி":"television","தோட்டத்தில்":"in the garden","நடக்கிறார்கள்":"they are walking","நன்றாகத்":"well",
"நன்றாகப்":"well","நலமாக":"well, in good health","நல்லது":"good","நல்லவர்":"a good person, kind","நாட்கள்":"days","நாம்":"we (including you)","நாய்":"dog","நாற்காலியில்":"on the chair",
"நாற்பதா":"forty?","நாற்பது":"forty","நின்ற":"(having) stopped","நிறங்கள்":"colours","நிறுத்தத்தில்":"at the stop","நிறுத்துங்கள்":"please stop","நிறைய":"many, a lot","நில்":"stop, stand",
"நீரின்று":"without water","நீலமாக":"blue","நேராகப்":"straight","பக்கம்":"side","பசிக்கிறது":"(I) am hungry, it hungers","படம்":"film, picture","படிக்க":"to study",
"படிக்கப்":"studying (படிக்கப் படிக்க: the more one studies)","படிக்கிறாள்":"she reads, she studies","படித்தாயா":"did you study?","பதினைந்து":"fifteen","பயப்படாதே":"don't be afraid",
"பயமாக":"scared, afraid","பரவாயில்லை":"it's okay, never mind","பறவைகள்":"birds","பள்ளிக்குப்":"to school","பழையது":"is old, an old one","பானையில்":"in the pot","பாருங்கள்":"please see, please look",
"பார்க்கிறேன்":"I watch, I see","பார்த்ததில்":"in having seen (meeting)","பார்த்தோம்":"we watched, we saw","பார்ப்போம்":"we will see, let's meet","பிறகுதான்":"only after","புதுத்":"new (before a noun)",
"புத்தகத்தைப்":"the book (as the object)","புறப்படும்":"will depart","பூக்கள்":"flowers","பூங்காவில்":"in the park","பூனை":"cat","பெய்கிறது":"is raining (rain pours)","பெய்யும்":"will rain",
"பெரியது":"is big, a big one","பெருகும்":"grows, increases","பேசினாள்":"she spoke","பேசுகிறார்":"speaks (respectful)","பேசுகிறோம்":"we speak","பேசுங்கள்":"please speak","பேருந்தில்":"on the bus",
"பேர்":"people (when counting)","பொங்கலுக்குக்":"for Pongal","பொங்கலோ":"Pongalo (the festival cry)","பொங்குகிறது":"is boiling over","போகிறான்":"he goes, he is going","போகிறார்":"goes, is going (respectful)",
"போகுமா":"will (it) go?","போங்கள்":"please go","போடுகிறார்":"is drawing a kolam (respectful)","போனார்":"went (respectful)","போய்":"having gone","போய்ப்":"go and","போவார்கள்":"they will go",
"மணற்கேணி":"a well dug in sand","மணிக்கு":"at (… o'clock)","மணிக்குத்":"at (… o'clock)","மதுரை":"Madurai","மதுரைக்குப்":"to Madurai","மரங்கள்":"trees","மரத்தில்":"in the tree",
"மருத்துவரைப்":"the doctor (as the object)","மருந்தைச்":"the medicine (as the object)","மலிவாக":"cheap","மலையில்":"on the mountain","மழைத்":"rain (before a noun)","மழையும்":"the rain too, and the rain",
"மழையே":"O rain!","மாலையில்":"in the evening","மீதி":"change, the balance","மீனா":"Meena (a name)","மீனாவா":"Meena? (question)","முடித்தேன்":"I finished","முடிந்துவிட்டது":"is finished, is done",
"முதலில்":"first, at first","முப்பது":"thirty","முப்பத்தைந்து":"thirty-five","முழுமையாகக்":"completely, fully","மூடு":"close, shut","மூடுங்கள்":"please close","மெதுவாகப்":"slowly",
"மெரினா":"Marina (a beach in Chennai)","மேசையின்":"of the table","மொத்தம்":"in total","ராஜா":"Raja (a name)","ருசியாக":"tasty","ரூபாய்க்குக்":"for (…) rupees","வடை":"vadai (a savoury fritter)",
"வந்தான்":"he came","வந்தார்கள்":"they came","வரவில்லை":"didn't come","வருகிறார்கள்":"they are coming","வருவார்":"will come (respectful)","வருவாள்":"she will come","வருவீர்களா":"will you come? (polite)",
"வருவீர்கள்":"you will come (polite)","வருவோம்":"we will come","வலிக்கிறது":"hurts, aches","வள்ளுவர்":"Valluvar, the poet of the Kural","வாங்கினார்":"bought (respectful)","வாங்குகிறேன்":"I am buying",
"வாசலில்":"at the doorway","வானத்தில்":"in the sky","வாரத்தில்":"in a week","விடுதியில்":"in a hotel","விடுவோம்":"we will float (them), we will let go","விளக்கை":"the light (as the object)",
"விளையாடலாமா":"can (we) play?","விளையாடுகிறார்கள்":"they are playing","வீசுகிறது":"is blowing","வீட்டுக்கு":"to home, to the house","வீட்டுக்குப்":"to home, to the house","வெங்காயமும்":"onions too",
"வெடிக்கிறார்கள்":"they are bursting (crackers)","வெளியே":"outside","வெள்ளிக்கிழமை":"Friday","வேண்டுமா":"do (you) want?","வேலையை":"the work (as the object)"
};
// every word gets a hint: vocabulary first, then kural words, then the lexicon above
const HINT_OF={};
(function(){
  for(const k in HINTS)HINT_OF[k]=HINTS[k];
  CARD_WORDS.forEach(c=>{HINT_OF[c.t]=c.gs.join('; ')});
  WORDS.forEach(w=>{HINT_OF[w.ta]=w.alts.join(', ')+(w.sp?` · spoken ${w.sp}`:'')});
})();
