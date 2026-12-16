(()=> {
const $=id=>document.getElementById(id);
const OWNER="Vodanhhp", REPO="247-App-Store", BRANCH="main";
const API="https://api.github.com";
let token="",catalogSha="",apps=[];
const headers=()=>({Accept:"application/vnd.github+json",Authorization:"Bearer "+token,"X-GitHub-Api-Version":"2022-11-28"});
const gh=async(path,opts={})=>{
 const r=await fetch(API+path,{...opts,headers:{...headers(),...(opts.headers||{})}});
 const d=await r.json().catch(()=>({}));
 if(!r.ok)throw Error(d.message||("GitHub API "+r.status));
 return d;
};
const status=(id,msg,error=false)=>{$(id).textContent=msg;$(id).classList.toggle("error",error)};
const b64utf=s=>btoa(unescape(encodeURIComponent(s)));
const fromB64=s=>decodeURIComponent(escape(atob(s.replace(/\n/g,""))));
const shareUrl=a=>location.origin+"/"+encodeURIComponent(a.shareId||a.id);
function toggleKind(){const kind=$("app-kind").value,website=kind==="Website";$("file-area").hidden=website;$("url-area").hidden=kind==="APK"||kind==="EXE";$("app-file").required=false;$("app-url").required=website}
$("app-kind").onchange=toggleKind;
$("connect-github").onclick=async()=>{
 const b=$("connect-github");b.disabled=true;
 try{
  token=$("github-token").value.trim();
  if(!token)throw Error("Bạn chưa dán GitHub token.");
  const me=await gh("/user");
  if((me.login||"").toLowerCase()!==OWNER.toLowerCase())throw Error("Token phải thuộc tài khoản GitHub Vodanhhp.");
  $("login-view").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;
  $("top-note").textContent="ĐÃ ĐĂNG NHẬP: "+me.login;
  loadCatalog().catch(e=>status("save-status","Đăng nhập GitHub thành công, nhưng tải dữ liệu bị lỗi: "+e.message,true));
 }catch(e){token="";$("dashboard").hidden=true;$("editor").hidden=true;$("login-view").hidden=false;$("logout").hidden=true;$("top-note").textContent="KHU VỰC QUẢN TRỊ";status("login-status",e.message,true)}
 finally{b.disabled=false}
};
$("logout").onclick=()=>{
 token="";catalogSha="";apps=[];$("github-token").value="";
 $("dashboard").hidden=true;$("editor").hidden=true;$("login-view").hidden=false;
 $("logout").hidden=true;$("top-note").textContent="KHU VỰC QUẢN TRỊ";
 status("login-status","Đã đăng xuất.");
};
async function loadCatalog(){
 status("save-status","Đang tải danh sách…");
 const d=await gh("/repos/"+OWNER+"/"+REPO+"/contents/data/apps.json?ref="+BRANCH);
 catalogSha=d.sha;apps=JSON.parse(fromB64(d.content));
 const changed=await refreshStats();
 loadSiteAnalytics().catch(e=>status("site-analytics-status","Không tải được thống kê: "+e.message,true));
 if(changed)await persistCatalogOnly();
 render();status("save-status",changed?"Đã đồng bộ liên kết tải từ GitHub Releases.":"Dữ liệu đã cập nhật.");
}
async function refreshStats(){
 const [d,statsResponse]=await Promise.all([
  gh("/repos/"+OWNER+"/"+REPO+"/releases?per_page=100"),
  fetch(window.APPSTORE_COUNTER_URL,{headers:{"apikey":window.APPSTORE_COUNTER_KEY},cache:"no-store"})
 ]);
 if(!statsResponse.ok)throw Error("Không đọc được bộ đếm lượt nhấn tải từ Supabase.");
 const stats=await statsResponse.json();
 const counts=new Map((stats.counts||[]).map(x=>[x.app_id,Number(x.click_count)||0]));
 let changed=false;
 const releases=new Map((d||[]).map(rel=>[rel.tag_name,rel]));
 apps.forEach(a=>{
  a.downloadCount=counts.get(a.shareId||a.id)||0;
  const rel=a.releaseTag?releases.get(a.releaseTag):null;
  const asset=rel&&(rel.assets||[]).find(x=>!a.fileName||x.name===a.fileName);
  if(asset&&asset.browser_download_url&&a.downloadUrl!==asset.browser_download_url){a.downloadUrl=asset.browser_download_url;changed=true}
 });
 $("stat-apps").textContent=apps.length;
 $("stat-downloads").textContent=apps.reduce((n,a)=>n+(a.downloadCount||0),0).toLocaleString("vi-VN");
 $("stat-published").textContent=apps.filter(a=>a.published!==false).length;

 return changed;
}
async function loadSiteAnalytics(){
 const response=await fetch(window.SITE_ANALYTICS_URL,{headers:{"apikey":window.APPSTORE_COUNTER_KEY},cache:"no-store"});
 if(!response.ok)throw Error("Không đọc được dữ liệu thống kê website.");
 const payload=await response.json();
 const rows=Array.isArray(payload.rows)?payload.rows:[];
 const sum=(site,date=null)=>rows.filter(x=>x.site_id===site&&(!date||x.visit_date===date)).reduce((n,x)=>n+(Number(x.visit_count)||0),0);
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const part=k=>parts.find(x=>x.type===k)?.value||"";
 const today=part("year")+"-"+part("month")+"-"+part("day");
 $("site-jobs-total").textContent=sum("jobs").toLocaleString("vi-VN");
 $("site-loto-total").textContent=sum("loto").toLocaleString("vi-VN");
 $("site-jobs-today").textContent=sum("jobs",today).toLocaleString("vi-VN");
 $("site-loto-today").textContent=sum("loto",today).toLocaleString("vi-VN");
 const [y,m,d]=today.split("-").map(Number);
 const daily=[];
 for(let i=13;i>=0;i--){
  const date=new Date(Date.UTC(y,m-1,d-i)).toISOString().slice(0,10);
  const jobs=sum("jobs",date),loto=sum("loto",date);
  daily.push("<tr><td>"+date.split("-").reverse().join("/")+"</td><td class=\"number\">"+jobs.toLocaleString("vi-VN")+"</td><td class=\"number\">"+loto.toLocaleString("vi-VN")+"</td><td class=\"number\">"+(jobs+loto).toLocaleString("vi-VN")+"</td></tr>");
 }
 $("site-daily-list").innerHTML=daily.join("");
 status("site-analytics-status","Đã cập nhật thống kê.");
}
function render(){
 const rows=apps.map((a,i)=>{
  const url=shareUrl(a);
  return '<tr><td><strong>'+AppStore.esc(a.name)+'</strong><small>'+AppStore.esc(a.description||"")+'</small></td><td>'+AppStore.esc(a.kind||a.platform||"Khác")+'</td><td>'+AppStore.esc(a.version||"—")+'</td><td class="number">'+(a.downloadCount||0).toLocaleString("vi-VN")+'</td><td><div class="share-cell"><input readonly value="'+AppStore.esc(url)+'" aria-label="Link chia sẻ"><button data-copy="'+i+'">Copy</button></div></td><td class="actions"><button data-edit="'+i+'">Sửa</button><button data-delete="'+i+'" class="danger">Xóa</button></td></tr>';
 }).join("");
 $("manage-list").innerHTML=rows;$("empty-list").hidden=apps.length>0;
}
function openEditor(a){
 $("release-upload-link").hidden=true;
 $("editor").hidden=false;$("dashboard").hidden=true;$("app-form").reset();
 $("app-id").value=a?(a.id||""):"";$("app-name").value=a?.name||"";
 $("app-kind").value=a?.kind||((a?.platform==="Windows")?"EXE":"APK");
 $("app-version").value=a?.version||"";$("app-icon").value=a?.icon||"247";
 $("app-description").value=a?.description||"";$("app-url").value=a?.externalUrl||"";
 $("app-published").checked=a?.published!==false;$("editor-title").textContent=a?"Sửa nội dung":"Thêm nội dung mới";
 $("app-file").value="";toggleKind();status("save-status","");
}
function closeEditor(){$("editor").hidden=true;$("dashboard").hidden=false}
$("add-new").onclick=()=>openEditor(null);$("close-editor").onclick=closeEditor;$("cancel-editor").onclick=closeEditor;
$("manage-list").onclick=e=>{
 const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]"),copy=e.target.closest("[data-copy]");
 if(edit){openEditor(apps[+edit.dataset.edit]);return}
 if(copy){const url=shareUrl(apps[+copy.dataset.copy]);navigator.clipboard?.writeText(url).then(()=>{copy.textContent="Đã copy";setTimeout(()=>copy.textContent="Copy",1500)}).catch(()=>prompt("Sao chép liên kết:",url));return}
 if(del){const i=+del.dataset.delete;if(!confirm("Xóa "+apps[i].name+" khỏi danh sách? Tệp trên GitHub Releases vẫn được giữ nguyên."))return;apps.splice(i,1);saveCatalog("Đã xóa mục.").catch(e=>status("save-status",e.message,true))}
};
$("refresh-list").onclick=()=>loadCatalog().catch(e=>status("save-status",e.message,true));
$("refresh-site-stats").onclick=()=>loadSiteAnalytics().catch(e=>status("site-analytics-status",e.message,true));
async function persistCatalogOnly(){
 const d=await gh("/repos/"+OWNER+"/"+REPO+"/contents/data/apps.json?ref="+BRANCH,{
  method:"PUT",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({message:"Sync 247 App Store release links",content:b64utf(JSON.stringify(apps,null,2)+"\n"),sha:catalogSha,branch:BRANCH})
 });
 catalogSha=d.content.sha;
}
async function saveCatalog(done){
 const d=await gh("/repos/"+OWNER+"/"+REPO+"/contents/data/apps.json?ref="+BRANCH,{
  method:"PUT",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({message:"Update 247 App Store catalog",content:b64utf(JSON.stringify(apps,null,2)+"\n"),sha:catalogSha,branch:BRANCH})
 });
 catalogSha=d.content.sha;await refreshStats();render();status("save-status",done);
}
function prepareRelease(file,a){
 const tag="247-"+(a.shareId||a.id).toLowerCase().replace(/[^a-z0-9-]/g,"")+"-"+(a.version||"latest").toLowerCase().replace(/[^a-z0-9.-]/g,"");
 const title=encodeURIComponent(a.name+" "+(a.version||""));
 return{tag,url:"https://github.com/"+OWNER+"/"+REPO+"/releases/new?tag="+encodeURIComponent(tag)+"&title="+title};
}

$("app-form").onsubmit=async e=>{
 e.preventDefault();const b=$("save-app");b.disabled=true;
 try{
  const old=apps.find(x=>x.id===$("app-id").value),kind=$("app-kind").value;
  const a={id:old?.id||"item-"+Date.now().toString(36),shareId:old?.shareId||Math.random().toString(36).slice(2,8),name:$("app-name").value.trim(),kind,version:$("app-version").value.trim(),icon:$("app-icon").value.trim()||"247",description:$("app-description").value.trim(),updated:new Date().toISOString(),published:$("app-published").checked,downloadUrl:old?.downloadUrl||"",releaseTag:old?.releaseTag||"",fileName:old?.fileName||"",externalUrl:old?.externalUrl||"",downloadCount:old?.downloadCount||0};
  const file=$("app-file").files[0],ext=$("app-url").value.trim();
  if(["APK","EXE"].includes(kind)&&!file&&!old?.downloadUrl)throw Error("Bạn cần chọn tệp để tải lên.");
  if(kind==="Website"&&!ext&&!old?.externalUrl)throw Error("Bạn cần nhập địa chỉ website.");
  if(!["APK","EXE","Website"].includes(kind)&&!ext&&!old?.externalUrl&&!file&&!old?.downloadUrl)throw Error("Bạn cần nhập địa chỉ hoặc chọn tệp.");
  let releasePage="";if(file){status("save-status","Đang chuẩn bị trang phát hành GitHub…");const u=await prepareRelease(file,a);a.downloadUrl="";a.releaseTag=u.tag;a.fileName=file.name;releasePage=u.url}
  if(ext){a.externalUrl=ext;a.downloadUrl="";a.releaseTag=""}
  if(["APK","EXE"].includes(kind))a.externalUrl="";
  const i=apps.findIndex(x=>x.id===a.id);if(i>=0)apps[i]=a;else apps.unshift(a);
  await saveCatalog(file?"Đã lưu thông tin. Hãy tải tệp lên GitHub Releases.":"Đã lưu. Link chia sẻ đã sẵn sàng.");$("editor").hidden=true;$("dashboard").hidden=false;if(releasePage){$("release-upload-link").href=releasePage;$("release-upload-link").hidden=false;$("release-upload-link").textContent="Mở GitHub để tải "+file.name+" lên";}
 }catch(e){status("save-status",e.message,true)}
 finally{b.disabled=false}
};
})();
