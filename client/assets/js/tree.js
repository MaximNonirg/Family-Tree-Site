import * as f3 from "https://cdn.jsdelivr.net/npm/family-chart@0.9.0/+esm";
import { fetchFamilyData } from "./api.js";

const CONTAINER = '#FamilyChart';

export async function renderFamilyTree() {
    const container = document.querySelector(CONTAINER);

    try {
        const data = await fetchFamilyData();
        container.innerHTML = '';
        if (data.length === 0) {
            container.textContent = 'Древо пока пустое. Добавьте первого человека.';
            return;
        }

        const chart = f3.createChart(CONTAINER, data);
        const card = chart.setCardHtml();
        card.setCardDisplay([["first name", "last name"], ["birthday"]]);

        card.setOnCardClick((e, d) => {
            card.onCardClickDefault(e, d);
            
            document.dispatchEvent(new CustomEvent('person-selected', {
                detail: { id: Number(d.data.id) }
            }));
        });

        chart.updateTree({ initial: true });

        document.dispatchEvent(new CustomEvent('tree-rendered', {
            detail: { count: data.length }
        }));
    } catch (err) {
        console.error('Не удалось загрузить древо:', err);
        container.textContent = 'Не удалось загрузить древо — сервер запущен?';
    }
}