"use strict";
const $=id=>document.getElementById(id), src=$("source"), frame=$("preview");
const MAX=1024*1024, files=new Map(), urls=[];
let init, dirty=false, name="示例论文.md", rev=0, timer, liveSeq=0, controller, checking=false, building=false, lastUndo=null;
const safe=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function note(s,bad=false){$("status").textContent=s;$("status").classList.toggle("error",bad);}
function tag(n,text,cl){const a=document.createElement(n);if(text!==undefined)a.textContent=text;if(cl)a.className=cl;return a;}
function action(id,fn){$(id).addEventListener("click",()=>Promise.resolve().then(fn).catch(e=>note(e.message,true)));}
function button(label,fn){const e=tag("button",label);e.onclick=()=>Promise.resolve().then(fn).catch(x=>note(x.message,true));return e;}
async function api(path,data,signal){const r=await fetch("/api/"+path,data===undefined?{signal}:{method:"POST",headers:{"Content-Type":"application/json","X-Desk":"editor"},body:JSON.stringify(data),signal});if(!r.ok){let msg;try{msg=(await r.json()).error;}catch{}throw new Error(msg||"服务不可用："+r.status);}return r;}
const post=async(path,data)=>await(await api(path,data)).json();
function filenameBase(){return(name.replace(/\.(md|markdown|txt)$/i,"").replace(/[\\/:*?"<>|]/g,"_")||"论文");}
function download(blob,filename,retain=false){const u=URL.createObjectURL(blob),a=tag("a","下载 PDF","button");a.href=u;a.download=filename;if(retain){urls.push(u);return a;}a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);}
function discard(){return !dirty||confirm("替换当前编辑内容？如需保留，请先点「保存 MD」。");}
function forgetResult(){for(const u of urls.splice(0))URL.revokeObjectURL(u);$("downloads").replaceChildren();$("result").hidden=true;}
function changed(mark=true){rev++;if(mark)dirty=true;lastUndo=null;forgetResult();$("filename").textContent=name;$("stats").textContent=src.value.length.toLocaleString()+" 字符";$("draftState").textContent=dirty?"· 已编辑":"";clearTimeout(timer);if(controller)controller.abort();$("previewState").textContent="更新中";const v=++liveSeq;timer=setTimeout(()=>preview(v),240);
 try{sessionStorage.setItem("thesis-desk-sztu-v3",JSON.stringify({name,source:src.value,dirty,hadFiles:files.size>0}));}catch{}}
function uriKey(s){try{if(/^(?:[a-z]+:|\/|\\)/i.test(s)||/[?#]/.test(s))return "";const p=decodeURIComponent(s).replaceAll("\\","/").split("/");return p.includes("..")?"":p.pop().toLowerCase();}catch{return "";}}
const paperCSS='body{color:#263c36;background:#fff;margin:0;padding:25px clamp(18px,4vw,55px) 55px;font:16px/1.8 "Times New Roman","SimSun",serif;overflow-wrap:anywhere}h1,h2,h3{line-height:1.35;margin:1.1em 0 .45em}h1{font-size:24px}h2{font-size:20px}h3{font-size:17px}.paper-title{font-weight:700;font-size:27px;margin:0 0 20px;border-bottom:1px solid #ccd8d3;padding-bottom:14px}.unlinked{color:#88542f;background:#fff3e5;padding:3px 6px}p{margin:.65em 0}table{border-collapse:collapse;margin:1em auto}th,td{border-bottom:1px solid #bdccc4;padding:4px 12px}th{border-top:2px solid #647e70}pre{background:#f0f5f2;white-space:pre-wrap;padding:12px}code{font-size:.9em;background:#f0f5f2}figure{text-align:center;margin:1em 0}img,math{max-width:100%}figcaption,caption{color:#486759}blockquote{border-left:2px solid #98b8a9;padding-left:14px}';
async function preview(seq){
 controller=new AbortController();
 try{const r=await(await api("preview",{source:src.value},controller.signal)).json();if(seq!==liveSeq)return;
 let body=r.html.replace(/<img\b[^>]*\bsrc="cid:paperasset-(\d+)"[^>]*>/g,(whole,i)=>{const ref=r.images[Number(i)],item=files.get(uriKey(ref));return item&&item.mime?'<img alt="'+safe(ref)+'" src="data:'+item.mime+';base64,'+item.data+'">':'<span class="unlinked">待添加图片：'+safe(ref)+'</span>';});
 const oldY=frame.contentWindow?.scrollY||0;
 frame.onload=()=>{if(seq===liveSeq)frame.contentWindow.scrollTo(0,oldY);};
 frame.srcdoc='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'"><style>'+paperCSS+'</style></head><body>'+(r.title?'<div class="paper-title">'+safe(r.title)+'</div>':'')+(body||'<p>输入 Markdown，预览会在这里出现。</p>')+'</body></html>';
 $("previewState").textContent="已同步";
 }catch(e){if(e.name!=="AbortError"&&seq===liveSeq){$("previewState").textContent="预览未更新";note(e.message,true);}}}
function dbox(title){$("dialogTitle").textContent=title;const d=$("dialogContent");d.replaceChildren();$("dialogActions").replaceChildren();if(!$("dialog").open)$("dialog").showModal();return d;}
function goLine(n){$("dialog").close();const rows=src.value.split("\n");let pos=0;for(let i=0;i<n-1;i++)pos+=(rows[i]||"").length+1;src.focus();src.setSelectionRange(pos,pos+(rows[n-1]||"").length);src.scrollTop=Math.max(0,(n-3)*26);}
function issuesTo(container,items){for(const x of items){const row=tag("div",undefined,"entry");const kind={error:"需先修正",review:"需复核",fixed:"可修复"}[x.level]||x.level;row.append(tag("strong",x.rule+" · "+kind+" "),tag("span",x.before));if(x.line)row.append(button("第 "+x.line+" 行",()=>goLine(x.line)));container.append(row);}}
async function check(){const v=rev;note("正在检查格式…");const r=await post("check",{source:src.value});if(v!==rev)return;
 const el=dbox("格式检查");const fixes=r.issues.filter(x=>x.level==="fixed").length,errors=r.issues.filter(x=>x.level==="error").length;
 el.append(tag("p","可安全修复 "+fixes+" 项，阻断 "+errors+" 项。人工复核项不会改写原文。"));issuesTo(el,r.issues);
 if(r.diff){el.append(tag("h3","修复前后"),tag("pre",r.diff,"diff"));$("dialogActions").append(button("应用安全修复",()=>{if(rev!==v)throw new Error("稿件已变化，请重新检查。");const old=src.value;src.value=r.fixed;changed();lastUndo=old;$("dialog").close();note("安全修复已应用。可在「格式检查」中撤销，或保存为新的 MD。");}));}
 if(lastUndo!==null)$("dialogActions").append(button("撤销上次修复",()=>{src.value=lastUndo;changed();$("dialog").close();note("已恢复上次修复前的文本。");}));
 note("检查完成。");}
async function importMD(f){if(!f)return;if(!/\.(md|markdown|txt)$/i.test(f.name)||f.size>MAX)throw new Error("请选择不超过 1 MiB 的 UTF-8 Markdown 文件。");const txt=new TextDecoder("utf-8",{fatal:true}).decode(await f.arrayBuffer());if(!discard())return;src.value=txt;name=f.name;dirty=false;files.clear();updateCount();changed(false);note("已导入 "+name+"；原文件不会被覆盖。");}
function updateCount(){$("assetCount").textContent=String(files.size);}
function assetsPane(){const el=dbox("稿件附件");el.append(tag("p","可添加 PNG、JPG、WebP 图片、一份 .bib 文献库和一份可选的 A4 前置 PDF（默认由模板自动生成深圳技术大学封面与诚信声明；上传前置 PDF 时将直接替代）。图片按唯一文件名匹配文中相对路径，例如 figures/test.png 对应 test.png。单件 12 MiB，总计 22 MiB。"));for(const [k,f] of files){const row=tag("div",undefined,"entry");row.append(tag("span",f.name+" · "+Math.ceil(f.size/1024)+" KiB"),button("移除",()=>{files.delete(k);updateCount();changed(false);assetsPane();}));el.append(row);}if(!files.size)el.append(tag("p","当前没有附件。"));$("dialogActions").append(button("选择附件",()=>$("assets").click()));}
function as64(f){return new Promise((resolve,reject)=>{const rd=new FileReader();rd.onload=()=>resolve(String(rd.result).split(",")[1]);rd.onerror=()=>reject(new Error("附件读取失败"));rd.readAsDataURL(f);});}
async function addFiles(list){const next=new Map(files);for(const f of list){const ext=f.name.split(".").pop().toLowerCase(),mime={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp"}[ext];if(!mime&&!["bib","pdf"].includes(ext))throw new Error("不支持："+f.name);
 if(f.size>12*1024**2||next.has(f.name.toLowerCase())||next.size>=99)throw new Error("附件太大、重名或数量超过 99。");
 if(!mime&&[...next.values()].some(x=>x.ext===ext))throw new Error("同类文献库或前置 PDF 只能选一份。");
 if([...next.values()].reduce((n,x)=>n+x.size,0)+f.size>22*1024**2)throw new Error("附件合计超过 22 MiB。");next.set(f.name.toLowerCase(),{name:f.name,size:f.size,mime,ext,data:await as64(f)});}
 files.clear();for(const [k,f] of next)files.set(k,f);updateCount();changed(false);assetsPane();}
function setFont(){const reading=$("mode").value==="reading";$("fontNote").textContent=reading?"使用开源字体，不作学校模板字体合规声明。":"已检测到所需学校模板字体；提交前仍需复核。";}
async function build(){
 if(building)return;building=true;const v=rev,mode=$("mode").value;
 forgetResult();$("build").disabled=true;$("result").hidden=false;$("resultTitle").textContent="排版中";$("progress").value=0;$("log").textContent="";note("正在对当前稿件的副本做安全修复并排版…");
 try{const resp=await api("build",{source:src.value,mode,attachments:[...files.values()].map(({name,data})=>({name,data}))}),reader=resp.body.getReader(),decoder=new TextDecoder();let buf="",done=false;
 const handle=line=>{if(!line.trim())return;const o=JSON.parse(line);if(v!==rev)return;
 if(o.kind==="event"){$("log").textContent+=o.message+"\n";const m=o.message.match(/^\[(\d)\/6\]/);if(m)$("progress").value=+m[1];}
 if(o.kind==="error"){if(o.issues)for(const x of o.issues.filter(i=>i.level==="error"))$("log").textContent+="第 "+(x.line||"—")+" 行："+x.before+"\n";throw new Error(o.message);}
 if(o.kind==="done"){done=true;const bytes=Uint8Array.from(atob(o.pdf),c=>c.charCodeAt(0));const a=download(new Blob([bytes],{type:"application/pdf"}),filenameBase()+(mode==="reading"?"-阅读稿":"")+"-"+o.pages+"p.pdf",true);const view=tag("a","查看 PDF","button");view.href=a.href;view.target="_blank";view.rel="noopener";$("downloads").append(view,a,button("保存报告",()=>download(new Blob([JSON.stringify(o.report,null,2)],{type:"application/json"}),filenameBase()+"-格式报告.json")));
 $("progress").value=6;$("resultTitle").textContent="PDF 已生成 · "+o.pages+" 页";$("log").textContent+="共 "+o.seconds+" 秒。待复核明细见格式报告。\n";note("PDF 已生成，下载已触发；也可再次下载或查看最终排版。");a.click();}};
 while(true){const chunk=await reader.read();buf+=decoder.decode(chunk.value||new Uint8Array(),{stream:!chunk.done});let idx;while((idx=buf.indexOf("\n"))>=0){handle(buf.slice(0,idx));buf=buf.slice(idx+1);}if(chunk.done)break;}if(buf)handle(buf);if(v===rev&&!done)throw new Error("导出连接中断，未收到完整 PDF。");if(v!==rev)note("稿件已更改，请为当前版本重新生成 PDF。");
 }catch(e){if(v===rev){$("resultTitle").textContent="未生成 PDF";$("log").textContent+=e.message+"\n";note(e.message,true);}}finally{building=false;$("build").disabled=false;}}
$("mdfile").onchange=async e=>{try{await importMD(e.target.files[0]);}catch(x){note(x.message,true);}finally{e.target.value="";}};
$("assets").onchange=async e=>{try{await addFiles([...e.target.files]);}catch(x){$("dialogContent").append(tag("p",x.message,"bad"));}finally{e.target.value="";}};
action("open",()=>$("mdfile").click());action("close",()=>$("dialog").close());action("check",check);action("build",build);action("assetBtn",assetsPane);
action("save",()=>{download(new Blob([src.value],{type:"text/markdown;charset=utf-8"}),filenameBase()+".md");dirty=false;$("draftState").textContent="· 已下载";note("当前编辑内容已另存为 MD。");});
action("rules",()=>{const d=dbox("深圳技术大学本科模板规则与自动化边界");for(const r of init.rules){const row=tag("div",undefined,"entry");row.append(tag("strong",r.id+" · "+r.mode+" · "+r.page+" "),tag("span",r.rule));d.append(row);}});
action("example",()=>{if(!discard())return;files.clear();updateCount();name="示例论文.md";src.value=init.example;dirty=false;changed(false);note("已加载示例。");});
$("mode").onchange=()=>{rev++;forgetResult();setFont();};src.oninput=()=>changed();
src.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();$("save").click();}};
for(const type of ["dragenter","dragover","dragleave","drop"])src.addEventListener(type,e=>{if(!e.dataTransfer.types.includes("Files"))return;e.preventDefault();src.classList.toggle("drag",["dragenter","dragover"].includes(type));if(type==="drop")importMD(e.dataTransfer.files[0]).catch(x=>note(x.message,true));});
(async()=>{try{init=await(await api("init")).json();let saved;try{saved=JSON.parse(sessionStorage.getItem("thesis-desk-sztu-v3"));}catch{}src.value=saved?.source??init.example;name=saved?.name||name;dirty=!!saved?.dirty;
 if(init.missing.length){$("mode").options[0].disabled=true;$("mode").value="reading";$("mode").title="学校模板字体缺失："+init.missing.join("、");}setFont();src.disabled=false;changed(false);note(saved?.hadFiles?"已恢复本标签的文字草稿，请重新添加附件。":"就绪。可以导入自己的 Markdown，也可以直接编辑示例。");}catch(e){note("无法连接本机服务："+e.message,true);}})();
