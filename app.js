const supabaseUrl = 'https://ovixkhcqmvoqfvkgzjcl.supabase.co';
const supabaseKey = 'sb_publishable_blyafa1HEWl8mapvKBp61g_1012w85S';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

const modoTeste = false;

const state = {
    isAuthenticated: false,
    selectedDate: null,
    modalSelectedDate: null,
    participants: [],
    attendances: [],
    meetingInfo: { teve_encontro: true, motivo: '' }
};

const loginScreen = document.getElementById('login-screen');
const appScreen = document.getElementById('app-screen');
const passwordInput = document.getElementById('password-input');
const authStatus = document.getElementById('auth-status');
const dateSelector = document.getElementById('date-selector');
const adminBar = document.getElementById('admin-bar');
const mainMeetingAlert = document.getElementById('main-meeting-alert');
const mainMeetingText = document.getElementById('main-meeting-text');

const modalEncontros = document.getElementById('modal-encontros');
const modalParticipante = document.getElementById('modal-participante');
const modalDateSelector = document.getElementById('modal-date-selector');
const cancelCheckbox = document.getElementById('cancel-checkbox');
const cancelReason = document.getElementById('cancel-reason');

document.getElementById('login-btn').addEventListener('click', () => {
    if (passwordInput.value === 'crescimentordl2627') {
        state.isAuthenticated = true;
        authStatus.textContent = 'Modo edição liberado';
        authStatus.style.color = '#4caf50';
        adminBar.classList.remove('hidden');
        showApp();
    } else {
        alert('Senha incorreta.');
    }
});

document.getElementById('view-only-btn').addEventListener('click', () => {
    state.isAuthenticated = false;
    authStatus.textContent = 'Modo visualização (apenas leitura)';
    adminBar.classList.add('hidden');
    showApp();
});

document.getElementById('btn-open-encontros').addEventListener('click', () => {
    modalEncontros.classList.remove('hidden');
    generateModalSaturdays();
});

document.getElementById('btn-open-participante').addEventListener('click', () => {
    modalParticipante.classList.remove('hidden');
});

document.querySelectorAll('.close-modal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        modalEncontros.classList.add('hidden');
        modalParticipante.classList.add('hidden');
    });
});

function showApp() {
    loginScreen.classList.add('hidden');
    appScreen.classList.remove('hidden');
    generateSaturdays();
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getSaturdaysList() {
    const start = new Date(2026, 4, 16);
    const end = new Date(2027, 11, 25);
    const dates = [];
    let current = new Date(start);
    while (current <= end) {
        dates.push(new Date(current));
        current.setDate(current.getDate() + 7);
    }
    return dates;
}

function generateSaturdays() {
    const today = new Date();
    dateSelector.innerHTML = '';
    const dates = getSaturdaysList();
    
    const dayOfWeek = today.getDay();
    const daysToSubtract = dayOfWeek === 6 ? 0 : (dayOfWeek + 1) % 7;
    let nearestSaturday = new Date(today);
    nearestSaturday.setDate(today.getDate() - daysToSubtract);
    
    if (nearestSaturday < dates[0]) nearestSaturday = new Date(dates[0]);
    const nearestSaturdayString = formatDate(nearestSaturday);

    dates.forEach(current => {
        const dateString = formatDate(current);
        const btn = document.createElement('button');
        btn.className = 'date-btn';
        
        if (dateString === nearestSaturdayString) {
            btn.classList.add('active');
            state.selectedDate = dateString;
        }
        
        btn.textContent = current.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
        
        btn.addEventListener('click', () => {
            dateSelector.querySelectorAll('.date-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.selectedDate = dateString;
            loadData();
        });
        
        dateSelector.appendChild(btn);
    });
    
    if (!state.selectedDate) {
        state.selectedDate = formatDate(dates[0]);
        dateSelector.firstChild.classList.add('active');
    }
    
    setTimeout(() => {
        const activeBtn = dateSelector.querySelector('.active');
        if (activeBtn) activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }, 100);
    
    loadData();
}

function generateModalSaturdays() {
    modalDateSelector.innerHTML = '';
    const dates = getSaturdaysList();
    
    state.modalSelectedDate = state.selectedDate;

    dates.forEach(current => {
        const dateString = formatDate(current);
        const btn = document.createElement('button');
        btn.className = 'date-btn';
        
        if (dateString === state.modalSelectedDate) {
            btn.classList.add('active');
        }
        
        btn.textContent = current.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
        
        btn.addEventListener('click', () => {
            modalDateSelector.querySelectorAll('.date-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.modalSelectedDate = dateString;
            loadModalMeetingData();
        });
        
        modalDateSelector.appendChild(btn);
    });

    setTimeout(() => {
        const activeBtn = modalDateSelector.querySelector('.active');
        if (activeBtn) activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }, 100);

    loadModalMeetingData();
}

async function loadModalMeetingData() {
    const { data: encData } = await supabaseClient
        .from('encontros')
        .select('*')
        .eq('data_sabado', state.modalSelectedDate);

    if (encData && encData.length > 0) {
        cancelCheckbox.checked = !encData[0].teve_encontro;
        cancelReason.value = encData[0].motivo || '';
    } else {
        cancelCheckbox.checked = false;
        cancelReason.value = '';
    }
}

document.getElementById('save-meeting-btn').addEventListener('click', async () => {
    const teveEncontro = !cancelCheckbox.checked;
    const motivo = cancelReason.value.trim();

    const { error } = await supabaseClient
        .from('encontros')
        .upsert({ 
            data_sabado: state.modalSelectedDate, 
            teve_encontro: teveEncontro, 
            motivo: motivo 
        });

    if (error) {
        alert('Erro ao salvar status do encontro.');
    } else {
        if (state.modalSelectedDate === state.selectedDate) {
            state.meetingInfo = { data_sabado: state.selectedDate, teve_encontro: teveEncontro, motivo: motivo };
            renderMeetingStatusAlert();
            renderParticipants();
        }
        modalEncontros.classList.add('hidden');
    }
});

async function loadData() {
    const list = document.getElementById('participants-list');
    list.innerHTML = '<p class="loading-text">Carregando dados...</p>';

    const { data: partData } = await supabaseClient
        .from('participantes')
        .select('*')
        .order('nome');
        
    state.participants = partData || [];

    const { data: presData } = await supabaseClient
        .from('presencas')
        .select('*')
        .eq('data_sabado', state.selectedDate);
        
    state.attendances = presData || [];

    const { data: encData } = await supabaseClient
        .from('encontros')
        .select('*')
        .eq('data_sabado', state.selectedDate);

    if (encData && encData.length > 0) {
        state.meetingInfo = encData[0];
    } else {
        state.meetingInfo = { teve_encontro: true, motivo: '' };
    }

    renderMeetingStatusAlert();
    renderParticipants();
}

function renderMeetingStatusAlert() {
    if (state.meetingInfo.teve_encontro) {
        mainMeetingAlert.classList.add('hidden');
    } else {
        mainMeetingAlert.classList.remove('hidden');
        const motivo = state.meetingInfo.motivo ? ` (${state.meetingInfo.motivo})` : '';
        mainMeetingText.textContent = `Encontro cancelado nesta data${motivo}.`;
    }
}

function renderParticipants() {
    const list = document.getElementById('participants-list');
    list.innerHTML = '';

    let presentCount = 0;
    const todayString = formatDate(new Date());
    const isToday = state.selectedDate === todayString;
    
    const canEdit = state.isAuthenticated && (isToday || modoTeste) && state.meetingInfo.teve_encontro;

    if (state.participants.length === 0) {
        list.innerHTML = '<p class="loading-text">Nenhum participante cadastrado.</p>';
        document.getElementById('total-count').textContent = '0';
        document.getElementById('present-count').textContent = '0';
        return;
    }

    state.participants.forEach(p => {
        const presence = state.attendances.find(a => a.participante_id === p.id);
        const isPresent = presence ? presence.presente : false;
        if (isPresent) presentCount++;

        const card = document.createElement('div');
        card.className = `participant-card ${!state.meetingInfo.teve_encontro ? 'disabled-row' : ''}`;
        
        const nameSpan = document.createElement('span');
        nameSpan.textContent = p.nome;
        
        const btn = document.createElement('button');
        btn.className = `status-btn ${isPresent ? 'presente' : 'ausente'}`;
        btn.textContent = isPresent ? 'Presente' : 'Ausente';
        btn.disabled = !canEdit;
        
        btn.onclick = () => togglePresence(p.id, isPresent, presence?.id);

        card.appendChild(nameSpan);
        card.appendChild(btn);
        list.appendChild(card);
    });

    document.getElementById('total-count').textContent = state.participants.length;
    document.getElementById('present-count').textContent = presentCount;
}

async function togglePresence(participanteId, currentStatus, presenceId) {
    const newStatus = !currentStatus;
    const originalAttendances = [...state.attendances];
    
    if (presenceId) {
        const index = state.attendances.findIndex(a => a.id === presenceId);
        if (index !== -1) state.attendances[index].presente = newStatus;
    } else {
        state.attendances.push({
            participante_id: participanteId,
            data_sabado: state.selectedDate,
            presente: newStatus
        });
    }
    renderParticipants();
    
    if (presenceId) {
        const { error } = await supabaseClient
            .from('presencas')
            .update({ presente: newStatus })
            .eq('id', presenceId);
            
        if (error) revertdToggle(originalAttendances);
    } else {
        const { data, error } = await supabaseClient
            .from('presencas')
            .insert({
                participante_id: participanteId,
                data_sabado: state.selectedDate,
                presente: newStatus
            })
            .select();
            
        if (error) {
            revertdToggle(originalAttendances);
        } else if (data && data.length > 0) {
            const index = state.attendances.findIndex(a => a.participante_id === participanteId && !a.id);
            if (index !== -1) state.attendances[index].id = data[0].id;
        }
    }
}

function revertdToggle(originalState) {
    alert('Erro ao salvar no banco de dados. Verifique sua conexão.');
    state.attendances = originalState;
    renderParticipants();
}

document.getElementById('add-btn').addEventListener('click', async () => {
    const input = document.getElementById('new-participant-name');
    const nome = input.value.trim();
    
    if (!nome) return;

    const { error } = await supabaseClient
        .from('participantes')
        .insert({ nome });

    if (error) {
        alert('Erro ao cadastrar participante.');
    } else {
        input.value = '';
        modalParticipante.classList.add('hidden');
        loadData();
    }
});