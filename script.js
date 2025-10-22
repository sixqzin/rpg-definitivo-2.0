// ============================================
// RPG SCHEDULER - MAIN SCRIPT
// ============================================

// Canvas Background Animation
const canvas = document.getElementById('bgCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

const stars = Array.from({length: 150}, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height,
  r: Math.random() * 2 + 0.5,
  vy: Math.random() * 0.5 + 0.2,
  opacity: Math.random() * 0.5 + 0.5
}));

function loop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  stars.forEach(s => {
    ctx.fillStyle = `rgba(168,85,247,${s.opacity * 0.3})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    s.y += s.vy;
    if (s.y > canvas.height) {
      s.y = -10;
      s.x = Math.random() * canvas.width;
    }
  });
  requestAnimationFrame(loop);
}
loop();

// ============================================
// DATA & STORAGE
// ============================================

const DATA = {
  users: [
    {user: 'host', pass: 'boladefogo123', role: 'admin', avatar: '', sessionsAttended: 0},
  ],
  campaigns: [],
  attendance: [],
  masterRequests: [],
  sessions: []
};

let currentUser = null;
let currentAttendanceData = null;
let currentEditCampaign = null;

// Exam questions
const EXAM_QUESTIONS = [
  {
    q: "O que significa RPG?",
    options: ["Role Playing Game", "Real Player Game", "Random Play Game", "Role Play Guild"],
    correct: 0
  },
  {
    q: "Qual é o papel principal do Mestre?",
    options: ["Jogar contra os players", "Narrar e arbitrar a história", "Vencer o jogo", "Criar personagens"],
    correct: 1
  },
  {
    q: "O que são dados de 20 faces (d20)?",
    options: ["Decoração", "Sistema de sorte/probabilidade", "Marcadores de tempo", "Moedas do jogo"],
    correct: 1
  },
  {
    q: "O que é mais importante em uma campanha?",
    options: ["Vencer combates", "Ter o personagem mais forte", "Diversão e narrativa colaborativa", "Acumular tesouros"],
    correct: 2
  }
];

// Storage functions
async function loadFromStorage() {
  try {
    const usersResult = await window.storage.get('rpg-users-v2');
    if (usersResult) DATA.users = JSON.parse(usersResult.value);
  } catch (e) {
    console.log('Primeira execução - users');
  }

  try {
    const campaignsResult = await window.storage.get('rpg-campaigns-v2');
    if (campaignsResult) DATA.campaigns = JSON.parse(campaignsResult.value);
  } catch (e) {
    console.log('Primeira execução - campaigns');
  }

  try {
    const attendanceResult = await window.storage.get('rpg-attendance-v2');
    if (attendanceResult) DATA.attendance = JSON.parse(attendanceResult.value);
  } catch (e) {
    console.log('Primeira execução - attendance');
  }

  try {
    const requestsResult = await window.storage.get('rpg-master-requests-v2');
    if (requestsResult) DATA.masterRequests = JSON.parse(requestsResult.value);
  } catch (e) {
    console.log('Primeira execução - master requests');
  }

  try {
    const sessionsResult = await window.storage.get('rpg-sessions-v2');
    if (sessionsResult) DATA.sessions = JSON.parse(sessionsResult.value);
  } catch (e) {
    console.log('Primeira execução - sessions');
  }
}

async function saveToStorage() {
  try {
    await window.storage.set('rpg-users-v2', JSON.stringify(DATA.users));
    await window.storage.set('rpg-campaigns-v2', JSON.stringify(DATA.campaigns));
    await window.storage.set('rpg-attendance-v2', JSON.stringify(DATA.attendance));
    await window.storage.set('rpg-master-requests-v2', JSON.stringify(DATA.masterRequests));
    await window.storage.set('rpg-sessions-v2', JSON.stringify(DATA.sessions));
  } catch (e) {
    console.error('Erro ao salvar:', e);
    showToast('Erro ao salvar dados', 'error');
  }
}

// ============================================
// TOAST NOTIFICATIONS
// ============================================

function showToast(message, type = 'info', title = '') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  const icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };

  toast.innerHTML = `
    <div class="toast-icon">${icons[type] || icons.info}</div>
    <div class="toast-content">
      ${title ? `<div class="toast-title">${title}</div>` : ''}
      <div class="toast-message">${message}</div>
    </div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getUserCampaigns(username) {
  return DATA.campaigns.filter(c => 
    c.status === 'approved' && 
    c.enrolled && 
    c.enrolled.includes(username)
  );
}

function getMasterTierInfo(tier) {
  const tiers = {
    'iniciante': { name: 'Iniciante', maxPlayers: 5, icon: '⚔️' },
    'experiente': { name: 'Experiente', maxPlayers: 7, icon: '🛡️' },
    'ancião': { name: 'Ancião', maxPlayers: 9, icon: '👑' }
  };
  return tiers[tier] || tiers['iniciante'];
}

function updateMasterTier(user) {
  const completed = user.campaignsCompleted || 0;
  if (completed >= 10) {
    user.tier = 'ancião';
  } else if (completed >= 5) {
    user.tier = 'experiente';
  } else {
    user.tier = 'iniciante';
  }
}

function canCreateCampaign(user) {
  const activeCampaigns = DATA.campaigns.filter(c => 
    c.master === user.user && 
    c.status === 'approved' && 
    !c.finished
  ).length;
  
  const tierInfo = getMasterTierInfo(user.tier);
  return activeCampaigns < 2;
}

function getMaxPlayersForMaster(username) {
  const user = DATA.users.find(u => u.user === username);
  if (!user || user.role !== 'master') return 5;
  const tierInfo = getMasterTierInfo(user.tier);
  return tierInfo.maxPlayers;
}

// ============================================
// SCREEN MANAGEMENT
// ============================================

function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');
}

function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(viewId).classList.add('active');
  
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  if (viewId === 'playerView') document.getElementById('navPlayer').classList.add('active');
  if (viewId === 'masterView') document.getElementById('navMaster').classList.add('active');
  if (viewId === 'adminView') document.getElementById('navAdmin').classList.add('active');
  if (viewId === 'masterRequestView') document.getElementById('navMasterRequest').classList.add('active');
}

// ============================================
// AUTH FUNCTIONS
// ============================================

async function login(username, password, isDemo = false) {
  // removido o modo demo


  const user = DATA.users.find(u => u.user === username && u.pass === password);
  if (!user) {
    showToast('Usuário ou senha inválidos', 'error', 'Erro de Login');
    return;
  }

  currentUser = user;
  showToast(`Bem-vindo, ${username}!`, 'success', 'Login realizado');
  initDashboard();
}

async function register(username, password, avatarFile) {
  if (DATA.users.find(u => u.user === username)) {
    showToast('Usuário já existe', 'error', 'Erro de Registro');
    return;
  }

  let avatarUrl = '';
if (avatarFile) {
  avatarUrl = await fileToDataURL(avatarFile);
} else {
  avatarUrl = 'Catsshhshshshs.jpg'; // avatar padrão
}


  const newUser = {
    user: username,
    pass: password,
    role: 'player',
    avatar: avatarUrl,
    sessionsAttended: 0
  };

  DATA.users.push(newUser);
  await saveToStorage();
  
  showToast('Conta criada com sucesso!', 'success', 'Registro Completo');
  showScreen('loginScreen');
}

function fileToDataURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}

async function logout() {
  currentUser = null;
  showScreen('loginScreen');
  showToast('Você saiu da conta', 'info', 'Até logo!');
}

// ============================================
// DASHBOARD INIT
// ============================================

function initDashboard() {
  showScreen('dashboard');
  
  // Update profile
  document.getElementById('welcomeUser').textContent = currentUser.user;
  document.getElementById('userAvatar').src = currentUser.avatar || 'Catsshhshshshs.jpg';

  // Update role badge
  const roleBadge = document.getElementById('roleBadge');
  const roleNames = {
    'player': '🎮 Jogador',
    'master': '🧙 Mestre',
    'admin': '👑 Admin'
  };
  roleBadge.textContent = roleNames[currentUser.role] || '🎮 Jogador';
  
  // Show master tier if applicable
  if (currentUser.role === 'master') {
    const tierInfo = getMasterTierInfo(currentUser.tier);
    const tierBadge = document.getElementById('masterTier');
    tierBadge.textContent = `${tierInfo.icon} ${tierInfo.name}`;
    tierBadge.style.display = 'block';
  }
  
  // Show/hide nav buttons based on role
  document.getElementById('navMaster').style.display = 
    (currentUser.role === 'master' || currentUser.role === 'admin') ? 'block' : 'none';
  document.getElementById('navAdmin').style.display = 
    currentUser.role === 'admin' ? 'block' : 'none';
  
  // Show master request button only for players
  const masterReqBtn = document.getElementById('navMasterRequest');
  if (currentUser.role === 'player') {
    masterReqBtn.style.display = 'block';
  } else {
    masterReqBtn.style.display = 'none';
  }
  
  // Initialize time slots
  initTimeSlots();
  
  // Load views
  loadPlayerView();
  loadMasterView();
  loadAdminView();
  loadMasterRequestView();
  
  // Default to player view
  showView('playerView');
}

// ============================================
// TIME SLOTS INITIALIZATION
// ============================================

function initTimeSlots() {
  const timeGrid = document.getElementById('timeGrid');
  timeGrid.innerHTML = '';
  
  const slots = [
    'Seg 09:25', 'Seg 12:00', 'Seg 14:45',
    'Ter 09:25', 'Ter 12:00', 'Ter 14:45',
    'Qua 09:25', 'Qua 12:00', 'Qua 14:45',
    'Qui 09:25', 'Qui 12:00', 'Qui 14:45',
    'Sex 09:25', 'Sex 12:00', 'Sex 14:45'
  ];

  
  slots.forEach(slot => {
    const btn = document.createElement('button');
    btn.className = 'time-btn';
    btn.textContent = slot;
    btn.type = 'button';
    btn.onclick = () => toggleTimeSlot(btn);
    timeGrid.appendChild(btn);
  });
}

let selectedTimeSlots = [];

function toggleTimeSlot(btn) {
  const slot = btn.textContent;
  const index = selectedTimeSlots.indexOf(slot);
  
  if (index >= 0) {
    selectedTimeSlots.splice(index, 1);
    btn.classList.remove('selected');
  } else {
    if (selectedTimeSlots.length >= 2) {
      showToast('Máximo de 2 horários', 'warning');
      return;
    }
    selectedTimeSlots.push(slot);
    btn.classList.add('selected');
  }
}

// ============================================
// SESSIONS MANAGEMENT
// ============================================

let sessionCount = 0;

function addSessionInput() {
  sessionCount++;
  const container = document.getElementById('sessionsContainer');
  const div = document.createElement('div');
  div.className = 'session-item';
  div.innerHTML = `
    <input type="datetime-local" id="session${sessionCount}" placeholder="Data e hora da sessão">
    <button type="button" class="btn danger" onclick="this.parentElement.remove()">🗑️</button>
  `;
  container.appendChild(div);
}

function getSessionsFromForm() {
  const sessions = [];
  document.querySelectorAll('#sessionsContainer input[type="datetime-local"]').forEach(input => {
    if (input.value) {
      sessions.push(new Date(input.value).toISOString());
    }
  });
  return sessions;
}

// ============================================
// PLAYER VIEW
// ============================================

function loadPlayerView() {
  loadActiveCampaigns();
  loadMyEnrollments();
  loadAttendanceConfirmations();
  
  // Update campaign count
  const userCampaigns = getUserCampaigns(currentUser.user);
  document.getElementById('playerCampaignCount').textContent = `${userCampaigns.length}/2`;
  
  // Setup filters
  setupCampaignFilters();
}

function setupCampaignFilters() {
  const searchInput = document.getElementById('searchCampaigns');
  const categoryFilter = document.getElementById('filterCategory');
  const systemFilter = document.getElementById('filterSystem');
  
  // Populate category filter
  const categories = new Set();
  DATA.campaigns.forEach(c => {
    if (c.categories) c.categories.forEach(cat => categories.add(cat));
  });
  categoryFilter.innerHTML = '<option value="">Todas Categorias</option>';
  categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    categoryFilter.appendChild(opt);
  });
  
  // Populate system filter
  const systems = new Set();
  DATA.campaigns.forEach(c => {
    if (c.system) systems.add(c.system);
  });
  systemFilter.innerHTML = '<option value="">Todos Sistemas</option>';
  systems.forEach(sys => {
    const opt = document.createElement('option');
    opt.value = sys;
    opt.textContent = sys;
    systemFilter.appendChild(opt);
  });
  
  // Add filter listeners
  const applyFilters = () => loadActiveCampaigns();
  searchInput.addEventListener('input', applyFilters);
  categoryFilter.addEventListener('change', applyFilters);
  systemFilter.addEventListener('change', applyFilters);
}

function loadActiveCampaigns() {
  const list = document.getElementById('activeList');
  const userCampaigns = getUserCampaigns(currentUser.user);
  
  // Get filter values
  const search = document.getElementById('searchCampaigns').value.toLowerCase();
  const category = document.getElementById('filterCategory').value;
  const system = document.getElementById('filterSystem').value;
  
  // Filter campaigns
  let campaigns = DATA.campaigns.filter(c => 
    c.status === 'approved' && 
    !c.finished &&
    c.master !== currentUser.user && // Mestre não vê suas próprias campanhas aqui
    (!c.enrolled || !c.enrolled.includes(currentUser.user)) // Não mostrar campanhas já inscritas
  );
  
  // Apply filters
  if (search) {
    campaigns = campaigns.filter(c => 
      c.name.toLowerCase().includes(search) ||
      (c.desc && c.desc.toLowerCase().includes(search))
    );
  }
  
  if (category) {
    campaigns = campaigns.filter(c => 
      c.categories && c.categories.includes(category)
    );
  }
  
  if (system) {
    campaigns = campaigns.filter(c => c.system === system);
  }
  
  if (campaigns.length === 0) {
    list.innerHTML = '<div class="empty-state">📭 Nenhuma campanha disponível</div>';
    return;
  }
  
  list.innerHTML = '';
  campaigns.forEach(campaign => {
    const card = createCampaignCard(campaign);
    
    const maxPlayers = getMaxPlayersForMaster(campaign.master);
    const enrolled = campaign.enrolled ? campaign.enrolled.length : 0;
    const canEnroll = userCampaigns.length < 2 && enrolled < maxPlayers;
    
    if (canEnroll) {
      const btnEnroll = document.createElement('button');
      btnEnroll.className = 'btn success';
      btnEnroll.textContent = '✅ Participar';
      btnEnroll.onclick = () => enrollInCampaign(campaign.id);
      card.querySelector('.actions').appendChild(btnEnroll);
    } else {
      const reason = userCampaigns.length >= 2 ? 'Limite atingido' : 'Campanha cheia';
      const span = document.createElement('span');
      span.className = 'muted small';
      span.textContent = reason;
      card.querySelector('.actions').appendChild(span);
    }
    
    list.appendChild(card);
  });
}

function loadMyEnrollments() {
  const list = document.getElementById('myEnrollments');
  const campaigns = getUserCampaigns(currentUser.user);
  
  if (campaigns.length === 0) {
    list.innerHTML = '<div class="empty-state">📭 Você não está em nenhuma campanha</div>';
    return;
  }
  
  list.innerHTML = '';
  campaigns.forEach(campaign => {
    const card = createCampaignCard(campaign);
    
    const btnLeave = document.createElement('button');
    btnLeave.className = 'btn danger';
    btnLeave.textContent = '🚪 Sair';
    btnLeave.onclick = () => leaveCampaign(campaign.id);
    card.querySelector('.actions').appendChild(btnLeave);
    
    list.appendChild(card);
  });
}

function loadAttendanceConfirmations() {
  const list = document.getElementById('attendanceList');
  const userCampaigns = getUserCampaigns(currentUser.user);
  
  // Get all sessions from user campaigns that need confirmation
  const pendingSessions = [];
  
  userCampaigns.forEach(campaign => {
    if (campaign.sessions && campaign.sessions.length > 0) {
      campaign.sessions.forEach(sessionDate => {
        const sessionTime = new Date(sessionDate);
        const now = new Date();
        
        // Only show upcoming sessions
        if (sessionTime > now) {
          const attendance = DATA.attendance.find(a => 
            a.campaign === campaign.id &&
            a.user === currentUser.user &&
            a.session === sessionDate
          );
          
          pendingSessions.push({
            campaign,
            sessionDate,
            attendance
          });
        }
      });
    }
  });
  
  if (pendingSessions.length === 0) {
    list.innerHTML = '<div class="empty-state">📭 Nenhuma sessão pendente de confirmação</div>';
    return;
  }
  
  list.innerHTML = '';
  pendingSessions.forEach(({campaign, sessionDate, attendance}) => {
    const card = document.createElement('div');
    card.className = 'card attendance-card';
    
    const sessionTime = new Date(sessionDate);
    const formattedDate = sessionTime.toLocaleString('pt-BR');
    
    let statusBadge = '';
    let statusClass = 'pending';
    let statusText = '⏳ Pendente';
    
    if (attendance) {
      if (attendance.status === 'confirmed') {
        statusClass = 'confirmed';
        statusText = '✅ Confirmado';
      } else if (attendance.status === 'absent') {
        statusClass = 'absent';
        statusText = '❌ Ausente';
      }
    }
    
    statusBadge = `<div class="status-badge ${statusClass}">${statusText}</div>`;
    
    card.innerHTML = `
      <div class="card-header">
        <div class="title">${campaign.name}</div>
        <div class="meta">Mestre: ${campaign.master}</div>
      </div>
      <div class="card-body">
        <p class="muted small">📅 ${formattedDate}</p>
        ${statusBadge}
        ${attendance && attendance.reason ? `<div class="reason-box">💬 ${attendance.reason}</div>` : ''}
      </div>
      <div class="card-footer">
        <div class="actions"></div>
      </div>
    `;
    
    if (!attendance || attendance.status === 'pending') {
      const btnConfirm = document.createElement('button');
      btnConfirm.className = 'btn primary';
      btnConfirm.textContent = '📝 Confirmar';
      btnConfirm.onclick = () => openAttendanceModal(campaign, sessionDate);
      card.querySelector('.actions').appendChild(btnConfirm);
    }
    
    list.appendChild(card);
  });
}

function createCampaignCard(campaign) {
  const template = document.getElementById('cardTemplate');
  const card = template.content.cloneNode(true).querySelector('.campaign-card');
  
  card.querySelector('.title').textContent = campaign.name;
  card.querySelector('.meta').textContent = `Mestre: ${campaign.master} • Sistema: ${campaign.system || 'N/A'}`;
  card.querySelector('.desc').textContent = campaign.desc || 'Sem descrição';
  
  const chipsRow = card.querySelector('.chips-row');
  if (campaign.categories && campaign.categories.length > 0) {
    campaign.categories.forEach(cat => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = cat;
      chipsRow.appendChild(chip);
    });
  }
  
  if (campaign.schedule && campaign.schedule.length > 0) {
    campaign.schedule.forEach(time => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = `⏰ ${time}`;
      chipsRow.appendChild(chip);
    });
  }
  
  const enrolled = campaign.enrolled ? campaign.enrolled.length : 0;
  const maxPlayers = getMaxPlayersForMaster(campaign.master);
  card.querySelector('.left').textContent = `👥 ${enrolled}/${maxPlayers} jogadores`;
  
  return card;
}

async function enrollInCampaign(campaignId) {
  const campaign = DATA.campaigns.find(c => c.id === campaignId);
  if (!campaign) return;
  
  const maxPlayers = getMaxPlayersForMaster(campaign.master);
  const enrolled = campaign.enrolled ? campaign.enrolled.length : 0;
  
  if (enrolled >= maxPlayers) {
    showToast('Campanha cheia!', 'error');
    return;
  }
  
  const userCampaigns = getUserCampaigns(currentUser.user);
  if (userCampaigns.length >= 2) {
    showToast('Você já está em 2 campanhas', 'warning');
    return;
  }
  
  if (!campaign.enrolled) campaign.enrolled = [];
  campaign.enrolled.push(currentUser.user);
  
  // Create attendance records for all sessions
  if (campaign.sessions) {
    campaign.sessions.forEach(sessionDate => {
      DATA.attendance.push({
        id: generateId(),
        campaign: campaign.id,
        user: currentUser.user,
        session: sessionDate,
        status: 'pending',
        reason: ''
      });
    });
  }
  
  await saveToStorage();
  showToast('Inscrição realizada!', 'success');
  loadPlayerView();
}

async function leaveCampaign(campaignId) {
  const campaign = DATA.campaigns.find(c => c.id === campaignId);
  if (!campaign) return;
  
  if (!confirm('Deseja realmente sair desta campanha?')) return;
  
  campaign.enrolled = campaign.enrolled.filter(u => u !== currentUser.user);
  
  // Remove attendance records
  DATA.attendance = DATA.attendance.filter(a => 
    !(a.campaign === campaignId && a.user === currentUser.user)
  );
  
  await saveToStorage();
  showToast('Você saiu da campanha', 'info');
  loadPlayerView();
}

// ============================================
// ATTENDANCE MODAL
// ============================================

function openAttendanceModal(campaign, sessionDate) {
  currentAttendanceData = { campaign, sessionDate };
  
  const modal = document.getElementById('attendanceModal');
  document.getElementById('modalTitle').textContent = '📅 Confirmar Presença';
  document.getElementById('modalCampaign').textContent = campaign.name;
  
  const sessionTime = new Date(sessionDate);
  document.getElementById('modalSession').textContent = sessionTime.toLocaleString('pt-BR');
  
  document.getElementById('reasonSection').style.display = 'none';
  document.getElementById('btnSubmitAttendance').style.display = 'none';
  
  modal.classList.add('active');
}

function closeAttendanceModal() {
  document.getElementById('attendanceModal').classList.remove('active');
  currentAttendanceData = null;
}

async function confirmPresence() {
  if (!currentAttendanceData) return;
  
  const { campaign, sessionDate } = currentAttendanceData;
  
  let attendance = DATA.attendance.find(a => 
    a.campaign === campaign.id &&
    a.user === currentUser.user &&
    a.session === sessionDate
  );
  
  if (!attendance) {
    attendance = {
      id: generateId(),
      campaign: campaign.id,
      user: currentUser.user,
      session: sessionDate,
      status: 'pending',
      reason: ''
    };
    DATA.attendance.push(attendance);
  }
  
  attendance.status = 'confirmed';
  attendance.reason = '';
  
  // Increment sessions attended
  currentUser.sessionsAttended = (currentUser.sessionsAttended || 0) + 1;
  
  await saveToStorage();
  showToast('Presença confirmada!', 'success');
  closeAttendanceModal();
  loadPlayerView();
  loadMasterRequestView(); // Update requirements
}

async function confirmAbsence() {
  if (!currentAttendanceData) return;
  
  const reason = document.getElementById('absenceReason').value.trim();
  if (!reason) {
    showToast('Por favor, informe o motivo', 'warning');
    return;
  }
  
  const { campaign, sessionDate } = currentAttendanceData;
  
  let attendance = DATA.attendance.find(a => 
    a.campaign === campaign.id &&
    a.user === currentUser.user &&
    a.session === sessionDate
  );
  
  if (!attendance) {
    attendance = {
      id: generateId(),
      campaign: campaign.id,
      user: currentUser.user,
      session: sessionDate,
      status: 'pending',
      reason: ''
    };
    DATA.attendance.push(attendance);
  }
  
  attendance.status = 'absent';
  attendance.reason = reason;
  
  await saveToStorage();
  showToast('Ausência registrada', 'info');
  closeAttendanceModal();
  loadPlayerView();
}

// ============================================
// MASTER VIEW
// ============================================

function loadMasterView() {
  if (currentUser.role !== 'master' && currentUser.role !== 'admin') return;
  
  loadMasterCampaigns();
  updateMasterLimits();
}

function updateMasterLimits() {
  const activeCampaigns = DATA.campaigns.filter(c => 
    c.master === currentUser.user && 
    c.status === 'approved' && 
    !c.finished
  ).length;
  
  document.getElementById('masterCampaignCount').textContent = `${activeCampaigns}/2`;
  
  if (currentUser.role === 'master') {
    const tierInfo = getMasterTierInfo(currentUser.tier);
    document.getElementById('masterTierInfo').textContent = 
      `${tierInfo.icon} ${tierInfo.name} • Máx ${tierInfo.maxPlayers} jogadores`;
  }
}

function loadMasterCampaigns() {
  const list = document.getElementById('masterList');
  const campaigns = DATA.campaigns.filter(c => 
    c.master === currentUser.user
  );
  
  if (campaigns.length === 0) {
    list.innerHTML = '<div class="empty-state">📭 Você ainda não criou campanhas</div>';
    return;
  }
  
  list.innerHTML = '';
  campaigns.forEach(campaign => {
    const card = createCampaignCard(campaign);
    
    // Add status badge
    const statusBadges = {
      'pending': '⏳ Pendente',
      'approved': '✅ Aprovada',
      'rejected': '❌ Rejeitada'
    };
    
    const statusBadge = document.createElement('div');
    statusBadge.className = 'chip';
    statusBadge.textContent = statusBadges[campaign.status] || campaign.status;
    card.querySelector('.chips-row').appendChild(statusBadge);
    
    if (campaign.finished) {
      const finishedBadge = document.createElement('div');
      finishedBadge.className = 'chip';
      finishedBadge.textContent = '🏁 Finalizada';
      card.querySelector('.chips-row').appendChild(finishedBadge);
    }
    
    const actions = card.querySelector('.actions');
    
    if (campaign.status === 'approved' && !campaign.finished) {
      const btnEdit = document.createElement('button');
      btnEdit.className = 'btn ghost';
      btnEdit.textContent = '✏️ Editar';
      btnEdit.onclick = () => openEditModal(campaign);
      actions.appendChild(btnEdit);
      
      const btnManage = document.createElement('button');
      btnManage.className = 'btn primary';
      btnManage.textContent = '👥 Gerenciar';
      btnManage.onclick = () => manageCampaignPlayers(campaign);
      actions.appendChild(btnManage);
    }
    
    if (campaign.status === 'pending') {
      const span = document.createElement('span');
      span.className = 'muted small';
      span.textContent = 'Aguardando aprovação';
      actions.appendChild(span);
    }
    
    list.appendChild(card);
  });
}
async function createCampaign(e) {
  e.preventDefault();

  if (!canCreateCampaign(currentUser)) {
    showToast('Você já atingiu o limite de campanhas ativas', 'warning');
    return;
  }

  const name = document.getElementById('campName').value.trim();
  const system = document.getElementById('campSystem').value.trim();
  const desc = document.getElementById('campDesc').value.trim();

  if (!name) {
    showToast('Nome da campanha é obrigatório', 'error');
    return;
  }

  // Coletar categorias
  const categories = [];
  document.querySelectorAll('.catChk:checked').forEach(chk => categories.push(chk.value));
  document.querySelectorAll('#catChips .chip').forEach(chip => {
    categories.push(chip.textContent.replace('×', '').trim());
  });

  if (categories.length === 0) {
    showToast('Selecione pelo menos uma categoria', 'warning');
    return;
  }

  if (selectedTimeSlots.length === 0) {
    showToast('Selecione pelo menos um horário', 'warning');
    return;
  }

  // Agora não exige sessões
  const sessions = [];

  // Loader no botão
  const btnCreate = document.getElementById('btnCreate');
  btnCreate.disabled = true;
  btnCreate.querySelector('.btn-text').style.display = 'none';
  btnCreate.querySelector('.btn-loader').style.display = 'inline';

  const campaign = {
    id: generateId(),
    name,
    system,
    desc,
    master: currentUser.user,
    categories,
    schedule: [...selectedTimeSlots],
    sessions,
    status: 'pending',
    enrolled: [],
    createdAt: new Date().toISOString(),
    finished: false
  };

  DATA.campaigns.push(campaign);
  await saveToStorage();

  btnCreate.disabled = false;
  btnCreate.querySelector('.btn-text').style.display = 'inline';
  btnCreate.querySelector('.btn-loader').style.display = 'none';

  showToast('Campanha criada! Aguardando aprovação do admin.', 'success');
  clearCampaignForm();
  loadMasterView();
  loadAdminView();
}

function clearCampaignForm() {
  document.getElementById('formCreate').reset();
  document.querySelectorAll('.catChk').forEach(chk => chk.checked = false);
  document.getElementById('catChips').innerHTML = '';
  document.querySelectorAll('.time-btn').forEach(btn => btn.classList.remove('selected'));
  selectedTimeSlots = [];
  document.getElementById('sessionsContainer').innerHTML = '';
  sessionCount = 0;
}

function openEditModal(campaign) {
  currentEditCampaign = campaign;
  
  document.getElementById('editName').value = campaign.name;
  document.getElementById('editSystem').value = campaign.system || '';
  document.getElementById('editDesc').value = campaign.desc || '';
  
  document.getElementById('editModal').classList.add('active');
}

function closeEditModal() {
  document.getElementById('editModal').classList.remove('active');
  currentEditCampaign = null;
}

async function saveCampaignEdit() {
  if (!currentEditCampaign) return;
  
  const name = document.getElementById('editName').value.trim();
  const system = document.getElementById('editSystem').value.trim();
  const desc = document.getElementById('editDesc').value.trim();
  
  if (!name) {
    showToast('Nome é obrigatório', 'error');
    return;
  }
  
  const btnSave = document.getElementById('btnSaveEdit');
  btnSave.disabled = true;
  btnSave.querySelector('.btn-text').style.display = 'none';
  btnSave.querySelector('.btn-loader').style.display = 'inline';
  
  currentEditCampaign.name = name;
  currentEditCampaign.system = system;
  currentEditCampaign.desc = desc;
  
  await saveToStorage();
  
  btnSave.disabled = false;
  btnSave.querySelector('.btn-text').style.display = 'inline';
  btnSave.querySelector('.btn-loader').style.display = 'none';
  
  showToast('Campanha atualizada!', 'success');
  closeEditModal();
  loadMasterView();
  loadPlayerView();
}

async function finishCampaign() {
  if (!currentEditCampaign) return;
  
  if (!confirm('Deseja realmente finalizar esta campanha? Esta ação não pode ser desfeita.')) {
    return;
  }
  
  currentEditCampaign.finished = true;
  currentEditCampaign.finishedAt = new Date().toISOString();
  
  // Update master's completed campaigns
  currentUser.campaignsCompleted = (currentUser.campaignsCompleted || 0) + 1;
  updateMasterTier(currentUser);
  
  await saveToStorage();
  showToast('Campanha finalizada! Parabéns! 🎉', 'success');
  closeEditModal();
  loadMasterView();
  initDashboard(); // Refresh tier info
}

function manageCampaignPlayers(campaign) {
  const enrolled = campaign.enrolled || [];
  const maxPlayers = getMaxPlayersForMaster(campaign.master);
  
  let playersList = enrolled.map(username => {
    const user = DATA.users.find(u => u.user === username);
    return `• ${username} ${user?.avatar ? '📸' : ''}`;
  }).join('\n');
  
  if (enrolled.length === 0) {
    playersList = 'Nenhum jogador inscrito ainda';
  }
  
  alert(`👥 Jogadores (${enrolled.length}/${maxPlayers}):\n\n${playersList}`);
}

// ============================================
// CATEGORY CHIPS
// ============================================

let customCategories = [];

document.getElementById('catFree')?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const input = e.target;
    const value = input.value.trim();
    
    if (value) {
      const totalCats = document.querySelectorAll('.catChk:checked').length + 
                       customCategories.length;
      
      if (totalCats >= 3) {
        showToast('Máximo de 3 categorias', 'warning');
        return;
      }
      
      customCategories.push(value);
      addCategoryChip(value);
      input.value = '';
    }
  }
});

function addCategoryChip(text) {
  const container = document.getElementById('catChips');
  const chip = document.createElement('span');
  chip.className = 'chip removable';
  chip.textContent = text;
  chip.onclick = () => {
    customCategories = customCategories.filter(c => c !== text);
    chip.remove();
  };
  container.appendChild(chip);
}

// Limit predefined categories
document.querySelectorAll('.catChk').forEach(chk => {
  chk.addEventListener('change', () => {
    const checked = document.querySelectorAll('.catChk:checked').length;
    const total = checked + customCategories.length;
    
    if (total > 3) {
      chk.checked = false;
      showToast('Máximo de 3 categorias', 'warning');
    }
  });
});

// ============================================
// ADMIN VIEW
// ============================================

function loadAdminView() {
  if (currentUser.role !== 'admin') return;
  
  updateAdminStats();
  loadPendingApprovals();
  loadMasterRequests();
  loadUsersList();
  loadCampaignPlayersList();
}

function updateAdminStats() {
  document.getElementById('statUsers').textContent = DATA.users.length;
  document.getElementById('statCampaigns').textContent = DATA.campaigns.length;
  
  const pending = DATA.campaigns.filter(c => c.status === 'pending').length;
  document.getElementById('statPending').textContent = pending;
  
  const active = DATA.campaigns.filter(c => 
    c.status === 'approved' && !c.finished
  ).length;
  document.getElementById('statActive').textContent = active;
}

function loadPendingApprovals() {
  const list = document.getElementById('pendingList');
  const pending = DATA.campaigns.filter(c => c.status === 'pending');
  
  if (pending.length === 0) {
    list.innerHTML = '<div class="empty-state">✅ Nenhuma campanha pendente</div>';
    return;
  }
  
  list.innerHTML = '';
  pending.forEach(campaign => {
    const card = createCampaignCard(campaign);
    
    const actions = card.querySelector('.actions');
    
    const btnApprove = document.createElement('button');
    btnApprove.className = 'btn success';
    btnApprove.textContent = '✅ Aprovar';
    btnApprove.onclick = () => approveCampaign(campaign.id);
    actions.appendChild(btnApprove);
    
    const btnReject = document.createElement('button');
    btnReject.className = 'btn danger';
    btnReject.textContent = '❌ Rejeitar';
    btnReject.onclick = () => rejectCampaign(campaign.id);
    actions.appendChild(btnReject);
    
    list.appendChild(card);
  });
}

async function approveCampaign(campaignId) {
  const campaign = DATA.campaigns.find(c => c.id === campaignId);
  if (!campaign) return;
  
  campaign.status = 'approved';
  await saveToStorage();
  
  showToast('Campanha aprovada!', 'success');
  loadAdminView();
  loadPlayerView();
}

async function rejectCampaign(campaignId) {
  const campaign = DATA.campaigns.find(c => c.id === campaignId);
  if (!campaign) return;
  
  if (!confirm('Deseja realmente rejeitar esta campanha?')) return;
  
  campaign.status = 'rejected';
  await saveToStorage();
  
  showToast('Campanha rejeitada', 'info');
  loadAdminView();
}

function loadMasterRequests() {
  const list = document.getElementById('masterRequestsList');
  const requests = DATA.masterRequests.filter(r => r.status === 'pending');
  
  if (requests.length === 0) {
    list.innerHTML = '<div class="empty-state">✅ Nenhuma requisição pendente</div>';
    return;
  }
  
  list.innerHTML = '';
  requests.forEach(request => {
    const card = document.createElement('div');
    card.className = 'card user-card';
    
    const user = DATA.users.find(u => u.user === request.user);
    
    card.innerHTML = `
      <div class="left">
        <img src="${user?.avatar || 'https://via.placeholder.com/48'}" class="avatar-sm" alt="avatar">
        <div>
          <div style="font-weight:700;">${request.user}</div>
          <div class="muted small">Sessões: ${user?.sessionsAttended || 0}</div>
          <div class="muted small">Provas: ${request.exam1Passed ? '✅' : '❌'} | ${request.exam2Passed ? '✅' : '❌'}</div>
        </div>
      </div>
      <div class="actions"></div>
    `;
    
    const actions = card.querySelector('.actions');
    
    const btnView = document.createElement('button');
    btnView.className = 'btn ghost';
    btnView.textContent = '👁️ Ver Detalhes';
    btnView.onclick = () => viewMasterRequestDetails(request);
    actions.appendChild(btnView);
    
    if (request.exam1Passed && request.exam2Passed) {
      const btnApprove = document.createElement('button');
      btnApprove.className = 'btn success';
      btnApprove.textContent = '✅ Aprovar';
      btnApprove.onclick = () => approveMasterRequest(request.id);
      actions.appendChild(btnApprove);
      
      const btnReject = document.createElement('button');
      btnReject.className = 'btn danger';
      btnReject.textContent = '❌ Rejeitar';
      btnReject.onclick = () => rejectMasterRequest(request.id);
      actions.appendChild(btnReject);
    }
    
    list.appendChild(card);
  });
}

function viewMasterRequestDetails(request) {
  const user = DATA.users.find(u => u.user === request.user);
  
  let details = `👤 Usuário: ${request.user}\n`;
  details += `📊 Sessões Participadas: ${user?.sessionsAttended || 0}/3\n\n`;
  details += `📝 Prova 1 (Conhecimento): ${request.exam1Passed ? '✅ Aprovado' : '❌ Não aprovado'}\n`;
  details += `   Pontuação: ${request.exam1Score || 0}/4\n\n`;
  details += `📝 Prova 2 (Narrativa): ${request.exam2Passed ? '✅ Aprovado' : '❌ Não aprovado'}\n`;
  if (request.exam2Text) {
    details += `   Texto: "${request.exam2Text}"\n`;
  }
  
  alert(details);
}

async function approveMasterRequest(requestId) {
  const request = DATA.masterRequests.find(r => r.id === requestId);
  if (!request) return;
  
  const user = DATA.users.find(u => u.user === request.user);
  if (!user) return;
  
  user.role = 'master';
  user.tier = 'iniciante';
  user.campaignsCompleted = 0;
  
  request.status = 'approved';
  
  await saveToStorage();
  showToast(`${request.user} agora é um Mestre!`, 'success');
  loadAdminView();
}

async function rejectMasterRequest(requestId) {
  const request = DATA.masterRequests.find(r => r.id === requestId);
  if (!request) return;
  
  if (!confirm('Deseja realmente rejeitar esta requisição?')) return;
  
  request.status = 'rejected';
  
  await saveToStorage();
  showToast('Requisição rejeitada', 'info');
  loadAdminView();
}

function loadUsersList() {
  const list = document.getElementById('usersList');
  const searchInput = document.getElementById('searchUsers');
  
  const search = searchInput.value.toLowerCase();
  let users = DATA.users;
  
  if (search) {
    users = users.filter(u => u.user.toLowerCase().includes(search));
  }
  
  list.innerHTML = '';
  users.forEach(user => {
    const card = document.createElement('div');
    card.className = 'card user-card';
    
    const roleNames = {
      'player': '🎮 Jogador',
      'master': '🧙 Mestre',
      'admin': '👑 Admin'
    };
    
    let tierInfo = '';
    if (user.role === 'master') {
      const tier = getMasterTierInfo(user.tier);
      tierInfo = `<div class="muted small">${tier.icon} ${tier.name} • ${user.campaignsCompleted || 0} campanhas</div>`;
    }
    
    card.innerHTML = `
      <div class="left">
        <img src="${user.avatar || 'https://via.placeholder.com/48'}" class="avatar-sm" alt="avatar">
        <div>
          <div style="font-weight:700;">${user.user}</div>
          <div class="muted small">${roleNames[user.role]}</div>
          ${tierInfo}
        </div>
      </div>
      <div class="actions"></div>
    `;
    
    const actions = card.querySelector('.actions');
    
    if (user.user !== currentUser.user) {
      if (user.role === 'player') {
        const btnPromoteMaster = document.createElement('button');
        btnPromoteMaster.className = 'btn ghost';
        btnPromoteMaster.textContent = '🧙 → Mestre';
        btnPromoteMaster.onclick = () => promoteToMaster(user.user);
        actions.appendChild(btnPromoteMaster);
        
        const btnPromoteAdmin = document.createElement('button');
        btnPromoteAdmin.className = 'btn ghost';
        btnPromoteAdmin.textContent = '👑 → Admin';
        btnPromoteAdmin.onclick = () => promoteToAdmin(user.user);
        actions.appendChild(btnPromoteAdmin);
      } else if (user.role === 'master') {
        const btnPromoteAdmin = document.createElement('button');
        btnPromoteAdmin.className = 'btn ghost';
        btnPromoteAdmin.textContent = '👑 → Admin';
        btnPromoteAdmin.onclick = () => promoteToAdmin(user.user);
        actions.appendChild(btnPromoteAdmin);
        
        const btnDemote = document.createElement('button');
        btnDemote.className = 'btn ghost';
        btnDemote.textContent = '🎮 → Jogador';
        btnDemote.onclick = () => demoteToPlayer(user.user);
        actions.appendChild(btnDemote);
      } else if (user.role === 'admin') {
        const btnDemote = document.createElement('button');
        btnDemote.className = 'btn ghost';
        btnDemote.textContent = '⬇️ Rebaixar';
        btnDemote.onclick = () => demoteToPlayer(user.user);
        actions.appendChild(btnDemote);
      }
    }
    
    list.appendChild(card);
  });
  
  // Add search listener if not already added
  if (!searchInput.dataset.listenerAdded) {
    searchInput.addEventListener('input', loadUsersList);
    searchInput.dataset.listenerAdded = 'true';
  }
}

async function promoteToMaster(username) {
  const user = DATA.users.find(u => u.user === username);
  if (!user) return;
  
  if (!confirm(`Promover ${username} para Mestre?`)) return;
  
  user.role = 'master';
  user.tier = 'iniciante';
  user.campaignsCompleted = 0;
  
  await saveToStorage();
  showToast(`${username} agora é um Mestre!`, 'success');
  loadUsersList();
}

async function promoteToAdmin(username) {
  const user = DATA.users.find(u => u.user === username);
  if (!user) return;
  
  if (!confirm(`Promover ${username} para Admin?`)) return;
  
  user.role = 'admin';
  
  await saveToStorage();
  showToast(`${username} agora é um Admin!`, 'success');
  loadUsersList();
}

async function demoteToPlayer(username) {
  const user = DATA.users.find(u => u.user === username);
  if (!user) return;
  
  if (!confirm(`Rebaixar ${username} para Jogador?`)) return;
  
  user.role = 'player';
  delete user.tier;
  delete user.campaignsCompleted;
  
  await saveToStorage();
  showToast(`${username} agora é um Jogador`, 'info');
  loadUsersList();
}

function loadCampaignPlayersList() {
  const list = document.getElementById('campaignPlayersList');
  const campaigns = DATA.campaigns.filter(c => 
    c.status === 'approved' && !c.finished
  );
  
  if (campaigns.length === 0) {
    list.innerHTML = '<div class="empty-state">📭 Nenhuma campanha ativa</div>';
    return;
  }
  
  list.innerHTML = '';
  campaigns.forEach(campaign => {
    const card = document.createElement('div');
    card.className = 'card';
    
    const enrolled = campaign.enrolled || [];
    const maxPlayers = getMaxPlayersForMaster(campaign.master);
    
    let playersList = '';
    if (enrolled.length > 0) {
      playersList = enrolled.map(username => {
        const user = DATA.users.find(u => u.user === username);
        return `
          <div style="display:flex;align-items:center;gap:8px;margin:8px 0;">
            <img src="${user?.avatar || 'https://via.placeholder.com/32'}" 
                 style="width:32px;height:32px;border-radius:50%;border:2px solid var(--accent);" 
                 alt="avatar">
            <span>${username}</span>
          </div>
        `;
      }).join('');
    } else {
      playersList = '<div class="muted small">Nenhum jogador inscrito</div>';
    }
    
    card.innerHTML = `
      <h4>${campaign.name}</h4>
      <div class="muted small" style="margin-bottom:12px;">
        Mestre: ${campaign.master} • Sistema: ${campaign.system || 'N/A'}
      </div>
      <div class="muted small" style="margin-bottom:8px;">
        👥 Jogadores (${enrolled.length}/${maxPlayers}):
      </div>
      ${playersList}
    `;
    
    list.appendChild(card);
  });
}

// ============================================
// MASTER REQUEST VIEW
// ============================================

function loadMasterRequestView() {
  if (currentUser.role !== 'player') return;
  
  const sessionsReq = currentUser.sessionsAttended >= 3;
  
  // Update requirement status
  document.getElementById('reqIcon1').textContent = sessionsReq ? '✅' : '⏳';
  document.getElementById('reqCount1').textContent = `${currentUser.sessionsAttended}/3`;
  
  // Check if user already has a request
  const existingRequest = DATA.masterRequests.find(r => 
    r.user === currentUser.user && r.status === 'pending'
  );
  
  if (existingRequest) {
    document.getElementById('requestStatus').innerHTML = `
      <div class="card" style="background:rgba(245,158,11,0.1);border-color:var(--warning);">
        <h4>⏳ Requisição Pendente</h4>
        <p class="muted">Sua requisição está sendo avaliada pelo admin.</p>
        <div style="margin-top:12px;">
          <div class="muted small">Prova 1: ${existingRequest.exam1Passed ? '✅ Aprovado' : '❌ Não aprovado'} (${existingRequest.exam1Score || 0}/4)</div>
          <div class="muted small">Prova 2: ${existingRequest.exam2Passed ? '✅ Aprovado' : '❌ Não aprovado'}</div>
        </div>
      </div>
    `;
    return;
  }
  
  const approvedRequest = DATA.masterRequests.find(r => 
    r.user === currentUser.user && r.status === 'approved'
  );
  
  if (approvedRequest) {
    document.getElementById('requestStatus').innerHTML = `
      <div class="card" style="background:rgba(16,185,129,0.1);border-color:var(--success);">
        <h4>✅ Requisição Aprovada!</h4>
        <p class="muted">Você já é um Mestre! Acesse o painel do mestre para criar campanhas.</p>
      </div>
    `;
    return;
  }
  
  const rejectedRequest = DATA.masterRequests.find(r => 
    r.user === currentUser.user && r.status === 'rejected'
  );
  
  if (rejectedRequest) {
    document.getElementById('requestStatus').innerHTML = `
      <div class="card" style="background:rgba(239,68,68,0.1);border-color:var(--danger);">
        <h4>❌ Requisição Rejeitada</h4>
        <p class="muted">Sua requisição foi rejeitada. Continue participando de sessões e tente novamente mais tarde.</p>
      </div>
    `;
  } else {
    document.getElementById('requestStatus').innerHTML = '';
  }
  
  // Load exam 1
  loadExam1();
}

function loadExam1() {
  const container = document.getElementById('exam1Questions');
  container.innerHTML = '';
  
  EXAM_QUESTIONS.forEach((q, index) => {
    const qDiv = document.createElement('div');
    qDiv.className = 'exam-question';
    qDiv.innerHTML = `
      <p style="font-weight:700;margin-bottom:12px;">${index + 1}. ${q.q}</p>
    `;
    
    q.options.forEach((opt, optIndex) => {
      const label = document.createElement('label');
      label.innerHTML = `
        <input type="radio" name="q${index}" value="${optIndex}">
        ${opt}
      `;
      qDiv.appendChild(label);
    });
    
    container.appendChild(qDiv);
  });
}

async function submitExam1() {
  if (currentUser.sessionsAttended < 3) {
    showToast('Você precisa participar de 3 sessões primeiro', 'warning');
    return;
  }
  
  let score = 0;
  const answers = [];
  
  EXAM_QUESTIONS.forEach((q, index) => {
    const selected = document.querySelector(`input[name="q${index}"]:checked`);
    if (selected) {
      const answer = parseInt(selected.value);
      answers.push(answer);
      if (answer === q.correct) {
        score++;
      }
    } else {
      answers.push(-1);
    }
  });
  
  if (answers.some(a => a === -1)) {
    showToast('Responda todas as perguntas', 'warning');
    return;
  }
  
  const passed = score >= 3;
  
  let request = DATA.masterRequests.find(r => 
    r.user === currentUser.user && r.status === 'pending'
  );
  
  if (!request) {
    request = {
      id: generateId(),
      user: currentUser.user,
      status: 'pending',
      exam1Passed: false,
      exam1Score: 0,
      exam2Passed: false,
      exam2Text: '',
      createdAt: new Date().toISOString()
    };
    DATA.masterRequests.push(request);
  }
  
  request.exam1Passed = passed;
  request.exam1Score = score;
  
  await saveToStorage();
  
  const resultsDiv = document.getElementById('examResults');
  if (passed) {
    resultsDiv.innerHTML = `
      <div class="card" style="background:rgba(16,185,129,0.1);border-color:var(--success);">
        <h4>✅ Prova 1 Aprovada!</h4>
        <p class="muted">Pontuação: ${score}/4</p>
        <p class="muted">Parabéns! Agora complete a Prova 2.</p>
      </div>
    `;
    showToast('Prova 1 aprovada!', 'success');
  } else {
    resultsDiv.innerHTML = `
      <div class="card" style="background:rgba(239,68,68,0.1);border-color:var(--danger);">
        <h4>❌ Prova 1 Não Aprovada</h4>
        <p class="muted">Pontuação: ${score}/4 (necessário 3/4)</p>
        <p class="muted">Estude mais e tente novamente mais tarde.</p>
      </div>
    `;
    showToast('Você precisa de 3 acertos', 'error');
  }
  
  loadAdminView();
}

async function submitExam2() {
  if (currentUser.sessionsAttended < 3) {
    showToast('Você precisa participar de 3 sessões primeiro', 'warning');
    return;
  }
  
  const text = document.getElementById('exam2Narrative').value.trim();
  
  if (text.length < 100) {
    showToast('O texto precisa ter no mínimo 100 caracteres', 'warning');
    return;
  }
  
  let request = DATA.masterRequests.find(r => 
    r.user === currentUser.user && r.status === 'pending'
  );
  
  if (!request) {
    request = {
      id: generateId(),
      user: currentUser.user,
      status: 'pending',
      exam1Passed: false,
      exam1Score: 0,
      exam2Passed: false,
      exam2Text: '',
      createdAt: new Date().toISOString()
    };
    DATA.masterRequests.push(request);
  }
  
  request.exam2Passed = true;
  request.exam2Text = text;
  
  await saveToStorage();
  
  const resultsDiv = document.getElementById('examResults');
  resultsDiv.innerHTML = `
    <div class="card" style="background:rgba(16,185,129,0.1);border-color:var(--success);">
      <h4>✅ Prova 2 Aprovada!</h4>
      <p class="muted">Sua narrativa foi submetida com sucesso!</p>
      ${request.exam1Passed ? '<p class="muted">Ambas as provas foram aprovadas! Aguarde a aprovação do admin.</p>' : '<p class="muted">Complete a Prova 1 também para submeter sua requisição.</p>'}
    </div>
  `;
  
  showToast('Prova 2 aprovada!', 'success');
  loadMasterRequestView();
  loadAdminView();
}

// ============================================
// EVENT LISTENERS
// ============================================

// Auth
document.getElementById('btnLogin')?.addEventListener('click', () => {
  const username = document.getElementById('loginUser').value.trim();
  const password = document.getElementById('loginPass').value.trim();
  login(username, password);
});

document.getElementById('btnDemo')?.addEventListener('click', () => {
  login('', '', true);
});

document.getElementById('goRegister')?.addEventListener('click', (e) => {
  e.preventDefault();
  showScreen('registerScreen');
});

document.getElementById('goLogin')?.addEventListener('click', () => {
  showScreen('loginScreen');
});

document.getElementById('btnRegister')?.addEventListener('click', () => {
  const username = document.getElementById('regUser').value.trim();
  const password = document.getElementById('regPass').value.trim();
  const avatarFile = document.getElementById('regAvatar').files[0];
  
  if (!username || !password) {
    showToast('Preencha usuário e senha', 'error');
    return;
  }
  
  register(username, password, avatarFile);
});

document.getElementById('btnLogout')?.addEventListener('click', logout);

// Avatar upload
document.getElementById('btnUploadAvatar')?.addEventListener('click', () => {
  document.getElementById('fileAvatar').click();
});

document.getElementById('fileAvatar')?.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  
  const avatarUrl = await fileToDataURL(file);
  currentUser.avatar = avatarUrl;
  await saveToStorage();
  
  document.getElementById('userAvatar').src = avatarUrl;
  showToast('Avatar atualizado!', 'success');
});

// Navigation
document.getElementById('navPlayer')?.addEventListener('click', () => {
  showView('playerView');
  loadPlayerView();
});

document.getElementById('navMaster')?.addEventListener('click', () => {
  showView('masterView');
  loadMasterView();
});

document.getElementById('navAdmin')?.addEventListener('click', () => {
  showView('adminView');
  loadAdminView();
});

document.getElementById('navMasterRequest')?.addEventListener('click', () => {
  showView('masterRequestView');
  loadMasterRequestView();
});

// Campaign creation
document.getElementById('formCreate')?.addEventListener('submit', createCampaign);

document.getElementById('btnClear')?.addEventListener('click', () => {
  clearCampaignForm();
});

document.getElementById('btnAddSession')?.addEventListener('click', () => {
  addSessionInput();
});

// Edit modal
document.getElementById('btnCancelEdit')?.addEventListener('click', closeEditModal);
document.getElementById('btnSaveEdit')?.addEventListener('click', saveCampaignEdit);
document.getElementById('btnFinishCampaign')?.addEventListener('click', finishCampaign);

// Attendance modal
document.getElementById('btnCancelModal')?.addEventListener('click', closeAttendanceModal);

document.getElementById('btnConfirmPresence')?.addEventListener('click', () => {
  confirmPresence();
});

document.getElementById('btnConfirmAbsence')?.addEventListener('click', () => {
  document.getElementById('reasonSection').style.display = 'block';
  document.getElementById('btnSubmitAttendance').style.display = 'inline-block';
});

document.getElementById('btnSubmitAttendance')?.addEventListener('click', () => {
  confirmAbsence();
});

// Master request exams
document.getElementById('btnSubmitExam1')?.addEventListener('click', submitExam1);
document.getElementById('btnSubmitExam2')?.addEventListener('click', submitExam2);

// Close modals on background click
document.getElementById('attendanceModal')?.addEventListener('click', (e) => {
  if (e.target.id === 'attendanceModal') {
    closeAttendanceModal();
  }
});

document.getElementById('editModal')?.addEventListener('click', (e) => {
  if (e.target.id === 'editModal') {
    closeEditModal();
  }
});

// Enter key login
document.getElementById('loginPass')?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    document.getElementById('btnLogin').click();
  }
});

// ============================================
// INITIALIZATION
// ============================================

(async function init() {
  await loadFromStorage();
  
  // Show login screen
  showScreen('loginScreen');
  
  console.log('✅ RPG Scheduler inicializado');
  console.log('📊 Dados carregados:', {
    users: DATA.users.length,
    campaigns: DATA.campaigns.length,
    attendance: DATA.attendance.length,
    masterRequests: DATA.masterRequests.length
  });
})();