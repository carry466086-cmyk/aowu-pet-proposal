import { allMedia, saveMedia } from './app.js';
const $ = s => document.querySelector(s);
const status = $('#auto-care-status'), feed = $('#care-feed'), toggle = $('#auto-care-toggle');
const optKey = 'aowu-auto-observe-v1';
let enabled = localStorage.getItem(optKey) === 'on', busy = false, engine = null, failed = false, urls = [];
function setStatus(text){status.textContent=text;}
function updateToggle(){toggle.textContent=enabled?'关闭':'开启';toggle.setAttribute('aria-pressed',String(enabled));}
async function renderFeed(){
 const items=(await allMedia()).filter(x=>x.type?.startsWith('image/'));urls.forEach(URL.revokeObjectURL);urls=[];feed.replaceChildren();
 if(!items.length){const p=document.createElement('p');p.className='care-empty';p.textContent='相册里还没有照片。日常保存的照片会出现在这里。';feed.append(p);return;}
 for(const item of items.slice(0,5)){const row=document.createElement('div');row.className='care-photo-row';const image=document.createElement('img');const url=URL.createObjectURL(item.file);urls.push(url);image.src=url;image.alt='相册原始照片';const body=document.createElement('div');const title=document.createElement('b');title.textContent=`${item.category||'日常'} · ${new Date(item.date).toLocaleDateString('zh-CN')}`;const detail=document.createElement('p');detail.textContent=item.aiDescription || (enabled ? '等待观察' : '等待开启自动观察');body.append(title,detail);row.append(image,body);feed.append(row);}
}
async function loadEngine(){
 if(engine)return engine;
 if(!navigator.gpu || !(await navigator.gpu.requestAdapter()))throw Error('设备或浏览器不支持 WebGPU，暂时无法运行本机模型。');
 setStatus('正在连接免费模型，首次下载较大，请连接 Wi-Fi 并保持网页打开。');
 const lib=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.1');const id='HuggingFaceTB/SmolVLM-256M-Instruct';
 const onProgress=p=>{if(p.status==='progress'&&Number.isFinite(p.progress))setStatus(`正在下载模型文件：${Math.round(p.progress)}%。请保持网页打开。`);};
 const [processor,model]=await Promise.all([lib.AutoProcessor.from_pretrained(id,{progress_callback:onProgress}),lib.AutoModelForVision2Seq.from_pretrained(id,{device:'webgpu',dtype:'fp32',progress_callback:onProgress})]);
 engine={lib,processor,model};return engine;
}
async function describe(item){
 const {lib,processor,model}=await loadEngine();const url=URL.createObjectURL(item.file);
 try{const messages=[{role:'user',content:[{type:'image',image:url},{type:'text',text:'Describe what is visibly shown in this image in one or two short sentences. Do not guess a diagnosis.'}]}];const image=await lib.load_image(url);const prompt=processor.apply_chat_template(messages,{add_generation_prompt:true});const inputs=await processor(prompt,[image],{do_image_splitting:false});let text='';const streamer=new lib.TextStreamer(processor.tokenizer,{skip_prompt:true,skip_special_tokens:true,callback_function:chunk=>{text+=chunk;}});await model.generate({...inputs,max_new_tokens:100,do_sample:false,repetition_penalty:1.1,streamer});if(!text.trim())throw Error('模型没有返回描述');return text.trim();}finally{URL.revokeObjectURL(url);}
}
async function runQueue(){
 if(busy || !enabled || failed)return;busy=true;
 try{while(enabled){const items=await allMedia();const item=items.find(x=>x.type?.startsWith('image/')&&!x.aiDescription);if(!item){setStatus(items.some(x=>x.type?.startsWith('image/'))?'已处理当前相册照片；新照片会在网页打开时自动加入观察。':'等待相册中出现照片。');break;}setStatus('正在观察相册里的照片，请保持网页打开。');const description=await describe(item);if(!enabled)break;const stillExists=(await allMedia()).some(x=>x.id===item.id);if(stillExists)await saveMedia({...item,aiDescription:description});await renderFeed();}}
 catch(error){console.error(error);failed=true;setStatus(`自动观察暂时无法运行：${error?.message||'模型加载失败'}。请检查网络或设备支持，关闭后可重新开启重试。`);}finally{busy=false;}
}
toggle.addEventListener('click',()=>{enabled=!enabled;localStorage.setItem(optKey,enabled?'on':'off');failed=false;updateToggle();if(enabled){setStatus('正在准备自动观察。');runQueue();}else setStatus('自动观察已关闭。已生成的描述仍保存在本机相册。');renderFeed();});
window.addEventListener('aowu-media-change',()=>{renderFeed().catch(console.error);runQueue();});
updateToggle();renderFeed().then(()=>{if(enabled)runQueue();}).catch(error=>{console.error(error);setStatus('无法读取本机相册。');});
