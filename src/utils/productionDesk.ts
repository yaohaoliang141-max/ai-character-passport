export const kinds = ['人物', '服装', '道具', '场景'] as const;
export type Kind = typeof kinds[number];
export type Ref = {label: string; src: string};
export type Asset = {
  id: string; family: string; version: number; kind: Kind; name: string;
  notes: string; locked: boolean; refs: Ref[];
};
export type Scene = {id: string; title: string; note: string};
export type Shot = {
  id: string; scene: string; title: string; seconds: number; size: string; camera: string;
  action: string; line: string; sound: string; entry: string; exit: string;
  binds: string[]; status: '草稿' | '待审' | '通过'; intentional: boolean; art?: string;
};
export type Project = {format: 1; title: string; ratio: string; scenes: Scene[]; assets: Asset[]; shots: Shot[]};
export const mark: Record<Kind, string> = {'人物':'CH','服装':'WD','道具':'PR','场景':'SC'};
export const key = () => crypto.randomUUID();
export const demoArt = ['/desk/hall.svg', '/desk/badge.svg', '/desk/portrait.svg', '/desk/coat.svg'];
export const blankShot = (scene: string): Shot => ({
  id:key(), scene, title:'新镜头', seconds:4, size:'中景', camera:'固定', action:'', line:'', sound:'',
  entry:'', exit:'', binds:[],status:'草稿', intentional:false
});
export const demo: Project = {
  format:1, title:'门后的来信', ratio:'9:16',
  scenes:[
    {id:'s1', title:'电梯门打开', note:'INT. 电梯厅 · 深夜'},
    {id:'s2', title:'门后的走廊', note:'INT. 地下走廊 · 深夜'}
  ],
  assets:[
    {id:'lin',family:'CH-01',version:1,kind:'人物',name:'林岚',notes:'齐肩深色短发，右侧分缝。面容冷静，眼下微微疲惫；保留发型、脸型与年龄感。',locked:true,refs:[{label:'正面气氛参考',src:demoArt[2]}]},
    {id:'coat',family:'WD-01',version:1,kind:'服装',name:'炭黑羊毛外套',notes:'宽肩、双排扣、左袖不卷。灰黑色羊毛，不换衣、不改扣子颜色。',locked:true,refs:[{label:'服装质感参考',src:demoArt[3]}]},
    {id:'badge',family:'PR-01',version:1,kind:'道具',name:'林岚的工牌',notes:'旧银色金属边框，浅米色卡面，挂绳不入镜。第 02 镜从门缝被取下。',locked:true,refs:[{label:'道具近景参考',src:demoArt[1]}]},
    {id:'hall',family:'SC-01',version:1,kind:'场景',name:'深夜电梯厅',notes:'冷青色对称走廊，电梯左侧一条暖光；门缝右侧卡着工牌。',locked:true,refs:[{label:'场景方向参考',src:demoArt[0]}]},
    {id:'passage',family:'SC-02',version:1,kind:'场景',name:'地下走廊',notes:'冷青壁面，远端一点暖光；延续上一场的潮湿反光。',locked:false,refs:[{label:'色彩气氛参考',src:demoArt[0]}]},
  ],
  shots:[
    {id:'demo-01',scene:'s1',title:'电梯门缓缓打开',seconds:4,size:'中景',camera:'固定',action:'林岚停在电梯门前。门从画面中心缓慢打开，工牌暂不入画。',line:'',sound:'灯管低鸣，电梯到站音响一次。',entry:'工牌卡在右侧门缝',exit:'工牌卡在右侧门缝',binds:['lin','coat','hall'],status:'通过',intentional:false,art:demoArt[0]},
    {id:'demo-02',scene:'s1',title:'她摘下自己的工牌',seconds:4,size:'特写',camera:'固定',action:'工牌卡在右侧门缝边缘。林岚的右手先入画，捏住工牌往外一抽。',line:'',sound:'金属轻擦门框。',entry:'工牌卡在右侧门缝',exit:'林岚右手持工牌',binds:['lin','coat','badge','hall'],status:'待审',intentional:false,art:demoArt[1]},
    {id:'demo-03',scene:'s1',title:'轿厢里没有人',seconds:4,size:'近景',camera:'轻推',action:'林岚将工牌举到胸口，视线越过镜头落在空轿厢里。',line:'林岚：谁把这个放这儿了？',sound:'背景静一拍。',entry:'林岚左手持工牌',exit:'林岚右手持工牌',binds:['lin','coat','badge','hall'],status:'草稿',intentional:false,art:demoArt[2]},
    {id:'demo-04',scene:'s2',title:'远处的灯闪了一下',seconds:5,size:'远景',camera:'缓慢跟拍',action:'空走廊深处的灯闪动。林岚右手攥着工牌，慢慢朝光源走近。',line:'',sound:'很轻的脚步回声。',entry:'林岚右手持工牌',exit:'林岚右手持工牌',binds:['lin','coat','badge','passage'],status:'草稿',intentional:false,art:demoArt[0]},
  ],
};
export function ranges(shots: Shot[]) {
  let t=0;
  return shots.map((shot,i)=>{const start=t; t+=shot.seconds; return {shot,i,start,end:t};});
}
export type Issue = {shot: string; label: string; detail: string; kind:'warning'|'info'};
const normalize = (s:string) => s.toLowerCase().replace(/[\s，。！？、,.!?]/g,'');
export function check(p: Project, sid: string): Issue[] {
  const issues: Issue[] = [];
  const shots=p.shots.filter(x=>x.scene===sid);
  for (const [i,s] of shots.entries()){
    const current=s.binds.map(id=>p.assets.find(a=>a.id===id));
    const add=(label:string,detail:string,kind:Issue['kind']='warning')=>issues.push({shot:s.id,label,detail,kind});
    if(current.includes(undefined)) add('资产引用不存在','重新绑定正确的资产。');
    const places=current.filter(a=>a?.kind==='场景');
    if (places.length!==1) add(places.length?'绑定了多个场景':'未绑定场景','为这个镜头选择一个明确的场景版本。');
    for(const a of current) if(a && !a.refs.length) add('缺少参考图',a.name,'info');
    if(s.status==='通过' && !s.action.trim()) add('通过镜头缺少动作描述','先补写发生了什么。');
    const prev=shots[i-1];
    if(!prev || s.intentional) continue;
    if(prev.exit.trim() && s.entry.trim() && normalize(prev.exit)!==normalize(s.entry)){
      add('动作交接不一致',`上一镜「${prev.exit}」→ 本镜「${s.entry}」`);
    } else if(!prev.exit.trim() || !s.entry.trim()) add('交接状态待补充','补充上一镜出场、本镜入场状态。','info');
    const previous=prev.binds.map(id=>p.assets.find(a=>a.id===id));
    for(const a of current) if(a && previous.some(b=>b?.family===a.family && b.id!==a.id))
      add('同一资产切换版本',`${a.name} 在相邻镜头切换到 V${a.version}，确认是否有意变更。`);
  }
  return issues;
}
export function compilePrompt(p: Project, shot: Shot) {
  const scene=p.scenes.find(s=>s.id===shot.scene);
  const assets=shot.binds.flatMap(id=>p.assets.filter(a=>a.id===id));
  let number=0;
  const assetText=assets.map(a=>{
    const refs=a.refs.map(r=>`参考图 ${++number}（${r.label}）`).join('、');
    return `${a.kind} ${a.name} [${a.family} V${a.version}]${refs?'：'+refs:'：无参考图'}；${a.notes||'暂无补充设定'}`;
  });
  return [
    `${p.title} / ${scene?.title||''} / ${shot.title}；画幅 ${p.ratio}，镜头 ${shot.seconds} 秒。`,
    ...(assetText.length?['按以下顺序上传参考图，再粘贴提示词：',...assetText]:['未绑定参考资产。']),
    `景别/运镜：${shot.size} / ${shot.camera}；动作：${shot.action||'待补充'}`,
    shot.line?`台词：${shot.line}`:'',
    shot.sound?`声音：${shot.sound}`:'',
    shot.entry?`入场连续性：${shot.entry}`:'',shot.exit?`出场连续性：${shot.exit}`:'',
  ].filter(Boolean).join('\n');
}
const row = (x:unknown): Record<string,unknown> => {if(!x || typeof x!=='object' || Array.isArray(x)) throw Error('文件结构不正确'); return x as Record<string,unknown>;};
const str = (x:unknown) => {if(typeof x!=='string' || x.length>20000) throw Error('文本字段不正确'); return x;};
const list = (x:unknown,max:number):unknown[] => {if(!Array.isArray(x) || x.length>max) throw Error('列表过长或格式不正确'); return x;};
export function readProject(raw: unknown): Project {
  const o=row(raw);
  if(o.format!==1) throw Error('仅支持 V2 工作台导出的项目 JSON');
  const assets=list(o.assets,120).map(input=>{
    const a=row(input);
    if(!kinds.includes(a.kind as Kind) || typeof a.version!=='number'||!Number.isInteger(a.version)||a.version<1) throw Error('资产类型或版本无效');
    const refs=list(a.refs,4).map(item=>{
      const r=row(item);
      if(typeof r.src!=='string' || r.src.length>800000 || !(demoArt.includes(r.src) || /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.src))) throw Error('不支持的参考图格式');
      return {src:r.src,label:str(r.label)};
    });
    return {id:str(a.id),family:str(a.family),version:a.version,name:str(a.name),kind:a.kind as Kind,notes:str(a.notes),locked:a.locked===true,refs};
  });
  const scenes=list(o.scenes,50).map(input=>{const s=row(input);return {id:str(s.id),title:str(s.title),note:str(s.note)};});
  const shots=list(o.shots,350).map(input=>{
    const s=row(input);
    if(typeof s.seconds!=='number'||!Number.isFinite(s.seconds)||s.seconds<1||s.seconds>180||!['草稿','待审','通过'].includes(String(s.status))) throw Error('镜头时长或状态无效');
    const scene=str(s.scene), binds=list(s.binds,40).map(str);
    if(!scenes.some(a=>a.id===scene)||binds.some(x=>!assets.some(y=>y.id===x))) throw Error('镜头引用了不存在的场次或资产');
    return {id:str(s.id),scene,title:str(s.title),seconds:s.seconds,size:str(s.size),camera:str(s.camera),action:str(s.action),line:str(s.line),sound:str(s.sound),entry:str(s.entry),exit:str(s.exit),binds,status:s.status as Shot['status'],intentional:s.intentional===true,art:typeof s.art==='string'&&demoArt.includes(s.art)?s.art:undefined};
  });
  for(const l of [scenes, assets, shots]) if(new Set(l.map(x=>x.id)).size!==l.length) throw Error('文件包含重复编号');
  if(!scenes.length) throw Error('至少保留一个场次');
  return {format:1,title:str(o.title),ratio:str(o.ratio),scenes,assets,shots};
}
export function csvFor(p:Project){
  const esc=(v:unknown)=>{let t=String(v); if(/^[\s\uFEFF]*[=+@-]/.test(t)) t="'"+t; return '"'+t.replaceAll('"','""')+'"';};
  const header=['场次','镜号','起秒','止秒','名称','景别','运镜','动作','台词','声音','资产','入场','出场','状态'];
  return '\uFEFF'+[header,...p.scenes.flatMap(scene=>ranges(p.shots.filter(s=>s.scene===scene.id)).map(({shot:s,i,start,end})=>[scene.title,i+1,start,end,s.title,s.size,s.camera,s.action,s.line,s.sound,s.binds.flatMap(id=>p.assets.filter(a=>a.id===id).map(a=>a.family+' V'+a.version+' '+a.name)).join(' / '),s.entry,s.exit,s.status]))].map(line=>line.map(esc).join(',')).join('\r\n');
}
