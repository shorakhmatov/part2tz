-- Схема базы данных для CRM системы
-- Альтернативный вариант хранения данных (вместо PHP сессий)

-- Создание базы данных
CREATE DATABASE IF NOT EXISTS crm_system 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE crm_system;

-- Таблица сделок
CREATE TABLE deals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL COMMENT 'Наименование сделки (обязательное поле)',
    amount DECIMAL(10,2) DEFAULT NULL COMMENT 'Сумма сделки',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_name (name),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB COMMENT='Таблица сделок';

-- Таблица контактов
CREATE TABLE contacts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COMMENT 'Имя контакта (обязательное поле)',
    surname VARCHAR(100) DEFAULT NULL COMMENT 'Фамилия контакта',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_name (name),
    INDEX idx_surname (surname),
    INDEX idx_full_name (name, surname),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB COMMENT='Таблица контактов';

-- Связующая таблица для множественных связей сделка-контакт
CREATE TABLE deal_contacts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    deal_id INT NOT NULL,
    contact_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE,
    FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE,
    
    UNIQUE KEY unique_deal_contact (deal_id, contact_id),
    INDEX idx_deal_id (deal_id),
    INDEX idx_contact_id (contact_id)
) ENGINE=InnoDB COMMENT='Связующая таблица сделки-контакты (многие ко многим)';

-- Вставка тестовых данных
INSERT INTO deals (id, name, amount) VALUES
(1, 'Хотят люстру', 4000.00),
(14, 'Хотят светильник', 2500.00);

INSERT INTO contacts (id, name, surname) VALUES
(15, 'Иван', 'Петров'),
(25, 'Наталья', 'Сидорова');

INSERT INTO deal_contacts (deal_id, contact_id) VALUES
(1, 15),  -- Сделка "Хотят люстру" связана с Иваном Петровым
(1, 25),  -- Сделка "Хотят люстру" связана с Натальей Сидоровой
(14, 15); -- Сделка "Хотят светильник" связана с Иваном Петровым


-- Получить все сделки с контактами
SELECT 
    d.id as deal_id,
    d.name as deal_name,
    d.amount,
    GROUP_CONCAT(CONCAT(c.name, ' ', IFNULL(c.surname, '')) SEPARATOR ', ') as contacts
FROM deals d
LEFT JOIN deal_contacts dc ON d.id = dc.deal_id
LEFT JOIN contacts c ON dc.contact_id = c.id
GROUP BY d.id, d.name, d.amount
ORDER BY d.id;

-- Получить все контакты со сделками
SELECT 
    c.id as contact_id,
    c.name,
    c.surname,
    GROUP_CONCAT(d.name SEPARATOR ', ') as deals
FROM contacts c
LEFT JOIN deal_contacts dc ON c.id = dc.contact_id
LEFT JOIN deals d ON dc.deal_id = d.id
GROUP BY c.id, c.name, c.surname
ORDER BY c.id;

-- Получить детали конкретной сделки
SELECT 
    d.id,
    d.name,
    d.amount,
    c.id as contact_id,
    CONCAT(c.name, ' ', IFNULL(c.surname, '')) as contact_name
FROM deals d
LEFT JOIN deal_contacts dc ON d.id = dc.deal_id
LEFT JOIN contacts c ON dc.contact_id = c.id
WHERE d.id = 1;

-- Получить детали конкретного контакта
SELECT 
    c.id,
    c.name,
    c.surname,
    d.id as deal_id,
    d.name as deal_name
FROM contacts c
LEFT JOIN deal_contacts dc ON c.id = dc.contact_id
LEFT JOIN deals d ON dc.deal_id = d.id
WHERE c.id = 15;

-- Статистические запросы

-- Количество сделок по контактам
SELECT 
    c.id,
    CONCAT(c.name, ' ', IFNULL(c.surname, '')) as contact_name,
    COUNT(dc.deal_id) as deals_count,
    IFNULL(SUM(d.amount), 0) as total_amount
FROM contacts c
LEFT JOIN deal_contacts dc ON c.id = dc.contact_id
LEFT JOIN deals d ON dc.deal_id = d.id
GROUP BY c.id, c.name, c.surname
ORDER BY deals_count DESC;

-- Количество контактов по сделкам
SELECT 
    d.id,
    d.name as deal_name,
    d.amount,
    COUNT(dc.contact_id) as contacts_count
FROM deals d
LEFT JOIN deal_contacts dc ON d.id = dc.deal_id
GROUP BY d.id, d.name, d.amount
ORDER BY contacts_count DESC;

-- Процедуры для управления связями

DELIMITER //

-- Процедура для добавления связи сделка-контакт
CREATE PROCEDURE AddDealContact(
    IN p_deal_id INT,
    IN p_contact_id INT
)
BEGIN
    INSERT IGNORE INTO deal_contacts (deal_id, contact_id) 
    VALUES (p_deal_id, p_contact_id);
END //

-- Процедура для удаления связи сделка-контакт
CREATE PROCEDURE RemoveDealContact(
    IN p_deal_id INT,
    IN p_contact_id INT
)
BEGIN
    DELETE FROM deal_contacts 
    WHERE deal_id = p_deal_id AND contact_id = p_contact_id;
END //

-- Процедура для обновления связей сделки
CREATE PROCEDURE UpdateDealContacts(
    IN p_deal_id INT,
    IN p_contact_ids TEXT
)
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE contact_id INT;
    DECLARE cur CURSOR FOR 
        SELECT CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(p_contact_ids, ',', numbers.n), ',', -1) AS UNSIGNED) as contact_id
        FROM (SELECT 1 n UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) numbers
        WHERE CHAR_LENGTH(p_contact_ids) - CHAR_LENGTH(REPLACE(p_contact_ids, ',', '')) >= numbers.n - 1;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    
    -- Удаляем все существующие связи для данной сделки
    DELETE FROM deal_contacts WHERE deal_id = p_deal_id;
    
    -- Добавляем новые связи
    IF p_contact_ids IS NOT NULL AND p_contact_ids != '' THEN
        OPEN cur;
        read_loop: LOOP
            FETCH cur INTO contact_id;
            IF done THEN
                LEAVE read_loop;
            END IF;
            INSERT IGNORE INTO deal_contacts (deal_id, contact_id) VALUES (p_deal_id, contact_id);
        END LOOP;
        CLOSE cur;
    END IF;
END //

DELIMITER ;

-- Создание индексов для оптимизации производительности
CREATE INDEX idx_deal_contacts_deal_id ON deal_contacts(deal_id);
CREATE INDEX idx_deal_contacts_contact_id ON deal_contacts(contact_id);
CREATE INDEX idx_deals_name ON deals(name);
CREATE INDEX idx_contacts_name_surname ON contacts(name, surname);

-- Представление сделок с контактами
CREATE VIEW deals_with_contacts AS
SELECT 
    d.id,
    d.name,
    d.amount,
    d.created_at,
    d.updated_at,
    GROUP_CONCAT(
        CONCAT('{"id":', c.id, ',"name":"', c.name, '","surname":"', IFNULL(c.surname, ''), '"}')
        SEPARATOR ','
    ) as contacts_json,
    COUNT(c.id) as contacts_count
FROM deals d
LEFT JOIN deal_contacts dc ON d.id = dc.deal_id
LEFT JOIN contacts c ON dc.contact_id = c.id
GROUP BY d.id, d.name, d.amount, d.created_at, d.updated_at;

-- Представление контактов со сделками
CREATE VIEW contacts_with_deals AS
SELECT 
    c.id,
    c.name,
    c.surname,
    c.created_at,
    c.updated_at,
    GROUP_CONCAT(
        CONCAT('{"id":', d.id, ',"name":"', d.name, '","amount":', IFNULL(d.amount, 0), '}')
        SEPARATOR ','
    ) as deals_json,
    COUNT(d.id) as deals_count
FROM contacts c
LEFT JOIN deal_contacts dc ON c.id = dc.contact_id
LEFT JOIN deals d ON dc.deal_id = d.id
GROUP BY c.id, c.name, c.surname, c.created_at, c.updated_at;
