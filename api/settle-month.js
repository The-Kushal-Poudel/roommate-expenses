import { get, list, put } from '@vercel/blob';

const seed=[{id:'seed-0',date:'2083/08/10',description:'Milk + toast',category:'Groceries',payer:'Keshav',amount:80},{id:'seed-1',date:'2083/08/10',description:'Potatoes',category:'Groceries',payer:'Keshav',amount:80},{id:'seed-2',date:'2083/08/11',description:'Tea + toast',category:'Food',payer:'Kushal',amount:90},{id:'seed-3',date:'2083/08/11',description:'Tea + toast',category:'Food',payer:'Keshav',amount:20},{id:'seed-4',date:'2083/08/11',description:'Vegetables + milk',category:'Groceries',payer:'Kushal',amount:180},{id:'seed-5',date:'2083/08/11',description:'Internet',category:'Utilities',payer:'Kushal',amount:1200},{id:'seed-6',date:'2083/08/11',description:'Body wash, soap & others',category:'Household',payer:'Kushal',amount:795},{id:'seed-7',date:'2083/08/12',description:'Chopping board',category:'Household',payer:'Kushal',amount:451},{id:'seed-8',date:'2083/08/12',description:'Milk + toast',category:'Groceries',payer:'Kushal',amount:135},{id:'seed-9',date:'2083/08/12',description:'Miscellaneous',category:'Other',payer:'Keshav',amount:360},{id:'seed-10',date:'2083/08/12',description:'Tomato + curd',category:'Groceries',payer:'Keshav',amount:80}];
const quote=value=>'"'+String(value).replace(/"/g,'""')+'"';
const readExpenses=async()=>{let blobs=[],cursor;do{const page=await list({prefix:'expenses/',cursor});blobs.push(...page.blobs);cursor=page.hasMore?page.cursor:undefined}while(cursor);const records=await Promise.all(blobs.map(async blob=>{const item=await get(blob.pathname,{access:'private',useCache:false});return item?JSON.parse(await new Response(item.stream).text()):null}));const all=new Map(seed.map(item=>[item.id,item]));for(const record of records.filter(Boolean)){if(record.deleted)all.delete(record.id);else all.set(record.id,record)}return [...all.values()]};

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).end();
  try{
    const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
    const {month,pin,action='settle'}=body||{};
    if(!process.env.SETTLEMENT_PIN)return res.status(503).json({error:'Settlement PIN is not configured'});
    if(pin!==process.env.SETTLEMENT_PIN)return res.status(401).json({error:'Incorrect settlement PIN'});
    if(!/^\d{4}\/\d{2}$/.test(month))return res.status(400).json({error:'Choose one month before settling'});
    const metaPath='archives/meta/'+month+'.json';
    if(action==='restore'){
      await put(metaPath,JSON.stringify({month,restored:true,restoredAt:new Date().toISOString()}),{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType:'application/json'});
      return res.json({ok:true,restored:true});
    }
    const records=(await readExpenses()).filter(record=>record.date.startsWith(month)).sort((a,b)=>a.date.localeCompare(b.date));
    if(!records.length)return res.status(400).json({error:'No transactions exist for this month'});
    const csv=[['Date (BS)','Description','Category','Paid by','Amount (NPR)'],...records.map(record=>[record.date,record.description,record.category,record.payer,record.amount])].map(row=>row.map(quote).join(',')).join('\r\n');
    const total=records.reduce((sum,record)=>sum+record.amount,0);
    const paid=Object.fromEntries(['Kushal','Keshav'].map(person=>[person,records.filter(record=>record.payer===person).reduce((sum,record)=>sum+record.amount,0)]));
    const csvPath='archives/csv/'+month+'-'+Date.now()+'.csv';
    await put(csvPath,csv,{access:'private',addRandomSuffix:false,contentType:'text/csv'});
    await put(metaPath,JSON.stringify({month,settledAt:new Date().toISOString(),recordCount:records.length,total,paid,csvPath}),{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType:'application/json'});
    return res.json({ok:true,month,recordCount:records.length,csv});
  }catch(error){return res.status(500).json({error:'Could not archive this month'})}
}
