import { fetchPerson, fetchPersons, createPerson, linkParentChild, createMarriage, deletePerson, updatePerson, fetchPersonMemories, fetchPersonMedia } from "./api.js";
import { renderFamilyTree } from "./tree.js";
import { initCrud, formatGender, genderCode, toDateInputValue, formatDate } from "./crud.js";

document.addEventListener('DOMContentLoaded', function() {
    let selectedPerson = null;

    const crud = initCrud({
        getSelectedPerson: () => selectedPerson,
        setSelectedPerson: (person) => { selectedPerson = person; },
        onTreeOrListChanged: async (focusId) => {
            await Promise.all([renderFamilyTree(focusId), renderPersonsList()]);
        },
        onPersonDeleted: () => {
            personEdit.style.display = 'none';
        },
        onMemoriesChanged: async (personId) => {
            await refreshMemories(personId);
        }
    });
    
    /* ---------- Панель сведений ---------- */
    async function  refreshMemories(personId) {
        if (!personId) return;
        const memories = await fetchPersonMemories(personId);
        renderMemories(memories);
    }

    const personEdit = document.querySelector('.person-edit-panel');

    function renderMemories(memories) {
        const container = document.getElementById('tab-memories');
        container.querySelectorAll('.memory-card').forEach(el => el.remove());

        if (memories.length === 0) {
            const except = document.createElement('p');
            except.className = 'memory-card expension-message';
            except.textContent = 'Здесь нет воспоминаний';
            container.appendChild(except);
            return;
        }

        memories.forEach(memory => {
            const card = document.createElement('article');
            card.className = 'memory-card';
            card.dataset.id = memory.id;
            card.style.cursor = 'pointer';

            const text = document.createElement('p');
            text.className = 'memory-text';
            text.textContent = `"${memory.memory_text}"`;

            const meta = document.createElement('footer');
            meta.className = 'memory-meta';
            const date = memory.memory_date ? formatDate(memory.memory_date) : '';
            meta.textContent = `— ${memory.author_name || 'Неизвестный'} ${date ? '· ' + date : ''}`;

            card.addEventListener('click', () => {
                document.dispatchEvent(new CustomEvent('memory-select', {
                    detail: { memory }
                }));
            });

            card.appendChild(text);
            card.appendChild(meta);
            container.appendChild(card);
        });
    }

    function fillEditPanel(person) {
        document.getElementById('upd-name').value = person.first_name || '';
        document.getElementById('upd-surname').value = person.last_name || '';
        document.getElementById('upd-date-birth').value = toDateInputValue(person.birth_date);
        document.getElementById('upd-gender').value = genderCode(person.gender);
        document.getElementById('bio-text').value = person.biography || '';
    }
    
    document.addEventListener('person-selected', async function(e) {
        try {
            const person = await fetchPerson(e.detail.id);
            selectedPerson = person;
            console.log("Данные для панели:", person);

            fillEditPanel(person);

            const memories = await fetchPersonMemories(e.detail.id);
            renderMemories(memories);

            await renderPhotos(selectedPerson.id);
            await crud.fillLinkSelect();

            personEdit.style.display = 'block';
        } catch (err) {
            console.error('Не удалось загрузить данные человека', err);
        }
    });
    
    /* ---------- Счётчик людей ---------- */
    const cardsCountEl = document.getElementById('cards-count');
    document.addEventListener('tree-rendered', function(e) {
        cardsCountEl.textContent = `Общий список карточек: ${e.detail.count}`;
    });

    /* ---------- Список людей ---------- */
    const listContainer = document.getElementById('persons-list-panel');
    const searchInput = document.createElement('input');
    searchInput.className = 'field';
    searchInput.placeholder = 'Поиск по имени / фамилии';
    listContainer.querySelector('.title').after(searchInput);

    function applySearch() {
        const q = searchInput.value.trim().toLowerCase();
        listContainer.querySelectorAll('.person-item').forEach(el => {
            el.style.display = el.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    }
    searchInput.addEventListener('input', applySearch);

    async function renderPersonsList() {
        listContainer.querySelectorAll('.person-item').forEach(el => el.remove());
        try {
            const persons = await fetchPersons();
            for (const person of persons) {
                const item = document.createElement('div');
                item.className = 'person-item';
                item.style.cursor = 'pointer';

                const birth = formatDate(person.birth_date) || 'дата не указана';
                item.textContent = `${person.first_name || ''} ${person.last_name || ''} — ${formatGender(person.gender)}, ${birth}`;

                item.addEventListener('click', () => {
                    document.dispatchEvent(new CustomEvent('person-selected', {
                        detail: { id: Number(person.id) }
                    }));
                });

                listContainer.appendChild(item);
            }

            applySearch();
        } catch (err) {
            console.error('Не удалось загрузить список людей', err);
        }
    }

    /* ---------- Вкладки ---------- */
    document.querySelector('.tab-list')?.addEventListener('click', function(e) {
        const btn = e.target.closest('.tab-name');
        if (!btn) return;

        document.querySelectorAll('.tab-name').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

        btn.classList.add('active');
        document.getElementById(btn.dataset.tab)?.classList.add('active');
    });

    /* ---------- Переключение «Добавить» / «Список» ---------- */
    document.querySelector('.controls-btns')?.addEventListener('click', function(e) {
        const action = e.target.closest('.control-action');
        if (!action) return;

        document.querySelectorAll('.control-action').forEach(el => el.classList.remove('is-active'));
        action.classList.add('is-active');

        const mode = action.textContent.trim().toLowerCase();
        const addPanel = document.querySelector('.person-add-panel');
        const listPanel = document.querySelector('.person-list-panel');

        if (mode === 'добавить') {
            addPanel.style.display = 'block';
            listPanel.style.display = 'none';
        } else if (mode === 'список') {
            addPanel.style.display = 'none';
            listPanel.style.display = 'block';
        }
    });

    /* ---------- Медиа ---------- */
    // Показ медиа
    async function renderPhotos(personId) {
        const container = document.getElementById('tab-photo');
        container.innerHTML = '';

        try {
            const photos = await fetchPersonMedia(personId, 'photo');

            if (photos.length == 0) { 
                container.innerHTML = '<p class="expension-message">Фотографий пока нет</p>';
                return;
            }
            
            const grid = document.createElement('div');
            grid.className = 'media-grid';

            photos.forEach(mediaItem => {
                const card = document.createElement('div');
                card.className = 'media-card';

                const img = document.createElement('img');
                img.src = `/uploads/${mediaItem.file_path}`;
                img.alt = mediaItem.title || 'Фото';

                card.appendChild(img);
                grid.appendChild(card);
            });

            container.appendChild(grid);
        } catch (err) {
            console.error('Ошибка загрузки фото', err);
        }
    }
    /* ---------- Старт ---------- */
    renderFamilyTree();
    renderPersonsList();
});