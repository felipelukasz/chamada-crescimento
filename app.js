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
    meetingInfo: { teve_encontro: true, motivo: '' },
    editingParticipant: null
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
const modalOcultos = document.getElementById('modal-ocultos');
const modalDateSelector = document.getElementById('modal-date-selector');
const cancelCheckbox = document.getElementById('cancel-checkbox');
const cancelReason = document.getElementById('cancel-reason');

const photoInput = document.getElementById('photo-input');
const btnTakePhoto = document.getElementById('btn-take-photo');
const photoStatus = document.getElementById('photo-status');
const addBtn = document.getElementById('add-btn');

const modalViewPhoto = document.getElementById('modal-view-photo');
const viewPhotoName = document.getElementById('view-photo-name');
const largePhoto = document.getElementById('large-photo');
const largePhotoPlaceholder = document.getElementById('large-photo-placeholder');
const updatePhotoInput = document.getElementById('update-photo-input');
const btnChangePhoto = document.getElementById('btn-change-photo');
const updatePhotoStatus = document.getElementById('update-photo-status');
const btnSaveNewPhoto = document.getElementById('btn-save-new-photo');
const btnHideParticipant = document.getElementById('btn-hide-participant');
const editPhotoGroup = document.getElementById('edit-photo-group');
const participantHistoryList = document.getElementById('participant-history-list');

document.getElementById('login-btn').addEventListener('click', () => {
    if (passwordInput.value === 'crescimentordl2627') {
        state.isAuthenticated = true;
        authStatus.textContent = 'Acesso liberado';
        authStatus.style.color = '#4caf50';
        adminBar.classList.remove('hidden');
        showApp();
    } else {
        alert('Senha incorreta.');
    }
});

document.getElementById('btn-open-encontros').addEventListener('click', () => {
    modalEncontros.classList.remove('hidden');
    generateModalSaturdays();
});

document.getElementById('btn-open-participante').addEventListener('click', () => {
    document.getElementById('new-participant-name').value = '';
    photoInput.value = '';
    photoStatus.classList.add('hidden');
    addBtn.textContent = 'Cadastrar participante';
    addBtn.disabled = false;
    modalParticipante.classList.remove('hidden');
});

document.getElementById('btn-open-ocultos').addEventListener('click', () => {
    renderHiddenParticipants();
    modalOcultos.classList.remove('hidden');
});

document.querySelectorAll('.close-modal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        modalEncontros.classList.add('hidden');
        modalParticipante.classList.add('hidden');
        modalViewPhoto.classList.add('hidden');
        modalOcultos.classList.add('hidden');
        updatePhotoInput.value = '';
        updatePhotoStatus.classList.add('hidden');
        btnSaveNewPhoto.classList.add('hidden');
    });
});

btnTakePhoto.addEventListener('click', () => {
    photoInput.click();
});

photoInput.addEventListener('change', () => {
    if (photoInput.files && photoInput.files[0]) {
        photoStatus.classList.remove('hidden');
    } else {
        photoStatus.classList.add('hidden');
    }
});

btnChangePhoto.addEventListener('click', () => {
    updatePhotoInput.click();
});

updatePhotoInput.addEventListener('change', () => {
    if (updatePhotoInput.files && updatePhotoInput.files[0]) {
        updatePhotoStatus.classList.remove('hidden');
        btnSaveNewPhoto.classList.remove('hidden');
    } else {
        updatePhotoStatus.classList.add('hidden');
        btnSaveNewPhoto.classList.add('hidden');
    }
});

async function openPhotoModal(participant) {
    state.editingParticipant = participant;
    viewPhotoName.textContent = participant.nome;
    
    if (participant.foto_url) {
        largePhoto.src = participant.foto_url;
        largePhoto.classList.remove('hidden');
        largePhotoPlaceholder.classList.add('hidden');
    } else {
        largePhotoPlaceholder.textContent = participant.nome.substring(0, 2).toUpperCase();
        largePhotoPlaceholder.classList.remove('hidden');
        largePhoto.classList.add('hidden');
    }

    if (state.isAuthenticated) {
        editPhotoGroup.classList.remove('hidden');
        btnHideParticipant.classList.remove('hidden');
    } else {
        editPhotoGroup.classList.add('hidden');
        btnHideParticipant.classList.add('hidden');
    }

    updatePhotoInput.value = '';
    updatePhotoStatus.classList.add('hidden');
    btnSaveNewPhoto.classList.add('hidden');
    btnSaveNewPhoto.disabled = false;
    btnSaveNewPhoto.textContent = 'Salvar nova foto';

    participantHistoryList.innerHTML = '<p class="loading-text">Carregando histórico...</p>';
    modalViewPhoto.classList.remove('hidden');

    const { data: allEncounters } = await supabaseClient.from('encontros').select('*');
    const { data: histData, error } = await supabaseClient
        .from('presencas')
        .select('*')
        .eq('participante_id', participant.id);

    if (error) {
        participantHistoryList.innerHTML = '<p class="loading-text">Erro ao carregar histórico.</p>';
        return;
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const pastSaturdays = getSaturdaysList().filter(d => d <= today).reverse();

    participantHistoryList.innerHTML = '';
    let hasValidMeetings = false;

    pastSaturdays.forEach(dateObj => {
        const dateString = formatDate(dateObj);
        
        const encounter = allEncounters?.find(e => e.data_sabado === dateString);
        if (encounter && !encounter.teve_encontro) return;

        hasValidMeetings = true;

        const presence = histData?.find(p => p.data_sabado === dateString);
        const isPresent = presence ? presence.presente : false;

        const parts = dateString.split('-');
        const dateFormatted = `${parts[2]}/${parts[1]}/${parts[0]}`;

        const div = document.createElement('div');
        div.className = 'history-item';

        const dateSpan = document.createElement('span');
        dateSpan.textContent = dateFormatted;

        const statusSpan = document.createElement('span');
        statusSpan.textContent = isPresent ? 'Presente' : 'Ausente';
        statusSpan.className = isPresent ? 'status-text-presente' : 'status-text-ausente';

        div.appendChild(dateSpan);
        div.appendChild(statusSpan);
        participantHistoryList.appendChild(div);
    });

    if (!hasValidMeetings) {
        participantHistoryList.innerHTML = '<p class="loading-text">Nenhum encontro realizado até o momento.</p>';
    }
}

btnHideParticipant.addEventListener('click', async () => {
    if (!state.editingParticipant) return;
    
    if (confirm('Deseja realmente ocultar este participante da chamada?')) {
        const { error } = await supabaseClient
            .from('participantes')
            .update({ ativo: false })
            .eq('id', state.editingParticipant.id);
            
        if (error) {
            alert('Erro ao ocultar o participante.');
        } else {
            modalViewPhoto.classList.add('hidden');
            loadData();
        }
    }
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

    const activeParticipants = state.participants.filter(p => p.ativo !== false);
    let presentCount = 0;
    const todayString = formatDate(new Date());
    const isToday = state.selectedDate === todayString;
    
    const canEdit = state.isAuthenticated && (isToday || modoTeste) && state.meetingInfo.teve_encontro;

    if (activeParticipants.length === 0) {
        list.innerHTML = '<p class="loading-text">Nenhum participante cadastrado ou ativo.</p>';
        document.getElementById('total-count').textContent = '0';
        document.getElementById('present-count').textContent = '0';
        return;
    }

    activeParticipants.forEach(p => {
        const presence = state.attendances.find(a => a.participante_id === p.id);
        const isPresent = presence ? presence.presente : false;
        if (isPresent) presentCount++;

        const card = document.createElement('div');
        card.className = `participant-card ${!state.meetingInfo.teve_encontro ? 'disabled-row' : ''}`;
        
        const infoDiv = document.createElement('div');
        infoDiv.className = 'participant-info';
        
        if (p.foto_url) {
            const img = document.createElement('img');
            img.src = p.foto_url;
            img.className = 'avatar clickable';
            img.onclick = () => openPhotoModal(p);
            infoDiv.appendChild(img);
        } else {
            const placeholder = document.createElement('div');
            placeholder.className = 'avatar-placeholder clickable';
            placeholder.textContent = p.nome.substring(0, 2).toUpperCase();
            placeholder.onclick = () => openPhotoModal(p);
            infoDiv.appendChild(placeholder);
        }

        const nameSpan = document.createElement('span');
        nameSpan.textContent = p.nome;
        infoDiv.appendChild(nameSpan);
        
        const btn = document.createElement('button');
        btn.className = `status-btn ${isPresent ? 'presente' : 'ausente'}`;
        btn.textContent = isPresent ? 'Presente' : 'Ausente';
        btn.disabled = !canEdit;
        
        btn.onclick = () => togglePresence(p.id, isPresent, presence?.id);

        card.appendChild(infoDiv);
        card.appendChild(btn);
        list.appendChild(card);
    });

    document.getElementById('total-count').textContent = activeParticipants.length;
    document.getElementById('present-count').textContent = presentCount;
}

function renderHiddenParticipants() {
    const hiddenList = document.getElementById('hidden-participants-list');
    hiddenList.innerHTML = '';
    
    const hiddenParticipants = state.participants.filter(p => p.ativo === false);
    
    if (hiddenParticipants.length === 0) {
        hiddenList.innerHTML = '<p class="loading-text">Nenhum participante oculto.</p>';
        return;
    }
    
    hiddenParticipants.forEach(p => {
        const card = document.createElement('div');
        card.className = 'participant-card';
        
        const infoDiv = document.createElement('div');
        infoDiv.className = 'participant-info';
        
        if (p.foto_url) {
            const img = document.createElement('img');
            img.src = p.foto_url;
            img.className = 'avatar';
            infoDiv.appendChild(img);
        } else {
            const placeholder = document.createElement('div');
            placeholder.className = 'avatar-placeholder';
            placeholder.textContent = p.nome.substring(0, 2).toUpperCase();
            infoDiv.appendChild(placeholder);
        }

        const nameSpan = document.createElement('span');
        nameSpan.textContent = p.nome;
        infoDiv.appendChild(nameSpan);
        
        const restoreBtn = document.createElement('button');
        restoreBtn.className = 'secondary small-btn';
        restoreBtn.style.width = 'auto';
        restoreBtn.style.padding = '0.5rem 1rem';
        restoreBtn.textContent = 'Restaurar';
        
        restoreBtn.onclick = async () => {
            const { error } = await supabaseClient
                .from('participantes')
                .update({ ativo: true })
                .eq('id', p.id);
                
            if (error) {
                alert('Erro ao restaurar o participante.');
            } else {
                const index = state.participants.findIndex(part => part.id === p.id);
                if (index !== -1) state.participants[index].ativo = true;
                renderHiddenParticipants();
                renderParticipants();
            }
        };

        card.appendChild(infoDiv);
        card.appendChild(restoreBtn);
        hiddenList.appendChild(card);
    });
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

addBtn.addEventListener('click', async () => {
    const input = document.getElementById('new-participant-name');
    const nome = input.value.trim();
    
    if (!nome) return;

    addBtn.disabled = true;
    addBtn.textContent = 'Enviando...';
    let foto_url = null;

    if (photoInput.files && photoInput.files[0]) {
        const file = photoInput.files[0];
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabaseClient.storage
            .from('fotos')
            .upload(fileName, file);

        if (uploadError) {
            alert('Erro ao fazer upload da imagem.');
            addBtn.disabled = false;
            addBtn.textContent = 'Cadastrar participante';
            return;
        }

        const { data } = supabaseClient.storage.from('fotos').getPublicUrl(fileName);
        foto_url = data.publicUrl;
    }

    const { error } = await supabaseClient
        .from('participantes')
        .insert({ nome, foto_url, ativo: true });

    if (error) {
        alert('Erro ao cadastrar participante.');
        addBtn.disabled = false;
        addBtn.textContent = 'Cadastrar participante';
    } else {
        modalParticipante.classList.add('hidden');
        loadData();
    }
});

btnSaveNewPhoto.addEventListener('click', async () => {
    if (!updatePhotoInput.files || !updatePhotoInput.files[0] || !state.editingParticipant) return;

    btnSaveNewPhoto.disabled = true;
    btnSaveNewPhoto.textContent = 'Atualizando...';

    const file = updatePhotoInput.files[0];
    const fileExt = file.name.split('.').pop();
    const fileName = `${state.editingParticipant.id}_${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabaseClient.storage
        .from('fotos')
        .upload(fileName, file);

    if (uploadError) {
        alert('Erro ao fazer upload da nova imagem.');
        btnSaveNewPhoto.disabled = false;
        btnSaveNewPhoto.textContent = 'Salvar nova foto';
        return;
    }

    const { data } = supabaseClient.storage.from('fotos').getPublicUrl(fileName);
    const novaFotoUrl = data.publicUrl;

    const { error: dbError } = await supabaseClient
        .from('participantes')
        .update({ foto_url: novaFotoUrl })
        .eq('id', state.editingParticipant.id);

    if (dbError) {
        alert('Erro ao vincular imagem ao participante.');
        btnSaveNewPhoto.disabled = false;
        btnSaveNewPhoto.textContent = 'Salvar nova foto';
    } else {
        modalViewPhoto.classList.add('hidden');
        loadData();
    }
});