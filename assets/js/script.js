/**
 * CRM System JavaScript
 * Управление сделками и контактами
 */

class CRMApp {
    constructor() {
        this.currentSection = 'deals';
        this.currentItem = null;
        this.deals = {};
        this.contacts = {};
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.loadSection('deals');
    }
    
    bindEvents() {
        // Меню
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const section = e.target.dataset.section;
                this.loadSection(section);
            });
        });
        
        // Кнопка добавления
        document.getElementById('add-btn').addEventListener('click', () => {
            this.showEditModal();
        });
        
        // Закрытие модального окна
        document.querySelector('.close').addEventListener('click', () => {
            this.closeModal();
        });
        
        // Закрытие модального окна по клику вне его
        document.getElementById('edit-modal').addEventListener('click', (e) => {
            if (e.target.id === 'edit-modal') {
                this.closeModal();
            }
        });
    }
    
    async loadSection(section) {
        this.currentSection = section;
        this.currentItem = null;
        
        // Обновляем активный пункт меню
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');
        
        // Загружаем данные
        if (section === 'deals') {
            this.deals = await this.apiCall('get_deals');
            this.renderList('Сделки', this.deals);
        } else if (section === 'contacts') {
            this.contacts = await this.apiCall('get_contacts');
            this.renderList('Контакты', this.contacts);
        }
        
        // Показываем кнопку добавления
        document.getElementById('add-btn').style.display = 'block';
        
        // Очищаем содержимое
        document.getElementById('content-body').innerHTML = '<div class="empty-state">Выберите элемент из списка</div>';
        document.getElementById('content-title').textContent = 'Содержимое';
    }
    
    renderList(title, items) {
        document.getElementById('list-title').textContent = title;
        
        const listContent = document.getElementById('list-content');
        listContent.innerHTML = '';
        
        if (Object.keys(items).length === 0) {
            listContent.innerHTML = '<div class="empty-state">Нет элементов</div>';
            return;
        }
        
        Object.values(items).forEach(item => {
            const listItem = document.createElement('div');
            listItem.className = 'list-item';
            listItem.dataset.id = item.id;
            
            if (this.currentSection === 'deals') {
                listItem.textContent = item.name;
            } else {
                listItem.textContent = `${item.name} ${item.surname}`;
            }
            
            listItem.addEventListener('click', () => {
                this.selectItem(item.id);
            });
            
            listContent.appendChild(listItem);
        });
    }
    
    async selectItem(id) {
        // Обновляем активный элемент списка
        document.querySelectorAll('.list-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-id="${id}"]`).classList.add('active');
        
        // Загружаем детали элемента
        let item;
        if (this.currentSection === 'deals') {
            item = await this.apiCall('get_deal', {id});
        } else {
            item = await this.apiCall('get_contact', {id});
        }
        
        this.currentItem = item;
        this.renderDetails(item);
    }
    
    renderDetails(item) {
        const contentBody = document.getElementById('content-body');
        const contentTitle = document.getElementById('content-title');
        
        if (this.currentSection === 'deals') {
            contentTitle.textContent = `Сделка: ${item.name}`;
            
            contentBody.innerHTML = `
                <div style="margin-bottom: 20px;">
                    <button class="btn" onclick="app.showEditModal(${item.id})">Редактировать</button>
                    <button class="btn btn-danger" onclick="app.deleteItem(${item.id})">Удалить</button>
                </div>
                <table class="details-table">
                    <tr><th>ID сделки</th><td>${item.id}</td></tr>
                    <tr><th>Наименование</th><td>${item.name}</td></tr>
                    <tr><th>Сумма</th><td>${item.amount || 'Не указана'}</td></tr>
                    <tr><th>Контакты</th><td>${item.contact_names ? item.contact_names.join(', ') : 'Нет контактов'}</td></tr>
                </table>
            `;
        } else {
            contentTitle.textContent = `Контакт: ${item.name} ${item.surname}`;
            
            contentBody.innerHTML = `
                <div style="margin-bottom: 20px;">
                    <button class="btn" onclick="app.showEditModal(${item.id})">Редактировать</button>
                    <button class="btn btn-danger" onclick="app.deleteItem(${item.id})">Удалить</button>
                </div>
                <table class="details-table">
                    <tr><th>ID контакта</th><td>${item.id}</td></tr>
                    <tr><th>Имя</th><td>${item.name}</td></tr>
                    <tr><th>Фамилия</th><td>${item.surname || 'Не указана'}</td></tr>
                    <tr><th>Сделки</th><td>${item.deal_names ? item.deal_names.join(', ') : 'Нет сделок'}</td></tr>
                </table>
            `;
        }
    }
    
    async showEditModal(id = null) {
        const modal = document.getElementById('edit-modal');
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');
        
        let item = null;
        if (id) {
            if (this.currentSection === 'deals') {
                item = await this.apiCall('get_deal', {id});
            } else {
                item = await this.apiCall('get_contact', {id});
            }
        }
        
        if (this.currentSection === 'deals') {
            modalTitle.textContent = id ? 'Редактирование сделки' : 'Новая сделка';
            modalBody.innerHTML = await this.getDealForm(item);
        } else {
            modalTitle.textContent = id ? 'Редактирование контакта' : 'Новый контакт';
            modalBody.innerHTML = await this.getContactForm(item);
        }
        
        modal.style.display = 'block';
    }
    
    async getDealForm(deal) {
        // Загружаем список контактов для выбора
        if (Object.keys(this.contacts).length === 0) {
            this.contacts = await this.apiCall('get_contacts');
        }
        
        const contactsCheckboxes = Object.values(this.contacts).map(contact => {
            const checked = deal && deal.contacts.includes(contact.id) ? 'checked' : '';
            return `
                <div class="checkbox-item">
                    <input type="checkbox" id="contact_${contact.id}" value="${contact.id}" ${checked}>
                    <label for="contact_${contact.id}">${contact.name} ${contact.surname}</label>
                </div>
            `;
        }).join('');
        
        return `
            <form id="edit-form">
                <input type="hidden" id="item-id" value="${deal ? deal.id : 0}">
                
                <div class="form-group">
                    <label for="name">Наименование *</label>
                    <input type="text" id="name" value="${deal ? deal.name : ''}" required>
                </div>
                
                <div class="form-group">
                    <label for="amount">Сумма</label>
                    <input type="number" id="amount" value="${deal ? deal.amount || '' : ''}">
                </div>
                
                <div class="form-group">
                    <label>Контакты</label>
                    <div class="checkbox-group">
                        ${contactsCheckboxes || '<div class="empty-state">Нет доступных контактов</div>'}
                    </div>
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn btn-success">Сохранить</button>
                    <button type="button" class="btn" onclick="app.closeModal()">Отмена</button>
                </div>
            </form>
        `;
    }
    
    async getContactForm(contact) {
        // Загружаем список сделок для выбора
        if (Object.keys(this.deals).length === 0) {
            this.deals = await this.apiCall('get_deals');
        }
        
        const dealsCheckboxes = Object.values(this.deals).map(deal => {
            const checked = contact && contact.deals.includes(deal.id) ? 'checked' : '';
            return `
                <div class="checkbox-item">
                    <input type="checkbox" id="deal_${deal.id}" value="${deal.id}" ${checked}>
                    <label for="deal_${deal.id}">${deal.name}</label>
                </div>
            `;
        }).join('');
        
        return `
            <form id="edit-form">
                <input type="hidden" id="item-id" value="${contact ? contact.id : 0}">
                
                <div class="form-group">
                    <label for="name">Имя *</label>
                    <input type="text" id="name" value="${contact ? contact.name : ''}" required>
                </div>
                
                <div class="form-group">
                    <label for="surname">Фамилия</label>
                    <input type="text" id="surname" value="${contact ? contact.surname || '' : ''}">
                </div>
                
                <div class="form-group">
                    <label>Сделки</label>
                    <div class="checkbox-group">
                        ${dealsCheckboxes || '<div class="empty-state">Нет доступных сделок</div>'}
                    </div>
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn btn-success">Сохранить</button>
                    <button type="button" class="btn" onclick="app.closeModal()">Отмена</button>
                </div>
            </form>
        `;
    }
    
    closeModal() {
        document.getElementById('edit-modal').style.display = 'none';
    }
    
    async saveItem() {
        const form = document.getElementById('edit-form');
        const formData = new FormData(form);
        
        const id = parseInt(document.getElementById('item-id').value);
        const name = document.getElementById('name').value.trim();
        
        if (!name) {
            alert('Заполните обязательные поля');
            return;
        }
        
        let item = { id, name };
        
        if (this.currentSection === 'deals') {
            item.amount = parseFloat(document.getElementById('amount').value) || 0;
            item.contacts = Array.from(document.querySelectorAll('input[id^="contact_"]:checked'))
                .map(cb => parseInt(cb.value));
            
            const result = await this.apiCall('save_deal', { deal: item });
            if (result.success) {
                this.closeModal();
                this.loadSection('deals');
            }
        } else {
            item.surname = document.getElementById('surname').value.trim();
            item.deals = Array.from(document.querySelectorAll('input[id^="deal_"]:checked'))
                .map(cb => parseInt(cb.value));
            
            const result = await this.apiCall('save_contact', { contact: item });
            if (result.success) {
                this.closeModal();
                this.loadSection('contacts');
            }
        }
    }
    
    async deleteItem(id) {
        if (!confirm('Вы уверены, что хотите удалить этот элемент?')) {
            return;
        }
        
        let result;
        if (this.currentSection === 'deals') {
            result = await this.apiCall('delete_deal', { id });
        } else {
            result = await this.apiCall('delete_contact', { id });
        }
        
        if (result.success) {
            this.loadSection(this.currentSection);
        }
    }
    
    async apiCall(action, data = {}) {
        try {
            const response = await fetch('api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ action, ...data })
            });
            
            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            alert('Произошла ошибка при выполнении операции');
            return {};
        }
    }
}

// Инициализация приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', function() {
    window.app = new CRMApp();
    
    // Обработка отправки формы
    document.addEventListener('submit', (e) => {
        if (e.target.id === 'edit-form') {
            e.preventDefault();
            app.saveItem();
        }
    });
});
