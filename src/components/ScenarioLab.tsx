import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, SlidersHorizontal, ShieldCheck } from 'lucide-react';
import './scenario.css';

const reasons = ['ISSUER_DOWN','INSUFFICIENT_FUNDS','NETWORK_TIMEOUT','CARD_EXPIRED','LIMIT_EXCEEDED',
  'INVALID_CVV','BANK_DECLINED_GENERIC','CARD_BLOCKED','FRAUD_SUSPECTED','MANDATE_REVOKED'];
const base = {reason:reasons[0],status:'active',amount:999,tenure:12,successes:11,failures:1,retries:0,days:30};
const samples = [
  ['Issuer outage',base],
  ['Low balance',{...base,reason:'INSUFFICIENT_FUNDS',amount:4999,failures:4,retries:2}],
  ['Closed account',{...base,reason:'MANDATE_REVOKED',status:'closed',days:95}]
] as const;
const fields = [
  ['amount','Amount (₹)',1,100000],['retries','Prior retries',0,10],
  ['tenure','Tenure (months)',0,240],['days','Days since success',0,3650],
  ['successes','Past successes',0,500],['failures','Past failures',0,500]
] as const;
type Output = {score:number;policy:string;trees:number;execution:false;synthetic:true};
const pretty=(s:string)=>s.toLowerCase().replace(/_/g,' ');
const percent=(s:number)=>(s*100).toFixed(1)+'%';

export function ScenarioLab(){
  const [preset,setPreset]=useState(0);
  const [version,setVersion]=useState(0);
  const [pending,setPending]=useState(false);
  const [result,setResult]=useState<Output>();
  const [error,setError]=useState('');
  const [history,setHistory]=useState<{name:string;score:number}[]>([]);
  const scenario=samples[preset][1];
  function clear(){setResult(undefined);setError('')}
  async function predict(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(pending)return;
    const values=new FormData(event.currentTarget);
    const payload={reason:String(values.get('reason')),status:String(values.get('status')),
      ...Object.fromEntries(fields.map(([key])=>[key,Number(values.get(key))]))};
    clear();setPending(true);
    try{
      const response=await fetch('https://devcodex-ai.onrender.com/api/vasuli',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
        credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(130000)
      });
      const data=await response.json().catch(()=>null);
      if(!response.ok||!data)throw Error(data?.detail||'Server unavailable. Try again in a minute.');
      if(!Number.isFinite(data.score)||data.score<0||data.score>1||data.execution!==false||data.synthetic!==true)
        throw Error('Unexpected simulation response.');
      setResult(data);
      const name=pretty(payload.reason)+' · '+payload.status+' · ₹'+values.get('amount');
      setHistory(old=>[{name,score:data.score},...old].slice(0,3));
    }catch(e){setError(e instanceof Error?e.message:'Try again later.')}
    finally{setPending(false)}
  }
  return <section className="scenario">
    <div className="scenario-title">
      <div><strong><SlidersHorizontal size={16}/> RECOVERY SIMULATOR</strong>
      <h1>What changes the score?</h1>
      <p>Explore a simulated subscription failure with a live gradient boosting model.</p></div>
      <Link to="/demo">Replay recorded cases <ArrowUpRight size={17}/></Link>
    </div>
    <div className="scenario-grid">
      <form onSubmit={predict} onChange={clear}>
        <fieldset disabled={pending} key={version}>
          <legend>Start with a fictional case</legend>
          <div className="presets">{samples.map(([name],i)=>
          <button type="button" key={name} onClick={()=>{clear();setPreset(i);setVersion(version+1)}}>{name}</button>)}</div>
          <div className="scenario-inputs">
            <label>Decline reason<select name="reason" defaultValue={scenario.reason}>{reasons.map(r=>
              <option value={r} key={r}>{pretty(r)}</option>)}</select></label>
            <label>Account status<select name="status" defaultValue={scenario.status}>{['active','closed','dormant'].map(s=>
              <option key={s}>{s}</option>)}</select></label>
            {fields.map(([key,label,min,max])=><label key={key}>{label}
              <input type="number" step="1" min={min} max={max} required name={key} defaultValue={scenario[key]}/></label>)}
          </div>
          <button className="score-case">{pending?'Scoring…':'Run live model →'}</button>
          <p>Only send fictional inputs. Render processes these eight fields. No payments, retries or messages are sent.</p>
        </fieldset>
      </form>
      <div className="score-panel" aria-live="polite">
        <strong>RECOVERY SCORE</strong>
        <div className="score-number">{result?percent(result.score):'—'}</div>
        <progress aria-label="Recovery score" max={1} value={result?.score??0}/>
        <h2><ShieldCheck size={21}/>{pending?'Running on Render…':error?'Unable to score':result?.policy||'Ready to simulate'}</h2>
        <p>{error||(pending?'Free hosting may take a minute to start.':result?
        result.trees+' trees scored this scenario. Separate rules check the account and decline reason.':
        'Select a preset or change the inputs, then run the model to compare scenarios.')}</p>
        {history.length>0&&<div className="comparisons"><strong>LAST THREE RUNS</strong>
          {history.map((r,i)=><div key={i}><span>{r.name}</span><b>{percent(r.score)}</b></div>)}</div>}
        <p>Trained on 250 synthetic cases. Scores have no validated meaning for real customers.</p>
      </div>
    </div>
    <div className="lab-links"><Link to="/batch">Explore the dashboard ↗</Link>
      <Link to="/methodology">Methods and evaluation ↗</Link>
      <a href="https://github.com/devcode-X/financial-payment-recovery">Source ↗</a></div>
  </section>
}
