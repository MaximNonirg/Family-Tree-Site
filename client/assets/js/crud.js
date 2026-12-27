import {
    fetchPersons,
    createPerson,
    deletePerson,
    linkParentChild,
    createMarriage,
    updatePerson,
    updateBiography,
    fetchPersonMemories,
    createPersonMemory,
    deletePersonMemory,
    updatePersonMemory
} from "./api.js";

/* =================================
Утилиты форматирования
================================= */
export function formatGender(gender) {
    if (gender === 'M') return 'Мужской';
    if (gender === 'F') return 'Женский';
    return 'Неизвестно';
}

export function genderCode(gender) {
    return ['M', 'F', 'U'].includes(gender) ? gender : 'U';
}

export function toDateInputValue(value) {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
}

export function formatDate(value) {
    if (!value) return '';
    const iso = String(value).slice(0, 10);
    const [y, m, d] = iso.split('-');
    if (!y || !m || !d) return '';
    return `${d}.${m}.${y}`;
}

/* =================================
Бизнес-логика
================================= */
export function roleByGender(gender) {
    if (gender === 'M') return 'father';
    if (gender === 'F') return 'mother';
    return 'unknown';
}

/* =================================
CRUD-операции
================================= */
export function initCrud({
    getSelectedPerson,
    setSelectedPerson,
    onTreeOrListChanged,
    onPersonDeleted,
    onMemoriesChanged
}) {
    const personForm = document.getElementById('person-form');
    const deleteBtn = document.getElementById('delete-btn');
    const linkForm = document.getElementById('link-form');
    const linkPersonSelect = document.getElementById('link-person');
    const linkTypeSelect = document.getElementById('link-type');

    let personsById = new Map();
    
    /* ---------- Заполнение списка для связывания ---------- */
    async function fillLinkSelect() {
        const selectedPerson = getSelectedPerson();
        if (!selectedPerson || !linkPersonSelect) return;
        
        const persons = await fetchPersons();
        personsById = new Map(persons.map(p => [Number(p.id), p]));
        
        linkPersonSelect.querySelectorAll('option:not(:first-child)').forEach(o => o.remove());
        
        for (const p of persons) {
            if (Number(p.id) === Number(selectedPerson.id)) continue;
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = `${p.first_name || ''} ${p.last_name || ''}`.trim();
            linkPersonSelect.appendChild(option);
        }
    }
    
    /* ---------- Форма добавления человека ---------- */
    personForm?.addEventListener('submit', async function(e) {
        e.preventDefault();
        const submitBtn = personForm.querySelector('button[type="submit"]');
        
        const genderMap = { male: 'M', female: 'F' };
        const person = {
            firstName: document.getElementById('new-name').value.trim(),
            lastName: document.getElementById('new-surname').value.trim(),
            birthDate: document.getElementById('new-date-birth').value || null,
            gender: genderMap[document.getElementById('gender-select').value] || 'U'
        };
        
        submitBtn.disabled = true;
        
        try {
            await createPerson(person);
            personForm.reset();
            
            if (onTreeOrListChanged) {
                await onTreeOrListChanged();
            }
        } catch (err) {
            console.error('Не удалось добавить человека:', err);
            alert(`Не получилось сохранить: ${err.message}`);
        } finally {
            submitBtn.disabled = false;
        }
    });

    /* ---------- Редактирование человека ---------- */
    const editBtn = document.getElementById('edit-btn');
    const updName = document.getElementById('upd-name');
    const updSurname = document.getElementById('upd-surname');
    const updBirthDate = document.getElementById('upd-date-birth');
    const updGender = document.getElementById('upd-gender');

    function normalizeGender(val) {
        return ['M', 'F', 'U'].includes(val) ? val : 'U';
    }

    editBtn?.addEventListener('click', async function () {
        const selectedPerson = getSelectedPerson();
        if (!selectedPerson) return;
        
        const firstName = updName.value.trim();
        if (!firstName) {
            alert('Имя не может быть пустым');
            return;     
        }

        const updateData = {
            firstName,
            lastName: updSurname.value.trim() || null,
            birthDate: updBirthDate.value || null,
            gender: normalizeGender(updGender.value)
        };

        editBtn.disabled = true;
        try {
            const updatedPerson = await updatePerson(selectedPerson.id, updateData);
            setSelectedPerson({ ...selectedPerson, ...updatedPerson});

            if (onTreeOrListChanged) {
                await onTreeOrListChanged(Number(selectedPerson.id));
            }
            alert('Данные человека обновлены');
        } catch (err) {
            console.error('Ошибка обновления человека:', err);
            alert(`Не удалось обновить: ${err.message}`);
        } finally {
            editBtn.disabled = false;
        }
    });
    /* ---------- Удаление человека ---------- */
    deleteBtn?.addEventListener('click', async function() {
        const selectedPerson = getSelectedPerson();
        if (!selectedPerson) return;
        
        if (!confirm(`Вы уверены, что хотите удалить ${selectedPerson.first_name}?`)) return;
        
        try {
            await deletePerson(selectedPerson.id);
            setSelectedPerson(null);
            
            if (onPersonDeleted) {
                await onPersonDeleted();
            }
            if (onTreeOrListChanged) {
                await onTreeOrListChanged();
            }
        } catch (err) {
            alert(`Не удалось удалить: ${err.message}`);
        }
    });
    
    /* ---------- Связывание людей ---------- */
    linkForm?.addEventListener('submit', async function(e) {
        e.preventDefault();
        const selectedPerson = getSelectedPerson();
        if (!selectedPerson) return;
        
        const selectedId = Number(selectedPerson.id);
        const otherId = Number(linkPersonSelect.value);
        const other = personsById.get(otherId);
        const type = linkTypeSelect.value;
        
        if (!otherId || !type) return;
        
        if (type === 'mother' && other?.gender === 'M') {
            alert('Мама не может быть мужчиной. Проверь, кого выбрал.');
            return;
        }
        if (type === 'father' && other?.gender === 'F') {
            alert('Папа не может быть женщиной. Проверь, кого выбрал.');
            return;
        }
        
        const submitBtn = linkForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        
        try {
            if (type === 'mother' || type === 'father') {
                await linkParentChild({
                    parentId: otherId,
                    childId: selectedId,
                    parentRole: type
                });
            } else if (type === 'child') {
                await linkParentChild({
                    parentId: selectedId,
                    childId: otherId,
                    parentRole: roleByGender(selectedPerson.gender)
                });
            } else if (type === 'spouse') {
                await createMarriage(selectedId, otherId);
            }
            
            linkForm.reset();
            
            if (onTreeOrListChanged) {
                await onTreeOrListChanged(selectedId);
            }
        } catch (err) {
            console.error('Не удалось связать людей:', err);
            alert(`Не получилось связать: ${err.message}`);
        } finally {
            submitBtn.disabled = false;
        }
    });

    /* ---------- Сохранение биографии ---------- */
    const bioPanel = document.getElementById('tab-bio');
    const bioSaveBtn = document.getElementById('bio-save-btn');
    const bioText = document.getElementById('bio-text');

    bioSaveBtn?.addEventListener('click', async function () {
        const selectedPerson = getSelectedPerson();
        if (!selectedPerson) return;

        const newBiography = bioText.value;

        try {
            bioSaveBtn.disabled = true;
            bioSaveBtn.textContent = 'Сохранение...';

            const updated = await updateBiography(selectedPerson.id, newBiography);

            selectedPerson.biography = updated.newBiography;
            bioText.value = updated.biography ?? '';

            alert('Биография сохранена');
        } catch (error) {
            console.error('Ошибка при сохранении биографии: ', error);
            alert('Не удалось сохранить биографию: ' + error.message);
        } finally {
            bioSaveBtn.disabled = false;
            bioSaveBtn.textContent = 'Сохранить';
        }
    });

    /* ---------- Добавление воспоминания ---------- */
    const memorySaveBtn = document.getElementById('memory-save-btn');
    const memoryDeleteBtn = document.getElementById('memory-delete-btn');
    const memoryCancelBtn = document.getElementById('memory-cancel-btn');
    // const memoryNewBtn = document.getElementById('memory-new-btn');
    const memoryText = document.getElementById('upd-memory-text');
    const memoryAuthor = document.getElementById('upd-memory-author');
    const memoryDate = document.getElementById('upd-memory-date');

    let editingMemoryId = null;

    function resetMemoryForm() {
        editingMemoryId = null;
        if (memoryText) memoryText.value = '';
        if (memoryAuthor) memoryAuthor.value = '';
        if (memoryDate) memoryDate.value = '';
        if (memoryDeleteBtn) memoryDeleteBtn.hidden = true;
    }

    function startEditMemory(memory) {
        editingMemoryId = Number(memory.id);
        if (memoryText) memoryText.value = memory.memory_text || '';
        if (memoryAuthor) memoryAuthor.value = memory.author_name || '';
        if (memoryDate) memoryDate.value = toDateInputValue(memory.memory_date);
        if (memoryDeleteBtn) memoryDeleteBtn.hidden = false;
    }

    document.addEventListener('memory-select', (e) => {
        if (e.detail?.memory) {
            startEditMemory(e.detail.memory);
        }
    });

    memorySaveBtn?.addEventListener('click', async function () {
        const selectedPerson = getSelectedPerson();
        if (!selectedPerson) return;  

        const text = memoryText?.value.trim();
        if (!text) {
            alert('Введите текст воспоминания');
            return;
        }
        const payload = {
            personId: Number(selectedPerson.id),
            memoryText: text,
            authorName: memoryAuthor?.value.trim() || null,
            memoryDate: memoryDate?.value.trim() || null
        };

        memorySaveBtn.disabled = true;
        memorySaveBtn.textContent = "Сохранение...";

        try { 
            if (editingMemoryId !== null) {
                await updatePersonMemory(editingMemoryId, payload);
                alert('Воспоминание обновлено');
            } else {
                await createPersonMemory(payload);
                alert('Воспоминание добавлено')
            }

            resetMemoryForm();

            if (onMemoriesChanged) {
                await onMemoriesChanged(Number(selectedPerson.id));
            }
        } catch (err) {
            console.error('Ошибка сохранения воспоминания:', err);
            alert(`Не удалось сохранить воспоминание: ${err.message}`);
        } finally {
            memorySaveBtn.disabled = false;
            memorySaveBtn.textContent = 'Сохранить';
        }
    });

    memoryCancelBtn?.addEventListener('click', resetMemoryForm);
    
    memoryDeleteBtn?.addEventListener('click', async function () {
        const selectedPerson = getSelectedPerson();
        if (!selectedPerson) return;

        if (!confirm('Удалить это воспоминание?')) return;

        memoryDeleteBtn.disabled = true;
        try {
            await deletePersonMemory(editingMemoryId);
            resetMemoryForm();

            if (onMemoriesChanged) {
                await onMemoriesChanged(Number(selectedPerson.id));
            }
        } catch (err) {
            console.error('Ошибка удаления воспоминания:', err);
            alert(`Не удалось удалить воспоминание: ${err.message}`);
        } finally {
            memoryDeleteBtn.disabled = false;
        }
    });

    return {
        fillLinkSelect
    };
}