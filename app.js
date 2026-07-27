const STORAGE_KEY = "levelUpApp_v1";
const KST_OFFSET = 9 * 60;

const defaultState = {
  profile: { name: "", createdAt: null },
  level: 1,
  exp: 0,
  dailyExpClaimed: {},
  wakeLogs: {},
  sleepLogs: {},
  runningLogs: {},
  workoutLogs: {},
  journals: {},
  goals: [],
  trophies: [],
  shopping: [],
  purchases: [],
  learnings: { love: [], life: [] },
  smoking: { nonSmoker: false, logs: {} },
  lovePeople: []
};


const SYSTEM_CHARACTER_IMAGES = [
  "assets/characters/lv1.jpg",
  "assets/characters/lv10.jpg",
  "assets/characters/lv20.jpg",
  "assets/characters/lv30.jpg",
  "assets/characters/lv50.jpg",
  "assets/characters/lv100.jpg"
];
function getSystemCharacterImage(level){
  if(level>=100)return SYSTEM_CHARACTER_IMAGES[5];
  if(level>=50)return SYSTEM_CHARACTER_IMAGES[4];
  if(level>=30)return SYSTEM_CHARACTER_IMAGES[3];
  if(level>=20)return SYSTEM_CHARACTER_IMAGES[2];
  if(level>=10)return SYSTEM_CHARACTER_IMAGES[1];
  return SYSTEM_CHARACTER_IMAGES[0];
}

let state = loadState();
let currentView = state.profile.name ? "home" : "onboarding";
let activeQuestTab = "daily";
let activeClassCategory = "love";

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...structuredClone(defaultState), ...JSON.parse(raw) } : structuredClone(defaultState);
  }catch{
    return structuredClone(defaultState);
  }
}
function saveState(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function kstNow(){
  const now = new Date();
  return new Date(now.getTime() + (now.getTimezoneOffset() + KST_OFFSET) * 60000);
}
function gameDateKey(date = kstNow()){
  const d = new Date(date);
  if(d.getHours() < 2) d.setDate(d.getDate()-1);
  return d.toISOString().slice(0,10);
}
function todayKey(){ return gameDateKey(); }
function fmtTime(iso){
  return new Date(iso).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"});
}
function expNeeded(level){
  if(level <= 9) return 10;
  if(level === 10) return 20;
  return 30;
}
function addExp(amount, reason="경험치 획득"){
  state.exp += amount;
  let leveled = false;
  while(state.level < 100 && state.exp >= expNeeded(state.level)){
    state.exp -= expNeeded(state.level);
    state.level += 1;
    leveled = true;
    awardLevelTrophy(state.level);
  }
  saveState();
  toast(`${reason}: +${amount} EXP`);
  if(leveled) showLevelUp();
}
function awardLevelTrophy(level){
  const map = {
    5:"어른",10:"참된 사람",20:"알파메일",30:"탈인간",
    40:"신의 조각",50:"신의 형상",100:"세상에서 제일 잘 살고 있는 사람"
  };
  if(map[level] && !state.trophies.some(t=>t.name===map[level])){
    state.trophies.push({name:map[level], type:"레벨 트로피", earnedAt:new Date().toISOString()});
  }
}
function toast(msg){
  const el=document.getElementById("toast");
  el.textContent=msg; el.classList.add("show");
  setTimeout(()=>el.classList.remove("show"),2200);
}
function showLevelUp(){
  const fw=document.createElement("div");
  fw.className="fireworks";
  for(let i=0;i<90;i++){
    const s=document.createElement("div");
    s.className="spark";
    s.style.left=(50+Math.random()*8-4)+"%";
    s.style.top=(45+Math.random()*8-4)+"%";
    s.style.background=`hsl(${190+Math.random()*95} 95% 68%)`;
    s.style.setProperty("--x",(Math.random()*650-325)+"px");
    s.style.setProperty("--y",(Math.random()*650-325)+"px");
    fw.appendChild(s);
  }
  document.body.appendChild(fw);
  setTimeout(()=>fw.remove(),1600);
  if(navigator.vibrate) navigator.vibrate([80,40,120]);
  modal(`
    <div class="levelup-core">
      <div class="system-label">SYSTEM MESSAGE</div>
      <div class="levelup-text">LEVEL UP</div>
      <p>${escapeHtml(state.profile.name)}님의 성장 단계가 상승했습니다.</p>
      <h2 style="font-size:30px">Lv.${state.level}</h2>
      <p class="muted">새로운 기록이 시스템에 반영되었습니다.</p>
      <button class="primary" onclick="closeModal()">확인</button>
    </div>
  `);
}
function escapeHtml(v=""){
  return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
}
function modal(html){
  const wrap=document.createElement("div");
  wrap.className="modal-backdrop";
  wrap.id="modal";
  wrap.innerHTML=`<div class="modal"><button class="close" onclick="closeModal()">닫기</button>${html}</div>`;
  document.body.appendChild(wrap);
}
function closeModal(){ document.getElementById("modal")?.remove(); }

function levelCard(){
  const need=expNeeded(state.level);
  const pct=state.level>=100?100:Math.min(100,state.exp/need*100);
  const title = state.level>=50 ? "초월의 플레이어" :
                state.level>=30 ? "한계를 넘은 자" :
                state.level>=20 ? "각성자" :
                state.level>=10 ? "수련생" : "초보 플레이어";
  return `<div class="level-card">
    <div class="level-title">${escapeHtml(state.profile.name)} · Lv.${state.level}</div>
    <div class="muted" style="font-size:11px;margin-bottom:7px">TITLE // ${title}</div>
    <div class="exp-track"><div class="exp-fill" style="width:${pct}%"></div></div>
    <div class="exp-label">${state.level>=100?"MAX LEVEL":`${state.exp} / ${need} EXP`}</div>
  </div>`;
}
function character(size="small"){
  const level = state?.level || 1;
  return `<div class="system-character ${size==="small"?"small":""}">
    <img src="${getSystemCharacterImage(level)}" alt="Level up 캐릭터 Lv.${level}">
  </div>`;
}
function render(){
  const app=document.getElementById("app");
  if(currentView==="onboarding") return renderOnboarding(app);
  if(currentView==="home") return renderHome(app);
  if(currentView==="goals") return renderGoals(app);
  if(currentView==="quests") return renderQuests(app);
  if(currentView==="memories") return renderMemories(app);
  if(currentView==="shopping") return renderShopping(app);
  if(currentView==="showcase") return renderShowcase(app);
  if(currentView==="classroom") return renderClassroom(app);
  if(currentView==="training") return renderTraining(app);
}
function header(title){
  return `<div class="topbar">${levelCard()}<button class="icon-btn" onclick="goHome()">🏠 홈</button></div><h1 class="section-title">${title}</h1>`;
}
function goHome(){currentView="home";render()}

function renderOnboarding(app){
  app.innerHTML=`<main class="screen onboarding">
    <section class="hero"><h1>Level up!</h1><p>현실을 성장시키는 인생 RPG</p></section>
    <div class="card">
      ${character("large")}
      <label class="label">앞으로 불릴 이름</label>
      <input id="nameInput" class="input" maxlength="20" placeholder="예: 준성" />
      <button class="primary" style="width:100%;margin-top:14px" onclick="startGame()">모험 시작</button>
    </div>
  </main>`;
}
function startGame(){
  const name=document.getElementById("nameInput").value.trim();
  if(!name) return toast("이름을 입력해주세요.");
  state.profile={name,createdAt:new Date().toISOString()};
  saveState(); currentView="home"; render();
}
function firstGoal(){
  return [...state.goals].filter(g=>!g.done).sort((a,b)=>a.priority-b.priority)[0];
}
function renderHome(app){
  const goal=firstGoal();
  const d=todayKey();
  const wake=state.wakeLogs[d];
  const sleep=state.sleepLogs[d];
  app.innerHTML=`<main class="screen">
    <div class="topbar">${levelCard()}<button class="icon-btn" onclick="openSettings()">⚙️</button></div>
    <div class="action-bar">
      <button class="secondary" onclick="certifyWake()">${wake?"기상 "+fmtTime(wake):"기상 인증"}</button>
      <button class="secondary" onclick="certifySleep()">${sleep?"취침 "+fmtTime(sleep):"지금 취침하기"}</button>
      <button class="secondary" onclick="openSmoking()">금연 체크</button>
      <button class="secondary" onclick="openLove()">연애 여부</button>
    </div>
    <section class="map-wrap">
      <button class="location loc-target" onclick="navigate('goals')">🎯 과녁<small>${goal?escapeHtml(goal.title):"1순위 목표 설정"}</small></button>
      <button class="location loc-training" onclick="navigate('training')">🏋️ 수련장<small>러닝·헬스</small></button>
      <button class="location loc-classroom" onclick="navigate('classroom')">🏫 강의실<small>사랑·인생</small></button>
      <div class="map-character">${character("small")}</div>
      <button class="location loc-memory" onclick="navigate('memories')">🌀 기억들<small>뇌내혁명 일기</small></button>
      <button class="location loc-showcase" onclick="navigate('showcase')">🏆 진열장<small>훈장·트로피</small></button>
      <button class="location loc-shopping" onclick="navigate('shopping')">🛍️ 쇼핑<small>구매 계획·지출</small></button>
    </section>
    <button class="quest-fab" onclick="navigate('quests')">⚔️ 퀘스트</button>
  </main>`;
}
function navigate(v){currentView=v;render()}
function certifyWake(){
  const d=todayKey();
  if(state.wakeLogs[d]) return toast("오늘 기상 인증을 이미 완료했습니다.");
  const now=kstNow();
  state.wakeLogs[d]=now.toISOString();
  saveState();
  toast(now.getHours()<6 || (now.getHours()===6 && now.getMinutes()<=30) ? "기상 퀘스트 성공!" : "기상 시간이 기록되었습니다.");
  checkDailyClear();
  render();
}
function certifySleep(){
  const d=todayKey();
  if(!state.wakeLogs[d]) return toast("먼저 기상 인증을 해주세요.");
  if(state.sleepLogs[d]) return toast("오늘 취침 기록이 이미 있습니다.");
  const now=kstNow();
  state.sleepLogs[d]=now.toISOString();
  saveState();
  toast(now.getHours()<24 ? "취침 시간이 기록되었습니다." : "기록 완료");
  checkDailyClear();
  render();
}
function openSettings(){
  modal(`<h2>설정</h2>
    <p class="muted">데이터는 이 기기의 브라우저에 저장됩니다.</p>
    <button class="secondary" onclick="exportData()">데이터 내보내기</button>
    <button class="danger" onclick="resetApp()" style="margin-left:8px">전체 초기화</button>`);
}
function exportData(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download="level-up-backup.json"; a.click();
  URL.revokeObjectURL(a.href);
}
function resetApp(){
  if(!confirm("모든 데이터를 지울까요?"))return;
  localStorage.removeItem(STORAGE_KEY); location.reload();
}

function renderGoals(app){
  const list=[...state.goals].sort((a,b)=>a.priority-b.priority);
  app.innerHTML=`<main class="screen">${header("🎯 과녁")}
    <div class="card">
      <label class="label">목표 이름</label><input id="goalTitle" class="input">
      <div class="row">
        <div><label class="label">우선순위</label><input id="goalPriority" class="input" type="number" min="1" value="${list.length+1}"></div>
        <div><label class="label">진행률(%)</label><input id="goalProgress" class="input" type="number" min="0" max="100" value="0"></div>
      </div>
      <button class="primary" style="margin-top:12px" onclick="addGoal()">목표 추가</button>
    </div>
    <div class="list">${list.length?list.map(g=>`
      <div class="list-item ${g.done?"done":""}">
        <div class="item-head"><div><strong>${g.priority}순위 · ${escapeHtml(g.title)}</strong><p class="muted">진행률 ${g.progress}%</p></div>
        <span class="badge ${g.done?"success":""}">${g.done?"달성":"진행 중"}</span></div>
        ${!g.done?`<button class="primary" onclick="completeGoal('${g.id}')">목표 달성</button>`:""}
        <button class="danger" onclick="deleteGoal('${g.id}')">삭제</button>
      </div>`).join(""):`<div class="card muted">아직 등록한 목표가 없습니다.</div>`}</div>
  </main>`;
}
function addGoal(){
  const title=document.getElementById("goalTitle").value.trim();
  if(!title)return toast("목표 이름을 입력해주세요.");
  state.goals.push({id:crypto.randomUUID(),title,priority:Number(document.getElementById("goalPriority").value)||1,progress:Number(document.getElementById("goalProgress").value)||0,done:false,createdAt:new Date().toISOString()});
  saveState();render();
}
function completeGoal(id){
  const g=state.goals.find(x=>x.id===id); if(!g)return;
  g.done=true;g.progress=100;g.completedAt=new Date().toISOString();
  state.trophies.push({name:g.title,type:"달성 목표",earnedAt:g.completedAt});
  saveState();toast("목표가 진열장에 전시되었습니다.");render();
}
function deleteGoal(id){state.goals=state.goals.filter(x=>x.id!==id);saveState();render()}

function dailyStatuses(){
  const d=todayKey();
  const wake=state.wakeLogs[d] && (()=>{const t=new Date(state.wakeLogs[d]);return t.getHours()<6||(t.getHours()===6&&t.getMinutes()<=30)})();
  const sleep=state.sleepLogs[d] && new Date(state.sleepLogs[d]).getHours()<24;
  const running=(state.runningLogs[d]||0)>=10;
  const workout=Boolean(state.workoutLogs[d]);
  const journal=Boolean(state.journals[d]?.text?.trim()?.length>=20);
  return [
    ["오전 6시 30분까지 기상",Boolean(wake)],
    ["밤 12시 전 취침",Boolean(sleep)],
    ["오늘 러닝 10km",running],
    ["헬스 루틴 1회",workout],
    ["뇌내혁명 일기 20자",journal]
  ];
}
function checkDailyClear(){
  const d=todayKey();
  const all=dailyStatuses().every(x=>x[1]);
  if(all&&!state.dailyExpClaimed[d]){
    state.dailyExpClaimed[d]=true; saveState(); addExp(10,"일일 퀘스트 전체 완료");
  }else saveState();
}
function renderQuests(app){
  const daily=dailyStatuses();
  app.innerHTML=`<main class="screen">${header("⚔️ 퀘스트")}
    <div class="tabs">
      ${["daily","main","special"].map((t,i)=>`<button class="tab ${activeQuestTab===t?"active":""}" onclick="setQuestTab('${t}')">${["일일 퀘스트","메인 퀘스트","특별 퀘스트"][i]}</button>`).join("")}
    </div>
    ${activeQuestTab==="daily"?`<div class="list">${daily.map(([n,done])=>`<div class="list-item"><div class="item-head"><strong>${n}</strong><span class="badge ${done?"success":"warn"}">${done?"완료":"미완료"}</span></div></div>`).join("")}</div>
      <div class="card"><strong>전체 완료 보상: +10 EXP</strong><p class="muted">매일 한국시간 오전 2시 기준으로 초기화됩니다.</p></div>`:""}
    ${activeQuestTab==="main"?renderMainQuestHtml():""}
    ${activeQuestTab==="special"?`<div class="card"><strong>특별 퀘스트</strong><p class="muted">다음 버전에서 이벤트·기간 한정 퀘스트를 추가할 예정입니다.</p></div>`:""}
  </main>`;
}
function setQuestTab(t){activeQuestTab=t;render()}
function renderMainQuestHtml(){
  const smokeDays=Object.values(state.smoking.logs).filter(Boolean).length;
  const loveDone=state.lovePeople.length>0;
  return `<div class="list">
    <div class="list-item"><strong>금연</strong><p class="muted">현재 성공 기록 ${smokeDays}일</p>
      <p>14일 +50 / 30일 +60 / 90일 +100 / 365일 +200 EXP</p></div>
    <div class="list-item"><strong>사랑 찾아 인생을 찾아</strong><p class="muted">${loveDone?"완료":"사랑하는 사람 정보를 한 명 추가하면 완료"}</p>
    <span class="badge ${loveDone?"success":"warn"}">${loveDone?"완료":"미완료"}</span></div>
  </div>`;
}
function openSmoking(){
  const d=todayKey();
  modal(`<h2>금연 체크</h2>
    <label><input type="checkbox" id="nonSmoker" ${state.smoking.nonSmoker?"checked":""}> 나는 비흡연자입니다</label>
    <div class="stack" style="margin-top:14px">
      <button class="primary" onclick="saveSmoking(true)">오늘 금연 성공</button>
      <button class="secondary" onclick="saveSmoking(false)">오늘 기록하지 않음</button>
    </div>
    <p class="muted">비흡연자는 금연 목표를 달성한 것으로 간주합니다.</p>`);
}
function saveSmoking(success){
  state.smoking.nonSmoker=document.getElementById("nonSmoker").checked;
  state.smoking.logs[todayKey()]=success||state.smoking.nonSmoker;
  saveState();closeModal();toast("금연 기록을 저장했습니다.");
}
function openLove(){
  modal(`<h2>사랑 찾아 인생을 찾아</h2>
    <label class="label">이름 또는 별명</label><input id="loveName" class="input">
    <label class="label">그 사람에 대해 기억하고 싶은 내용</label><textarea id="loveInfo" class="textarea"></textarea>
    <p class="muted">주소, 비밀번호, 연락처 등 민감한 개인정보는 적지 마세요.</p>
    <button class="primary" onclick="saveLovePerson()">저장</button>`);
}
function saveLovePerson(){
  const name=document.getElementById("loveName").value.trim();
  if(!name)return toast("이름이나 별명을 입력해주세요.");
  const first=state.lovePeople.length===0;
  state.lovePeople.push({id:crypto.randomUUID(),name,info:document.getElementById("loveInfo").value,createdAt:new Date().toISOString()});
  saveState();closeModal();
  if(first)addExp(100,"메인 퀘스트 완료");
}

function renderMemories(app){
  const d=todayKey(),j=state.journals[d]||{text:""};
  app.innerHTML=`<main class="screen">${header("🌀 기억들")}
    <div class="card">
      <h3>${d} · 뇌내혁명</h3>
      <textarea id="journalText" class="textarea" placeholder="오늘 있었던 일, 느낀 감정, 배운 것, 내일의 한마디를 적어보세요.">${escapeHtml(j.text)}</textarea>
      <p class="muted">20자 이상 작성하면 일일 퀘스트가 완료됩니다.</p>
      <button class="primary" onclick="saveJournal()">저장</button>
    </div>
    <div class="list">${Object.entries(state.journals).sort((a,b)=>b[0].localeCompare(a[0])).map(([date,v])=>`<div class="list-item"><strong>${date}</strong><p>${escapeHtml(v.text.slice(0,100))}</p></div>`).join("")}</div>
  </main>`;
}
function saveJournal(){
  const text=document.getElementById("journalText").value.trim();
  state.journals[todayKey()]={text,updatedAt:new Date().toISOString()};
  saveState();toast("기억을 저장했습니다.");checkDailyClear();render();
}

function renderShopping(app){
  const total=state.purchases.reduce((s,x)=>s+Number(x.price||0),0);
  app.innerHTML=`<main class="screen">${header("🛍️ 쇼핑")}
    <div class="card">
      <input id="shopName" class="input" placeholder="이름">
      <input id="shopPrice" class="input" type="number" min="0" placeholder="가격">
      <textarea id="shopReason" class="textarea" placeholder="살 이유"></textarea>
      <button class="primary" onclick="addShopping()">추가</button>
    </div>
    <h3>구매 예정</h3><div class="list">${state.shopping.map(x=>`<div class="list-item"><strong>${escapeHtml(x.name)}</strong><p>${Number(x.price).toLocaleString()}원 · ${escapeHtml(x.reason)}</p><button class="primary" onclick="buyItem('${x.id}')">구매 완료</button> <button class="danger" onclick="deleteShopping('${x.id}')">삭제</button></div>`).join("")||`<div class="card muted">구매 예정 항목이 없습니다.</div>`}</div>
    <h3>쇼핑 지출</h3><div class="card"><div class="total">총 ${total.toLocaleString()}원</div></div>
    <div class="list">${state.purchases.map(x=>`<div class="list-item"><strong>${escapeHtml(x.name)}</strong><p>${Number(x.price).toLocaleString()}원</p><button class="secondary" onclick="restorePurchase('${x.id}')">되돌리기</button> <button class="danger" onclick="deletePurchase('${x.id}')">삭제</button></div>`).join("")}</div>
  </main>`;
}
function addShopping(){
  const name=document.getElementById("shopName").value.trim();
  if(!name)return toast("이름을 입력해주세요.");
  state.shopping.push({id:crypto.randomUUID(),name,price:Number(document.getElementById("shopPrice").value)||0,reason:document.getElementById("shopReason").value});
  saveState();render();
}
function buyItem(id){const x=state.shopping.find(v=>v.id===id);state.shopping=state.shopping.filter(v=>v.id!==id);state.purchases.push({...x,boughtAt:new Date().toISOString()});saveState();render()}
function deleteShopping(id){state.shopping=state.shopping.filter(v=>v.id!==id);saveState();render()}
function restorePurchase(id){const x=state.purchases.find(v=>v.id===id);state.purchases=state.purchases.filter(v=>v.id!==id);state.shopping.push(x);saveState();render()}
function deletePurchase(id){state.purchases=state.purchases.filter(v=>v.id!==id);saveState();render()}

function renderShowcase(app){
  app.innerHTML=`<main class="screen">${header("🏆 진열장")}
    <div class="list">${state.trophies.length?state.trophies.map(t=>`<div class="list-item"><div class="item-head"><div><strong>🏅 ${escapeHtml(t.name)}</strong><p class="muted">${escapeHtml(t.type)} · ${new Date(t.earnedAt).toLocaleDateString("ko-KR")}</p></div></div></div>`).join(""):`<div class="card muted">아직 전시된 목표나 트로피가 없습니다.</div>`}</div>
  </main>`;
}

const lessons = {
  love:[
    {title:"짝사랑의 첫 원칙",text:"상대의 반응을 내 기대대로 해석하지 말고, 실제 행동과 말에 근거해 판단하세요. 좋아하는 마음은 솔직할 수 있지만 상대에게 선택의 여지를 남기는 태도가 중요합니다."},
    {title:"관심과 부담의 차이",text:"연락의 횟수보다 상대가 편안하게 답할 수 있는 분위기가 중요합니다. 답장이 늦다고 재촉하기보다 서로의 생활 리듬을 존중하는 것이 관계를 오래 가게 합니다."},
    {title:"좋아하는 사람을 대하는 법",text:"상대를 바꾸려 하기보다 그 사람의 목표와 경계를 존중하세요. 배려는 희생을 강요하는 것이 아니라 서로가 안전하고 편안하게 표현할 수 있도록 돕는 태도입니다."}
  ],
  life:[
    {title:"시간관리의 시작",text:"해야 할 일을 모두 완벽하게 계획하기보다 오늘 반드시 끝낼 세 가지를 먼저 정하세요. 중요한 일을 앞에 배치하고, 남는 시간은 회복과 예상 밖의 일정에 남겨두는 편이 현실적입니다."},
    {title:"관계의 기준",text:"좋은 인간관계는 항상 즐거운 관계가 아니라 불편한 문제도 존중하며 말할 수 있는 관계입니다. 상대의 말뿐 아니라 반복되는 행동을 보고 신뢰의 정도를 판단하세요."},
    {title:"실패를 기록하는 법",text:"실패를 자기 가치에 대한 판정으로 보지 말고 과정에 대한 정보로 보세요. 무엇을 시도했고 어디서 막혔는지 적으면 다음 행동이 구체적으로 보이기 시작합니다."}
  ]
};
function renderClassroom(app){
  const mine=state.learnings[activeClassCategory]||[];
  app.innerHTML=`<main class="screen">${header("🏫 강의실")}
    <div class="tabs">
      <button class="tab ${activeClassCategory==="love"?"active":""}" onclick="setClassCategory('love')">사랑</button>
      <button class="tab ${activeClassCategory==="life"?"active":""}" onclick="setClassCategory('life')">인생</button>
    </div>
    <div class="card">
      <h3>나의 배움 추가</h3>
      <input id="learnTitle" class="input" placeholder="제목">
      <textarea id="learnContent" class="textarea" placeholder="배운 내용"></textarea>
      <button class="primary" onclick="addLearning()">책으로 저장</button>
    </div>
    <h3>나의 배움</h3><div class="book-grid">${mine.map(x=>`<button class="book" onclick="openLearning('${x.id}')"><strong>${escapeHtml(x.title)}</strong><p>${escapeHtml(x.content.slice(0,70))}</p></button>`).join("")||`<div class="card muted">아직 저장한 배움이 없습니다.</div>`}</div>
    <h3>기본 강의</h3><div class="book-grid">${lessons[activeClassCategory].map((x,i)=>`<button class="book" onclick="openLesson(${i})"><strong>${escapeHtml(x.title)}</strong><p>${escapeHtml(x.text.slice(0,70))}</p></button>`).join("")}</div>
  </main>`;
}
function setClassCategory(c){activeClassCategory=c;render()}
function addLearning(){
  const title=document.getElementById("learnTitle").value.trim(),content=document.getElementById("learnContent").value.trim();
  if(!title||!content)return toast("제목과 내용을 모두 입력해주세요.");
  state.learnings[activeClassCategory].push({id:crypto.randomUUID(),title,content,createdAt:new Date().toISOString()});
  saveState();render();
}
function openLearning(id){
  const x=state.learnings[activeClassCategory].find(v=>v.id===id);
  modal(`<h2>${escapeHtml(x.title)}</h2><p>${escapeHtml(x.content).replace(/
/g,"<br>")}</p><button class="danger" onclick="deleteLearning('${id}')">삭제</button>`);
}
function deleteLearning(id){state.learnings[activeClassCategory]=state.learnings[activeClassCategory].filter(v=>v.id!==id);saveState();closeModal();render()}
function openLesson(i){const x=lessons[activeClassCategory][i];modal(`<h2>${escapeHtml(x.title)}</h2><p>${escapeHtml(x.text)}</p>`)}

const routines = {
  back:[
    ["바벨로우","60kg","8~12회","3세트"],["시티드로우","45kg","8~12회","3세트"],["랫풀다운","50kg","8~12회","3세트"],
    ["덤벨컬","양쪽 12kg","12~15회","4세트"],["해머컬","양쪽 10kg","12~15회","4세트"],["바벨컬","30kg","12회","3세트"]
  ],
  push:[
    ["머신 체스트프레스","무리 없는 무게","8~12회","3세트"],["인클라인 덤벨프레스","무리 없는 무게","8~12회","3세트"],
    ["숄더프레스","무리 없는 무게","8~12회","3세트"],["사이드 레터럴레이즈","가벼운 무게","12~15회","3세트"],
    ["케이블 푸시다운","무리 없는 무게","10~15회","3세트"]
  ],
  legs:[
    ["스쿼트 또는 레그프레스","무리 없는 무게","8~12회","3세트"],["루마니안 데드리프트","무리 없는 무게","8~12회","3세트"],
    ["레그컬","무리 없는 무게","10~15회","3세트"],["카프레이즈","체중 또는 가벼운 무게","12~20회","3세트"],
    ["플랭크","체중","30~60초","3세트"]
  ]
};
function renderTraining(app){
  const d=todayKey(),run=state.runningLogs[d]||0;
  app.innerHTML=`<main class="screen">${header("🏋️ 수련장")}
    <div class="card">
      <h3>러닝 퀘스트</h3><p>오늘 누적 <strong>${run.toFixed(2)}km</strong></p>
      <input id="runKm" class="input" type="number" min="0" step="0.01" placeholder="테스트 버전: 오늘 러닝 거리 입력">
      <input id="runPhoto" class="input" type="file" accept="image/*">
      <p class="muted">현재 버전은 사진을 기기에 저장하지 않으며 거리만 수동 입력합니다. AI 판독은 서버 연동 버전에서 추가합니다.</p>
      <button class="primary" onclick="addRun()">오늘 기록에 추가</button>
    </div>
    <div class="card">
      <h3>헬스 퀘스트</h3>
      <div class="stack">
        <button class="secondary" onclick="openRoutine('back','등·이두')">등·이두</button>
        <button class="secondary" onclick="openRoutine('push','가슴·어깨·삼두')">가슴·어깨·삼두</button>
        <button class="secondary" onclick="openRoutine('legs','하체·복근')">하체·복근</button>
      </div>
      <p class="muted">통증이 있으면 중단하고, 표시된 무게는 본인 수준에 맞게 조정하세요.</p>
    </div>
  </main>`;
}
function addRun(){
  const km=Number(document.getElementById("runKm").value);
  if(!(km>0))return toast("러닝 거리를 입력해주세요.");
  const d=todayKey();state.runningLogs[d]=(state.runningLogs[d]||0)+km;saveState();checkDailyClear();render();
}
function openRoutine(key,title){
  const html=routines[key].map((r,i)=>`<label class="list-item"><input type="checkbox" class="routine-check"> <strong>${r[0]}</strong><p class="muted">${r[1]} · ${r[2]} · ${r[3]}</p></label>`).join("");
  modal(`<h2>${title}</h2><div class="list">${html}</div><button class="primary" onclick="completeRoutine('${title}')">모두 완료</button>`);
}
function completeRoutine(title){
  const checks=[...document.querySelectorAll(".routine-check")];
  if(!checks.every(x=>x.checked))return toast("모든 운동을 체크해주세요.");
  state.workoutLogs[todayKey()]={title,completedAt:new Date().toISOString()};
  saveState();closeModal();toast(`${title} 운동 완료!`);checkDailyClear();render();
}

render();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(console.error);
  });
}
