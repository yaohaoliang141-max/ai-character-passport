"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Box, Check, ChevronDown, Clapperboard, Cloud, Copy, Download, FileUp, Film, Folder, ImagePlus, Layers3, Lock, Maximize2, Plus, ScanLine, Search, Shirt, Sparkles, Trash2, TriangleAlert, Unlock, UserRound, X } from "lucide-react";
import { InputPanel } from "@/components/InputPanel";
import { SettingsModal } from "@/components/SettingsModal";
import { useStoryboardStore } from "@/store/useStoryboardStore";
import { blankShot, check, compilePrompt, csvFor, demo, key, kinds, mark, ranges, readProject, type Asset, type Kind, type Project, type Ref, type Shot } from "@/utils/productionDesk";
import Image from "next/image";
import "./production-desk.css";

const storageKey="acp-production-desk-1";
const storageEvent="acp-project-updated";
const kindIcon={人物:UserRound,服装:Shirt,道具:Box,场景:Layers3};
const statuses=["草稿","待审","通过"] as const;
const sizes=["远景","全景","中景","近景","特写"];
const readRaw=()=>{try{return localStorage.getItem(storageKey);}catch{return null;}};
const readServer=()=>null;
const watch=(cb:()=>void)=>{window.addEventListener("storage",cb);window.addEventListener(storageEvent,cb);return()=>{window.removeEventListener("storage",cb);window.removeEventListener(storageEvent,cb);};};
const mm=(t:number)=>String(Math.floor(t/60)).padStart(2,"0")+":"+String(Math.floor(t%60)).padStart(2,"0");
const two=(n:number)=>String(n).padStart(2,"0");
const labels={board:"分镜台",assets:"资产库",script:"AI 拆镜"};
type Page=keyof typeof labels;
const safeName=(s:string)=>s.replace(/[<>:"/\\|?*]/g,"-").trim()||"分镜项目";

function saveFile(filename:string, data:string, type:string){
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([data],{type}));
  link.download=filename;link.click();
  window.setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
async function imageRef(file:File):Promise<Ref>{
  if(!/^image\/(png|webp|jpeg)$/.test(file.type)||file.size>12*1024*1024) throw Error("请选择不超过 12 MB 的 PNG、JPEG 或 WebP");
  const bitmap=await createImageBitmap(file);
  const ratio=Math.min(1,850/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  canvas.getContext("2d")?.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  const src=canvas.toDataURL("image/webp",.76);
  if(src.length>800000) throw Error("图片压缩后仍太大，请换一张");
  return {src,label:file.name.replace(/\.[^.]+$/,"").slice(0,80)};
}
function Art({src,alt="",className=""}:{src?:string;alt?:string;className?:string}){
  return <span className={"pd-art "+className}>{src?<Image src={src} alt={alt} fill unoptimized sizes="(max-width: 700px) 60vw, 350px"/>:<Film size={24}/>}</span>;
}
function Modal({title,tag,close,children}:{title:string;tag:string;close:()=>void;children:ReactNode}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const d=dialog.current;if(d&&!d.open)d.showModal();return()=>{if(d?.open)d.close();};},[]);
  return <dialog ref={dialog} className="pd-modal" aria-label={title} onCancel={e=>{e.preventDefault();close();}}><div className="pd-modal-content"><header><div><div className="pd-kicker">{tag}</div><h2>{title}</h2></div><button className="pd-icon" aria-label="关闭弹窗" onClick={close}><X size={19}/></button></header>{children}</div></dialog>;
}
function AssetEditor({asset,used,close,save,clone,remove,bind,bindActive}:{asset:Asset;used:number;close:()=>void;save:(a:Asset)=>void;clone?:()=>void;remove?:()=>void;bind?:()=>void;bindActive?:boolean}){
  const [draft,setDraft]=useState(asset);
  const [error,setError]=useState("");
  const [pending,setPending]=useState(false);
  const upload=async (file?:File)=>{
    if(!file||draft.refs.length>=4||draft.locked)return;
    setPending(true);setError("");
    try{const ref=await imageRef(file);setDraft(a=>a.locked?a:{...a,refs:[...a.refs,ref].slice(0,4)});}
    catch(e){setError(e instanceof Error?e.message:"无法读取参考图");}
    finally{setPending(false);}
  };
  return <Modal title={asset.name||"新建资产"} tag={asset.family+" / V"+asset.version} close={close}>
    <form className="pd-asset-form" onPaste={e=>{const f=Array.from(e.clipboardData.files).find(x=>x.type.startsWith("image/"));if(f&&!draft.locked){e.preventDefault();void upload(f);}}} onSubmit={e=>{e.preventDefault();if(draft.name.trim())save({...draft,name:draft.name.trim()});}}>
      <div className="pd-pair">
        <label>资产名称<input autoFocus required maxLength={65} disabled={draft.locked} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="例如：深夜版外套"/></label>
        <label>资产分类<select disabled={draft.locked || !!clone || draft.version>1} value={draft.kind} onChange={e=>setDraft({...draft,kind:e.target.value as Kind})}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
      </div>
      <label>固定设定<textarea rows={3} disabled={draft.locked} value={draft.notes} onChange={e=>setDraft({...draft,notes:e.target.value})} placeholder="写清哪些特征不能改：发型、服装细节、道具朝向或场景布局。"/></label>
      <div className="pd-modal-label">参考图 <small>{draft.refs.length} / 4 · 参考顺序用于提示词</small></div>
      <div className="pd-ref-grid">{draft.refs.map((r,i)=><div key={i} className="pd-ref"><Art src={r.src} alt={r.label}/><input aria-label={`参考图 ${i+1} 名称`} value={r.label} disabled={draft.locked} maxLength={80} onChange={e=>setDraft({...draft,refs:draft.refs.map((x,j)=>i===j?{...x,label:e.target.value}:x)})}/>{!draft.locked&&<button type="button" className="pd-icon" aria-label={`移除参考图 ${i+1}`} onClick={()=>setDraft({...draft,refs:draft.refs.filter((_,j)=>i!==j)})}><X size={13}/></button>}</div>)}
      {!draft.locked&&draft.refs.length<4&&<label className="pd-upload"><ImagePlus size={22}/>{pending?"正在处理":"添加参考图"}<input type="file" aria-label="选择资产参考图" accept="image/png,image/jpeg,image/webp" disabled={pending} onChange={e=>{void upload(e.currentTarget.files?.[0]);e.currentTarget.value="";}}/></label>}</div>
      {error&&<p role="alert" className="pd-error">{error}</p>}
      <p className="pd-help">已在 {used} 个镜头使用。{asset.locked?"改造型建议另存版本，原有镜头不会跟着改。":"锁定后须主动解锁才能编辑。"} 参考图只存本机，绑定不等于保证生成结果的一致性。</p>
      <div className="pd-modal-actions">
        {!!clone&&<button type="button" className="pd-btn" onClick={clone}><Copy size={14}/>另存新版本</button>}
        {!!bind&&<button type="button" className="pd-btn" disabled={bindActive} onClick={bind}>{bindActive?"已绑定当前镜头":"绑定到当前镜头"}</button>}
        <button type="button" className="pd-btn" onClick={()=>setDraft({...draft,locked:!draft.locked})}>{draft.locked?<Unlock size={14}/>:<Lock size={14}/>} {draft.locked?"解锁编辑":"锁定设定"}</button>
        {!!remove&&<button type="button" className="pd-icon pd-delete" aria-label="删除未使用资产" disabled={draft.locked} onClick={remove}><Trash2 size={16}/></button>}
        <button className="pd-btn pd-primary" disabled={pending} type="submit">保存资产</button>
      </div>
    </form>
  </Modal>;
}

export default function ProductionDesk(){
  const raw=useSyncExternalStore(watch,readRaw,readServer);
  const disk=useMemo(()=>{try{return raw?readProject(JSON.parse(raw)):demo;}catch{return demo;}},[raw]);
  const [unsaved,setUnsaved]=useState<Project|null>(null);
  const p=unsaved||disk;
  const [page,setPage]=useState<Page>("board");
  const [sceneId,setSceneId]=useState("s1");
  const [shotId,setShotId]=useState("demo-02");
  const [inspect,setInspect]=useState<"shot"|"checks">("shot");
  const [assetKind,setAssetKind]=useState<Kind|"全部">("全部");
  const [query,setQuery]=useState("");
  const [assetEdit,setAssetEdit]=useState<Asset|null>(null);
  const [promptOpen,setPromptOpen]=useState(false);
  const [bindOpen,setBindOpen]=useState(false);
  const [menus,setMenus]=useState<"export"|"project"|null>(null);
  const [toast,setToast]=useState("");
  const [projectOpen,setProjectOpen]=useState(false);
  const [sceneOpen,setSceneOpen]=useState(false);
  const fileInput=useRef<HTMLInputElement>(null);
  const legacyShots=useStoryboardStore(state=>state.shots);
  const activeScene=p.scenes.find(s=>s.id===sceneId)||p.scenes[0];
  const sequence=p.shots.filter(s=>s.scene===activeScene.id);
  const track=ranges(sequence);
  const shot=sequence.find(s=>s.id===shotId)||sequence[0];
  const idx=sequence.findIndex(s=>s.id===shot?.id);
  const shotIssues=check(p,activeScene.id);
  const sceneTotal=track.at(-1)?.end||0;
  useEffect(()=>{if(!toast)return;const timer=window.setTimeout(()=>setToast(""),4300);return()=>window.clearTimeout(timer);},[toast]);
  const commit=(data:Project)=>{
    try{localStorage.setItem(storageKey,JSON.stringify(data));setUnsaved(null);window.dispatchEvent(new Event(storageEvent));return true;}
    catch{setUnsaved(data);setToast("本地存储空间不足，当前改动未落盘；请立即导出项目。");return false;}
  };
  const updateShot=(change:Partial<Shot>)=>{if(shot)commit({...p,shots:p.shots.map(s=>s.id===shot.id?{...s,...change}:s)});};
  const chooseShot=(id:string)=>{setShotId(id);setInspect("shot");};
  const switchScene=(id:string)=>{setSceneId(id);setShotId("");setInspect("shot");};
  const addShot=()=>{
    if(p.shots.length>=350){setToast("项目已达 350 镜");return;}
    const s=blankShot(activeScene.id);
    if(commit({...p,shots:[...p.shots,s]}))setToast("已新增镜头");
    chooseShot(s.id);
  };
  const shift=(n:number)=>{
    const other=sequence[idx+n];
    if(!shot||!other)return;
    commit({...p,shots:p.shots.map(s=>s.id===shot.id?other:s.id===other.id?shot:s)});
  };
  const toggleBind=(id:string)=>{
    if(!shot)return;
    const a=p.assets.find(x=>x.id===id);
    if(!a)return;
    if(shot.binds.includes(id)){updateShot({binds:shot.binds.filter(x=>x!==id)});if(assetEdit)setAssetEdit(null);return;}
    if(shot.binds.length>=40){setToast("单镜最多绑定 40 项资产");return;}
    const next=shot.binds.filter(k=>!p.assets.some(old=>old.id===k&&(old.family===a.family||a.kind==="场景"&&old.kind==="场景")));
    updateShot({binds:[...next,id]});if(assetEdit)setAssetEdit(null);
  };
  const nextFamily=(kind:Kind)=>mark[kind]+"-"+two(1+Math.max(0,...p.assets.filter(a=>a.kind===kind).map(a=>Number(a.family.split("-").at(-1))||0)));
  const newAsset=()=>{
    if(p.assets.length>=120){setToast("项目已达 120 项资产");return;}
    const kind=assetKind==="全部"?"人物":assetKind;
    setAssetEdit({id:key(),family:nextFamily(kind),kind,version:1,name:"",notes:"",locked:false,refs:[]});
  };
  const saveAsset=(a:Asset)=>{
    const exists=p.assets.some(x=>x.id===a.id);
    if(!exists&&p.assets.length>=120){setToast("项目已达 120 项资产");return;}
    if(commit({...p,assets:exists?p.assets.map(x=>x.id===a.id?a:x):[...p.assets,{...a,family:a.version===1?nextFamily(a.kind):a.family}]}))setToast("资产已保存");
    setAssetEdit(null);
  };
  const importProject=async (file?:File)=>{
    if(!file)return;
    try{
      if(file.size>9_000_000)throw Error("项目文件超过 9 MB");
      const incoming=readProject(JSON.parse(await file.text()));
      if(!window.confirm("导入将替换当前工作台。请先导出需要保留的项目。继续导入？"))return;
      if(commit(incoming))setToast("项目已导入");
      switchScene(incoming.scenes[0].id);setPage("board");
    }catch(e){setToast(e instanceof Error?e.message:"无法导入项目");}
  };
  const importLegacy=()=>{
    if(!legacyShots.length)return;
    const room=350-p.shots.length;
    if(room<=0){setToast("项目已达 350 镜");return;}
    const items=legacyShots.slice(0,room).map((x,i)=>({...blankShot(activeScene.id),title:x.title||"AI 镜头 "+two(i+1),size:x.size||"中景",camera:x.camera||"固定",seconds:Math.max(1,Math.min(180,parseInt(x.duration)||4)),action:x.prompt||"",line:x.narration||""}));
    if(commit({...p,shots:[...p.shots,...items]}))setToast(`已导入 ${items.length} 镜，绑定参考素材后再审片`);
    setPage("board");chooseShot(items[0].id);
  };
  const copyPrompt=async ()=>{
    if(!shot)return;
    try {await navigator.clipboard.writeText(compilePrompt(p,shot));setToast("已复制当前镜头提示词");}
    catch {setToast("浏览器拒绝剪贴板，请手动复制文本。");}
  };
  const existing=assetEdit&&p.assets.find(a=>a.id===assetEdit.id);
  return <main className="pd-shell">
    <header className="pd-top">
      <div className="pd-brand"><div className="pd-logo"><Clapperboard size={20}/></div><div><strong>分镜制作台</strong><span>CHARACTER PASSPORT</span></div></div>
      <nav aria-label="工作区">{(Object.keys(labels) as Page[]).map((tab,i)=><button key={tab} className={page===tab?"pd-on":""} aria-current={page===tab?"page":undefined} onClick={()=>{setPage(tab);setMenus(null);}}>{i===0?<Film size={16}/>:i===1?<Layers3 size={16}/>:<Sparkles size={16}/>} {labels[tab]}</button>)}</nav>
      <div className="pd-topright"><span className={"pd-saved "+(unsaved?"pd-error":"")}><Cloud size={15}/>{unsaved?"未落盘":"本地工作区"}</span><div className="pd-menu-anchor"><button className="pd-btn" aria-expanded={menus==="export"} onClick={()=>setMenus(menus==="export"?null:"export")}><Download size={16}/>导出<ChevronDown size={13}/></button>{menus==="export"&&<div className="pd-menu"><button onClick={()=>{saveFile(safeName(p.title)+".json",JSON.stringify(p,null,2),"application/json");setMenus(null);}}>项目备份 · JSON</button><button onClick={()=>{saveFile(safeName(p.title)+".csv",csvFor(p),"text/csv;charset=utf-8");setMenus(null);}}>分镜表 · CSV</button><button onClick={()=>{fileInput.current?.click();setMenus(null);}}><FileUp size={15}/>导入项目 JSON</button></div>}</div></div>
      <input type="file" aria-label="导入项目 JSON" className="pd-hidden" ref={fileInput} accept=".json,application/json" onChange={e=>{void importProject(e.currentTarget.files?.[0]);e.currentTarget.value="";}}/>
    </header>

    {page==="board"&&<div className="pd-board">
      <aside className="pd-scenes">
        <div className="pd-kicker">PRODUCTION</div>
        <button className="pd-project" onClick={()=>setProjectOpen(true)}><span><strong>{p.title}</strong><small>短剧项目 · {p.ratio}</small></span><ChevronDown size={16}/></button>
        <div className="pd-divider"/>
        <div className="pd-side-label"><div>场次 <small>{p.scenes.length}</small></div><button className="pd-icon" aria-label="新增场次" onClick={()=>setSceneOpen(true)}><Plus size={15}/></button></div>
        <div className="pd-scene-menu">{p.scenes.map((s,i)=><button className={s.id===activeScene.id?"selected":""} key={s.id} onClick={()=>switchScene(s.id)}><span className="pd-scene-id">S{two(i+1)}</span><span><strong>{s.title}</strong><small>{p.shots.filter(x=>x.scene===s.id).length} 个镜头</small></span></button>)}</div>
        <div className="pd-side-foot"><strong><Folder size={15}/> 资产快速入口</strong>{kinds.map(k=>{const Icon=kindIcon[k];return <button key={k} onClick={()=>{setPage("assets");setAssetKind(k);setQuery("");}}><Icon size={15}/>{k}<span>{p.assets.filter(a=>a.kind===k).length}</span></button>;})}</div>
      </aside>
      <section className="pd-board-main">
        <div className="pd-hgroup"><div><div className="pd-kicker"><span className="pd-dot"/> 场次 S{two(p.scenes.indexOf(activeScene)+1)} <span className="pd-breadcrumb">/</span> {p.title}</div><h1>{activeScene.title}</h1><p>{activeScene.note||"未填写场景备注"}</p></div><button className="pd-btn pd-primary" onClick={addShot}><Plus size={16}/>新增镜头</button></div>
        <div className="pd-reel-meta"><strong><Film size={16}/> 分镜序列</strong><span>{sequence.length} 镜 <i/> {mm(sceneTotal)} 总时长 <i/> {p.ratio}</span></div>
        <div className="pd-shot-grid">{track.map(({shot:s,i,start,end})=>{
          const art=s.art||p.assets.find(a=>s.binds.includes(a.id)&&a.kind==="场景")?.refs[0]?.src||p.assets.find(a=>s.binds.includes(a.id))?.refs[0]?.src;
          const warns=shotIssues.filter(issue=>issue.shot===s.id&&issue.kind==="warning").length;
          return <button aria-label={`镜头 ${two(i+1)} ${s.title}`} data-active={s.id===shot?.id} key={s.id} className="pd-shot-card" onClick={()=>chooseShot(s.id)}>
            <div className="pd-shot-art"><Art src={art}/><span className="pd-shot-num">{two(i+1)}</span><span className="pd-time">{s.seconds}s</span></div>
            <div className="pd-shot-body"><span className="pd-shot-title">{s.title||"未命名镜头"}</span><div className="pd-shot-line"><span>{s.size} · {s.camera}</span><span>{mm(start)}–{mm(end)}</span></div><div className="pd-shot-line"><span className={`pd-status ${s.status==="通过"?"ok":s.status==="待审"?"review":""}`}>{s.status}</span><span>{warns>0?<span className="pd-warning"><TriangleAlert size={12}/> {warns} 提醒</span>:<span>{s.binds.length} 项资产</span>}</span></div></div>
          </button>;
        })}{!track.length&&<div className="pd-empty"><Film size={30}/><strong>从第一个镜头开始</strong><span>可手工建镜，也可把 AI 拆镜导入这个场次。</span></div>}</div>
        <div className="pd-review-strip"><div><span className="pd-review-icon"><ScanLine size={19}/></span><div><strong>拍摄连续性</strong><small>{shotIssues.length?"检查相邻镜头交接、资产版本和参考图":"当前场次未发现已配置的规则问题"}</small></div></div><button className="pd-btn" onClick={()=>setInspect("checks")}>{shotIssues.length?`${shotIssues.length} 条待核对`:"查看检查"}<ArrowRight size={15}/></button></div>
      </section>
      <aside className="pd-inspect">
        <div className="pd-inspect-tabs"><button className={inspect==="shot"?"pd-on":""} onClick={()=>setInspect("shot")}>镜头详情</button><button className={inspect==="checks"?"pd-on":""} onClick={()=>setInspect("checks")}>连续性<span>{shotIssues.length}</span></button></div>
        {inspect==="checks"?<div className="pd-inspect-inner"><div className="pd-kicker">CONTINUITY REVIEW</div><h2>连续性检查</h2><p className="pd-help">对照的是手工填入的设定，不是自动看片。同场才能比对相邻镜头。</p>{shotIssues.length?shotIssues.map((issue,i)=><button key={i} className="pd-issue" onClick={()=>chooseShot(issue.shot)}><span><TriangleAlert size={16}/><b>{issue.label}</b></span><small>镜头 {two(sequence.findIndex(s=>s.id===issue.shot)+1)} · {issue.detail}</small></button>):<div className="pd-good"><Check size={17}/>当前场次暂无规则提醒</div>}</div>:
        shot?<div className="pd-inspect-inner" key={shot.id}><div className="pd-inspect-intro"><div className="pd-kicker">SHOT {two(idx+1)}</div><select aria-label="审批状态" className="pd-standalone" value={shot.status} onChange={e=>updateShot({status:e.target.value as Shot["status"]})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></div>
          <label className="pd-shot-name"><span className="pd-hidden">镜头名称</span><input aria-label="镜头名称" maxLength={75} value={shot.title} onChange={e=>updateShot({title:e.target.value})}/></label>
          <div className="pd-pair"><label>景别<select value={shot.size} aria-label="景别" onChange={e=>updateShot({size:e.target.value})}>{sizes.includes(shot.size)?null:<option>{shot.size}</option>}{sizes.map(s=><option key={s}>{s}</option>)}</select></label><label>时长（秒）<input type="number" aria-label="时长（秒）" min="1" max="180" step="1" key={shot.id+shot.seconds} defaultValue={shot.seconds} onBlur={e=>{const v=Math.min(180,Math.max(1,Math.round(Number(e.target.value)||shot.seconds)));e.target.value=String(v);if(v!==shot.seconds)updateShot({seconds:v});}}/></label></div>
          <label>运镜<input value={shot.camera} onChange={e=>updateShot({camera:e.target.value})}/></label>
          <label>画面 / 动作<textarea rows={3} value={shot.action} onChange={e=>updateShot({action:e.target.value})}/></label>
          <div className="pd-bound-head"><strong>镜头绑定资产 <small>{shot.binds.length}</small></strong><button className="pd-icon" aria-label="管理镜头绑定" onClick={()=>setBindOpen(true)}><Plus size={16}/></button></div>
          <div className="pd-binds">{shot.binds.map(id=>{const a=p.assets.find(x=>x.id===id);if(!a)return null;const Icon=kindIcon[a.kind];return <button key={id} onClick={()=>setAssetEdit(a)}><Icon size={13}/>{a.name}<small>V{a.version}</small></button>;})}{!shot.binds.length&&<small>尚未绑定任何资产</small>}</div>
          <button className="pd-btn pd-prompt-button" onClick={()=>setPromptOpen(true)}><Sparkles size={15}/>预览 / 复制提示词<ArrowRight size={14}/></button>
          <details open={shotIssues.some(i=>i.shot===shot.id)} className="pd-detail"><summary>交接状态与声音</summary><label>入场状态<input aria-label="入场状态" value={shot.entry} onChange={e=>updateShot({entry:e.target.value})}/></label><label>出场状态<input value={shot.exit} onChange={e=>updateShot({exit:e.target.value})}/></label>
          {!!sequence[idx-1]?.exit&&sequence[idx-1].exit!==shot.entry&&<button className="pd-btn" onClick={()=>updateShot({entry:sequence[idx-1].exit})}><ArrowLeft size={14}/>沿用上一镜出场状态</button>}
          <label className="pd-checklabel"><input type="checkbox" checked={shot.intentional} onChange={e=>updateShot({intentional:e.target.checked})}/> 有意跳切 / 换造型，跳过上一镜对比</label><label>台词 / 旁白<textarea rows={2} value={shot.line} onChange={e=>updateShot({line:e.target.value})}/></label><label>声音<input value={shot.sound} onChange={e=>updateShot({sound:e.target.value})}/></label></details>
          <div className="pd-shot-tools"><button className="pd-icon" aria-label="前移镜头" disabled={idx<=0} onClick={()=>shift(-1)}><ArrowUp size={16}/></button><button className="pd-icon" aria-label="后移镜头" disabled={idx>=sequence.length-1} onClick={()=>shift(1)}><ArrowDown size={16}/></button><button className="pd-icon" aria-label="复制镜头" onClick={()=>{if(p.shots.length>=350){setToast("项目已达 350 镜");return;}const s={...shot,id:key(),title:shot.title+" · 副本",status:"草稿" as const};commit({...p,shots:p.shots.flatMap(x=>x.id===shot.id?[x,s]:[x])});chooseShot(s.id);}}><Copy size={16}/></button><button className="pd-icon pd-delete" aria-label="删除镜头" onClick={()=>{if(window.confirm("删除这个镜头？")){commit({...p,shots:p.shots.filter(s=>s.id!==shot.id)});setShotId("");}}}><Trash2 size={16}/></button></div>
        </div>:<div className="pd-inspect-inner"><p className="pd-help">新建镜头后可编辑动作、台词和连续性。</p></div>}
      </aside>
    </div>}

    {page==="assets"&&<section className="pd-library">
      <div className="pd-hgroup"><div><div className="pd-kicker"><span className="pd-dot"/> PRODUCTION LIBRARY</div><h1>生产资产库</h1><p>把人物、衣服、道具和场景保存成独立资产，在镜头里复用同一版本。</p></div><button className="pd-btn pd-primary" onClick={newAsset}><Plus size={16}/>新建资产</button></div>
      <div className="pd-library-controls"><div>{(["全部",...kinds] as const).map(k=><button key={k} className={assetKind===k?"selected":""} onClick={()=>setAssetKind(k)}>{k} <small>{k==="全部"?p.assets.length:p.assets.filter(a=>a.kind===k).length}</small></button>)}</div><label><Search size={16}/><input aria-label="搜索资产" value={query} placeholder="搜索名称、编号或设定" onChange={e=>setQuery(e.target.value)}/></label></div>
      <div className="pd-library-grid">{p.assets.filter(a=>(assetKind==="全部"||a.kind===assetKind)&&[a.name,a.family,a.notes].join(" ").toLowerCase().includes(query.trim().toLowerCase())).map(a=>{
        const Icon=kindIcon[a.kind], used=p.shots.filter(s=>s.binds.includes(a.id)).length;
        return <button className="pd-asset-card" key={a.id} onClick={()=>setAssetEdit(a)}><div className="pd-asset-art"><Art src={a.refs[0]?.src} alt={a.name+"参考图"}/><span><Icon size={14}/>{a.kind}</span>{a.locked&&<span className="pd-locked"><Lock size={13}/> 已锁定</span>}</div><div className="pd-asset-body"><div className="pd-asset-id">{a.family} <span>V{a.version}</span></div><strong>{a.name}</strong><p>{a.notes||"暂无设定"}</p><footer><span>{a.refs.length} 张参考</span><span>{used} 镜复用 <ArrowRight size={14}/></span></footer></div></button>;
      })}{!p.assets.some(a=>(assetKind==="全部"||a.kind===assetKind)&&[a.name,a.family,a.notes].join(" ").toLowerCase().includes(query.trim().toLowerCase()))&&<div className="pd-empty"><Layers3 size={28}/><strong>没有匹配的资产</strong><span>换一个筛选条件，或添加一项新资产。</span></div>}</div>
    </section>}

    {page==="script"&&<section className="pd-library pd-ai">
      <div className="pd-hgroup"><div><div className="pd-kicker"><span className="pd-dot"/> SCRIPT BREAKDOWN</div><h1>剧本 → 镜头草稿</h1><p>沿用原版的剧本 / 参考视频输入。自备模型 Key，素材只在你主动点击生成时发往该模型。</p></div></div>
      <div className="pd-ai-cols"><div className="pd-legacy"><InputPanel projectCharacters={p.assets.filter(a=>a.kind==="人物").map(a=>({id:a.id,name:a.name+" V"+a.version,basePrompt:a.notes,appearanceTags:"",styleLighting:"",referenceImage:a.refs.find(r=>r.src.startsWith("data:image/"))?.src??null,createdAt:0}))}/><SettingsModal/></div><div className="pd-ai-results">
        <h2>草稿预览 <small>{legacyShots.length}</small></h2><p className="pd-help">导入目标：当前场次「{activeScene.title}」。导入后再确认画面、时长和资产绑定。</p><button className="pd-btn pd-primary" disabled={!legacyShots.length} onClick={importLegacy}><ArrowRight size={17}/>导入为可编辑镜头</button>
        {legacyShots.map((s,i)=><div className="pd-ai-shot" key={s.id}><b>{s.title||"镜头 "+two(i+1)} · {s.duration}</b><p>{s.prompt}</p>{s.narration&&<small>{s.narration}</small>}</div>)}
      </div></div>
    </section>}

    {assetEdit&&<AssetEditor key={assetEdit.id} asset={assetEdit} used={p.shots.filter(s=>s.binds.includes(assetEdit.id)).length} close={()=>setAssetEdit(null)} save={saveAsset}
      clone={existing?()=>setAssetEdit({...existing,id:key(),version:1+Math.max(...p.assets.filter(a=>a.family===existing.family).map(a=>a.version)),locked:false}):undefined}
      bind={existing&&shot?()=>toggleBind(existing.id):undefined} bindActive={!!(existing&&shot?.binds.includes(existing.id))}
      remove={existing&&!p.shots.some(s=>s.binds.includes(existing.id))?()=>{if(!existing.locked&&window.confirm("删除这个未使用的资产？")){commit({...p,assets:p.assets.filter(a=>a.id!==existing.id)});setAssetEdit(null);}}:undefined}/>}
    {bindOpen&&shot&&<Modal title="绑定当前镜头" tag={shot.title} close={()=>setBindOpen(false)}>
      <p className="pd-help">只改当前镜头。同一资产切换版本会替换原版本；每镜只保留一个场景。</p><div className="pd-bind-list">{p.assets.map(a=><label key={a.id}><Art src={a.refs[0]?.src}/><span><b>{a.name}</b><small>{a.kind} · {a.family} V{a.version}</small></span><input type="checkbox" checked={shot.binds.includes(a.id)} onChange={()=>toggleBind(a.id)}/></label>)}</div><div className="pd-modal-actions"><button className="pd-btn pd-primary" onClick={()=>setBindOpen(false)}>完成绑定</button></div></Modal>}
    {promptOpen&&shot&&<Modal title="生成交接提示词" tag="PROMPT HANDOFF" close={()=>setPromptOpen(false)}>
      <p className="pd-help">按下列顺序上传参考图；提示词用于交接，不会自动调用视频生成。</p><div className="pd-prompt-refs">{shot.binds.flatMap(id=>p.assets.filter(a=>a.id===id).flatMap(a=>a.refs.map(r=>({a,r})))).map(({a,r},i)=><div key={i}><Art src={r.src}/><small>图 {i+1} · {a.name}</small></div>)}</div><textarea className="pd-prompttext" aria-label="当前镜头提示词" value={compilePrompt(p,shot)} rows={11} readOnly/><div className="pd-modal-actions"><button className="pd-btn pd-primary" onClick={()=>void copyPrompt()}><Copy size={16}/>复制当前镜头提示词</button></div></Modal>}
    {projectOpen&&<Modal title="项目设置" tag="PROJECT SETTINGS" close={()=>setProjectOpen(false)}><form className="pd-asset-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const title=String(f.get("title")).trim();if(!title)return;commit({...p,title,ratio:String(f.get("ratio"))});setProjectOpen(false);}}><label>项目名称<input name="title" required maxLength={85} defaultValue={p.title}/></label><label>画幅<select name="ratio" defaultValue={p.ratio}>{["9:16","16:9","1:1","4:3"].map(a=><option key={a}>{a}</option>)}</select></label><div className="pd-modal-actions"><button className="pd-btn" type="button" onClick={()=>{if(!window.confirm("新建项目会替换当前工作台，请先导出备份。继续？"))return;const s={id:key(),title:"第一场",note:""};commit({format:1,title:"未命名项目",ratio:"9:16",assets:[],shots:[],scenes:[s]});switchScene(s.id);setProjectOpen(false);}}>新建空项目</button><button className="pd-btn pd-primary">保存设置</button></div></form></Modal>}
    {sceneOpen&&<Modal title="新增场次" tag="NEW SCENE" close={()=>setSceneOpen(false)}><form className="pd-asset-form" onSubmit={e=>{e.preventDefault();if(p.scenes.length>=50){setToast("项目已达 50 个场次");return;}const f=new FormData(e.currentTarget);const title=String(f.get("title")).trim();if(!title)return;const s={id:key(),title,note:String(f.get("note")).trim()};commit({...p,scenes:[...p.scenes,s]});switchScene(s.id);setSceneOpen(false);}}><label>场次名称<input autoFocus name="title" required maxLength={75} placeholder="例如：走廊尽头"/></label><label>地点 / 时间<input name="note" maxLength={100} placeholder="例如：INT. 走廊 · 深夜"/></label><div className="pd-modal-actions"><button className="pd-btn pd-primary">创建场次</button></div></form></Modal>}
    {toast&&<div className="pd-toast" role="status"><Maximize2 size={15}/>{toast}</div>}
  </main>;
}
