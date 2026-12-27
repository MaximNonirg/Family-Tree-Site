export const API_URL = 'http://localhost:3000';

async function request(path, options = {}) {
    const res = await fetch(`${API_URL}${path}`, options);
    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (!res.ok) {
        throw new Error(data?.error || `Сервер ответил ${res.status}`);
    }
    return data;
}

function jsonOptions(method, body) {
    return {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    };
}

export async function fetchPersonMedia(personId, type) {
    const query = type ? `?type=${encodeURIComponent(type)}` : '';
    return request(`/api/persons/${personId}/media${query}`);
}

export async function uploadMedia(personId, type, file, title) {
    const formData = new FormData();
    formData.append('personId', personId);
    formData.append('type', type);
    formData.append('file', file);
    if (title) formData.append('title', title);
    
    const res = await fetch('/api/media', { method: 'POST', body: formData });
    if (!res.ok) throw new Error((await res.json()).error);
    return res.json();
}

export async function deleteMedia(mediaId) {
  const res = await fetch(`/api/media/${mediaId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error((await res.json()).error);
}

export const fetchPersonMemories = (id) => request(`/api/person_memories/${id}`);
export const fetchPersons = () => request('/api/persons');
export const fetchPerson = id => request(`/api/persons/${id}`);
export const fetchFamilyData = () => request('/api/family-chart');
export const fetchRelatives = id => request(`/api/persons/${id}/relatives`);
export const fetchBiography = id => request(`/api/persons/${id}/biography`);

export const updatePerson = (id, fields) => request(`/api/persons/${id}`, jsonOptions('PUT', fields));
export const updateBiography = (id, biography) => request(`/api/persons/${id}/biography`, jsonOptions('PUT', {biography}));

export const createPerson = person => request('/api/persons', jsonOptions('POST', person));
export const deletePerson = id => request(`/api/persons/${id}`, { method: 'DELETE' });

export const linkParentChild = ({ parentId, childId, parentRole }) => 
    request('/api/parent-child', jsonOptions('POST', { parentId, childId, parentRole }));

export const createMarriage = (person1Id, person2Id) =>
    request('/api/marriages', jsonOptions('POST', {person1Id, person2Id}));

export const createPersonMemory = (payload) =>
    request('/api/person_memories', jsonOptions('POST', payload));

export const updatePersonMemory = (memoryId, payload) =>
    request(`/api/person_memories/${memoryId}`, jsonOptions('PUT', payload));

export const deletePersonMemory = (memoryId) =>
    request(`/api/person_memories/${memoryId}`, { method: 'DELETE' });