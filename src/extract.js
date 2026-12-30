const CHANGE = /\b(instead|changed|no longer|cancelled|canceled|replaced|supersed(?:e|ed|ing))\b/i;
const DECISION = /\b(decid(?:e|ed|ing)|agreed|approved|will go with|settled on|finalized|changed|replaced|cancelled|canceled)\b/i;
const ACTION = /\b(will|needs? to|should|must|follow up|send|prepare|complete|deliver|schedule|review|update|contact|create|share|own(?:er)?)\b/i;
const QUESTION = /\?|\b(what|when|where|who|how|whether|which|open question|unresolved)\b/i;
const OWNER = /\b(?:[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?|I|we)\s+(?:will|needs? to|should|must)\b/;
const DATE = /\b(?:today|tomorrow|next\s+\w+|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}|\d{4}-\d{2}-\d{2})\b/i;
function clean(value) {
  return value.trim().replace(/\s+/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function sentences(text) {
  return (text.match(/[^.!?]+[.!?]?/g) || []).map(sentence => sentence.trim()).filter(Boolean);
}

function classify(sentence, index) {
  const change = CHANGE.test(sentence);
  const owner = sentence.match(OWNER)?.[0]?.split(/\s+(?:will|needs? to|should|must)\b/i)[0] || null;
  const date = sentence.match(DATE)?.[0] || null;
  const type = sentence.trimEnd().endsWith('?')
    ? 'questions'
    : DECISION.test(sentence)
      ? 'decisions'
      : ACTION.test(sentence)
        ? 'actions'
        : QUESTION.test(sentence)
          ? 'questions'
          : 'points';
  return {
    type,
    text: sentence,
    owner: type === 'actions' ? owner : null,
    date: type === 'actions' ? date : null,
    possiblySuperseded: change,
    sourceIndex: index,
  };
}
export function extractSummary(segments){const raw=Array.isArray(segments)?segments:[];const all=[];let index=0;for(const seg of raw){const text=typeof seg==='string'?seg:seg?.text;if(typeof text!=='string')continue;for(const s of sentences(text))all.push(classify(s,index++))}const sections={decisions:[],actions:[],questions:[],points:[]};const seen=new Set();for(const item of all){const key=item.type+':'+clean(item.text);if(!clean(item.text)||seen.has(key))continue;seen.add(key);sections[item.type].push(item)}for(const item of all.filter(x=>x.possiblySuperseded)){for(const list of Object.values(sections)){for(const prior of list){if(prior!==item&&prior.sourceIndex<item.sourceIndex&&prior.type===item.type)prior.possiblySuperseded=true}}}sections.points=sections.points.map((item,i)=>({...item,score:score(item.text,i)})).sort((a,b)=>b.score-a.score).slice(0,8);return {decisions:sections.decisions,actions:sections.actions,questions:sections.questions,points:sections.points}}
function score(text,i){const words=text.toLowerCase().match(/[a-z0-9]{4,}/g)||[];return Math.min(words.length,12)+( /\b(project|customer|deadline|budget|launch|risk|goal|priority)\b/i.test(text)?3:0)-i*.01}
export const extract=extractSummary;
