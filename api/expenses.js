import { get, list, put } from '@vercel/blob';

const seed=[{id:'seed-0',date:'2083/08/10',description:'Milk + toast',category:'Groceries',payer:'Keshav',amount:80},{id:'seed-1',date:'2083/08/10',description:'Potatoes',category:'Groceries',payer:'Keshav',amount:80},{id:'seed-2',date:'2083/08/11',description:'Tea + toast',category:'Food',payer:'Kushal',amount:90},{id:'seed-3',date:'2083/08/11',description:'Tea + toast',category:'Food',payer:'Keshav',amount:20},{id:'seed-4',date:'2083/08/11',description:'Vegetables + milk',category:'Groceries',payer:'Kushal',amount:180},{id:'seed-5',date:'2083/08/11',description:'Internet',category:'Utilities',payer:'Kushal',amount:1200},{id:'seed-6',date:'2083/08/11',description:'Body wash, soap & others',category:'Household',payer:'Kushal',amount:795},{id:'seed-7',date:'2083/08/12',description:'Chopping board',category:'Household',payer:'Kushal',amount:451},{id:'seed-8',date:'2083/08/12',description:'Milk + toast',category:'Groceries',payer:'Kushal',amount:135},{id:'seed-9',date:'2083/08/12',description:'Miscellaneous',category:'Other',payer:'Keshav',amount:360},{id:'seed-10',date:'2083/08/12',description:'Tomato + curd',category:'Groceries',payer:'Keshav',amount:80}];

const readJsonPrefix=async prefix=>{let blobs=[],cursor;do{const page=await list({prefix,cursor});blobs.push(...page.blobs);cursor=page.hasMore?page.cursor:undefined}while(cursor);return Promise.all(blobs.map(async blob=>{const item=await get(blob.pathname,{access:'private',useCache:false});return item?JSON.parse(await new Response(item.stream).text()):null}))};

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  try{
    if(req.method==='GET'){
      const [records,archives]=await Promise.all([readJsonPrefix('expenses/'),readJsonPrefix('archives/meta/')]);
      const archivedMonths=new Set(archives.filter(item=>item&&!item.restored).map(item=>item.month));
      const expenses=new Map(seed.map(item=>[item.id,item]));
      for(const record of records.filter(Boolean)){if(record.deleted)expenses.delete(record.id);else expenses.set(record.id,record)}
      return res.json([...expenses.values()].filter(record=>!archivedMonths.has(record.date.slice(0,7))));
    }
    if(req.method!=='POST')return res.status(405).end();
    const record=typeof req.body==='string'?JSON.parse(req.body):req.body;
    if(!record||!/^[-a-zA-Z0-9]{1,80}$/.test(record.id)||(!record.deleted&&(!['Kushal','Keshav'].includes(record.payer)||!['Groceries','Food','Utilities','Household','Other'].includes(record.category)||!/^\d{4}\/\d{2}\/\d{2}$/.test(record.date)||typeof record.description!=='string'||!record.description.trim()||record.description.length>200||!Number.isFinite(record.amount)||record.amount<=0||record.amount>10000000)))return res.status(400).json({error:'Invalid expense'});
    await put('expenses/'+record.id+'.json',JSON.stringify(record),{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType:'application/json'});
    return res.json({ok:true});
  }catch(error){return res.status(500).json({error:'Cloud storage unavailable'})}
}


    