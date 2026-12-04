const get = (selector) => document.querySelector(selector);
const stage = get('#world-stage');
const labels = { home:['我的家','房间照片或视频'], beach:['海边','海边照片或视频'], park:['草地','草地照片或视频'], snow:['雪山','雪山照片或视频'] };
const scenes = {};
let current = 'home', videoURL = '', backdropURL = '';
const update = () => {
 const info = get('#scene-info'), [name, example] = labels[current];
 const image = scenes[current];
 info.querySelector('b').textContent = `${name} · ${image ? '你的实景' : current === 'home' ? '真实照片背景' : '插画示意'}`;
 info.querySelector('span').textContent = image ? `当前使用：${image.name}` : `上传${example}，或使用下方示例。`;
 const text = get('#scene-name').value.trim();
 get('#world-scene-title').textContent = text || `小宝在${name}`;
 stage.dataset.scene = current;
 stage.classList.toggle('has-photo', Boolean(image));
 stage.style.backgroundImage = image ? `linear-gradient(0deg,rgba(20,20,20,.18),transparent 50%),url("${image.url}")` : '';
 get('#scene-file-note').hidden = !image;
 if(image) get('#scene-file-note').textContent = `✓ 已使用实景：${image.name}（仅本次预览）`;
 document.querySelectorAll('[data-scene]').forEach(btn=>{if(btn.tagName==='BUTTON')btn.classList.toggle('active',btn.dataset.scene===current);});
};
document.querySelectorAll('.world-tabs button').forEach(btn=>btn.addEventListener('click',()=>{current=btn.dataset.scene;get('#scene-video-area').hidden=true;update();}));
get('#scene-name').addEventListener('input',update);
document.querySelectorAll('[data-motion]').forEach(btn=>{if(btn.tagName!=='BUTTON')return;btn.addEventListener('click',()=>{stage.dataset.motion=btn.dataset.motion;document.querySelectorAll('.world-actions button').forEach(b=>b.classList.toggle('active',b===btn));});});
get('#scene-upload').addEventListener('click',()=>{get('#scene-file').value='';get('#scene-file').click();});
function setImage(url,name){const previous=scenes[current];scenes[current]={url,name};if(previous?.url.startsWith('blob:')) URL.revokeObjectURL(previous.url);get('#scene-video-area').hidden=true;update();}
get('#scene-file').addEventListener('change',e=>{
 const file=e.target.files[0];if(!file)return;
 if(file.size>80*1024*1024){alert('请选择 80 MB 以内的照片或视频。');return;}
 if(file.type.startsWith('image/')){setImage(URL.createObjectURL(file),file.name);}
 else if(file.type.startsWith('video/')){if(videoURL)URL.revokeObjectURL(videoURL);videoURL=URL.createObjectURL(file);const video=get('#scene-video');video.src=videoURL;video.dataset.filename=file.name;get('#scene-video-area').hidden=false;video.load();}
 else alert('请选择照片或视频。');
});
get('#use-video-frame').addEventListener('click',()=>{const video=get('#scene-video');if(video.readyState<2 || !video.videoWidth){alert('视频还没有准备好，请等待视频画面出现。');return;}const canvas=document.createElement('canvas');canvas.width=video.videoWidth;canvas.height=video.videoHeight;canvas.getContext('2d').drawImage(video,0,0);canvas.toBlob(blob=>{if(!blob){alert('暂时无法读取这个视频画面。');return;}setImage(URL.createObjectURL(blob),`${video.dataset.filename} 的当前画面`);},'image/jpeg',.9);});
update();
