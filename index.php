<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Управление сделками и контактами</title>
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
    <div class="container">
        <!-- Меню -->
        <div class="menu">
            <h2>Меню</h2>
            <div class="menu-item active" data-section="deals">Сделки</div>
            <div class="menu-item" data-section="contacts">Контакты</div>
        </div>
        
        <!-- Список -->
        <div class="list">
            <div class="list-header">
                <span id="list-title">Список</span>
            </div>
            <div id="list-content">
                <div class="empty-state">Выберите раздел</div>
            </div>
        </div>
        
        <!-- Содержимое -->
        <div class="content">
            <div class="content-header">
                <h2 id="content-title">Содержимое</h2>
                <div>
                    <button class="btn" id="add-btn" style="display: none;">Добавить</button>
                </div>
            </div>
            <div id="content-body">
                <div class="empty-state">Выберите элемент из списка</div>
            </div>
        </div>
    </div>
    
    <!-- Модальное окно для редактирования -->
    <div id="edit-modal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 id="modal-title">Редактирование</h3>
                <span class="close">&times;</span>
            </div>
            <div id="modal-body">
                <!-- Содержимое формы будет добавлено динамически -->
            </div>
        </div>
    </div>

    <script src="assets/js/script.js"></script>
</body>
</html>
