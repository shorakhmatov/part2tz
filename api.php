<?php

session_start();

// Инициализация данных в сессии, если их нет
if (!isset($_SESSION['deals'])) {
    $_SESSION['deals'] = [
        1 => [
            'id' => 1,
            'name' => 'Пока думают',
            'amount' => 4000,
            'contacts' => [15, 25]
        ],
        2 => [
            'id' => 2,
            'name' => 'Хотят люстру',
            'amount' => 0,
            'contacts' => [15, 25]
        ],
        14 => [
            'id' => 14,
            'name' => 'Хотят светильник',
            'amount' => 2500,
            'contacts' => [15]
        ]
    ];
}

if (!isset($_SESSION['contacts'])) {
    $_SESSION['contacts'] = [
        10 => [
            'id' => 10,
            'name' => 'Василий',
            'surname' => 'Иванов',
            'deals' => []
        ],
        15 => [
            'id' => 15,
            'name' => 'Иван',
            'surname' => 'Петров',
            'deals' => [1, 2, 14]
        ],
        25 => [
            'id' => 25,
            'name' => 'Наталья',
            'surname' => 'Сидорова',
            'deals' => [1, 2]
        ]
    ];
}

// Обработка только POST запросов
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

// Получение и декодирование JSON данных
$input = json_decode(file_get_contents('php://input'), true);
$action = $input['action'] ?? '';

// Обработка различных действий
switch ($action) {
    case 'get_deals':
        echo json_encode($_SESSION['deals']);
        break;
        
    case 'get_contacts':
        echo json_encode($_SESSION['contacts']);
        break;
        
    case 'get_deal':
        $id = (int)$input['id'];
        if (isset($_SESSION['deals'][$id])) {
            $deal = $_SESSION['deals'][$id];
            $deal['contact_names'] = [];
            foreach ($deal['contacts'] as $contactId) {
                if (isset($_SESSION['contacts'][$contactId])) {
                    $contact = $_SESSION['contacts'][$contactId];
                    $deal['contact_names'][] = $contact['name'] . ' ' . $contact['surname'];
                }
            }
            echo json_encode($deal);
        } else {
            echo json_encode(['error' => 'Deal not found']);
        }
        break;
        
    case 'get_contact':
        $id = (int)$input['id'];
        if (isset($_SESSION['contacts'][$id])) {
            $contact = $_SESSION['contacts'][$id];
            $contact['deal_names'] = [];
            foreach ($contact['deals'] as $dealId) {
                if (isset($_SESSION['deals'][$dealId])) {
                    $contact['deal_names'][] = $_SESSION['deals'][$dealId]['name'];
                }
            }
            echo json_encode($contact);
        } else {
            echo json_encode(['error' => 'Contact not found']);
        }
        break;
        
    case 'save_deal':
        $deal = $input['deal'];
        $id = (int)$deal['id'];
        
        if ($id === 0) {
            // Создание новой сделки
            $id = max(array_keys($_SESSION['deals'])) + 1;
            $deal['id'] = $id;
        }
        
        // Обновление связей с контактами
        $oldContacts = $_SESSION['deals'][$id]['contacts'] ?? [];
        $newContacts = $deal['contacts'] ?? [];
        
        // Удаляем старые связи
        foreach ($oldContacts as $contactId) {
            if (isset($_SESSION['contacts'][$contactId]) && isset($_SESSION['contacts'][$contactId]['deals'])) {
                $_SESSION['contacts'][$contactId]['deals'] = array_values(array_diff(
                    $_SESSION['contacts'][$contactId]['deals'], 
                    [$id]
                ));
            }
        }
        
        // Добавляем новые связи
        foreach ($newContacts as $contactId) {
            if (isset($_SESSION['contacts'][$contactId])) {
                if (!isset($_SESSION['contacts'][$contactId]['deals'])) {
                    $_SESSION['contacts'][$contactId]['deals'] = [];
                }
                if (!in_array($id, $_SESSION['contacts'][$contactId]['deals'])) {
                    $_SESSION['contacts'][$contactId]['deals'][] = $id;
                }
            }
        }
        
        $_SESSION['deals'][$id] = $deal;
        echo json_encode(['success' => true, 'id' => $id]);
        break;
        
    case 'save_contact':
        $contact = $input['contact'];
        $id = (int)$contact['id'];
        
        if ($id === 0) {
            // Создание нового контакта
            $id = max(array_keys($_SESSION['contacts'])) + 1;
            $contact['id'] = $id;
        }
        
        // Обновление связей со сделками
        $oldDeals = $_SESSION['contacts'][$id]['deals'] ?? [];
        $newDeals = $contact['deals'] ?? [];
        
        // Удаляем старые связи
        foreach ($oldDeals as $dealId) {
            if (isset($_SESSION['deals'][$dealId]) && isset($_SESSION['deals'][$dealId]['contacts'])) {
                $_SESSION['deals'][$dealId]['contacts'] = array_values(array_diff(
                    $_SESSION['deals'][$dealId]['contacts'], 
                    [$id]
                ));
            }
        }
        
        // Добавляем новые связи
        foreach ($newDeals as $dealId) {
            if (isset($_SESSION['deals'][$dealId])) {
                if (!isset($_SESSION['deals'][$dealId]['contacts'])) {
                    $_SESSION['deals'][$dealId]['contacts'] = [];
                }
                if (!in_array($id, $_SESSION['deals'][$dealId]['contacts'])) {
                    $_SESSION['deals'][$dealId]['contacts'][] = $id;
                }
            }
        }
        
        $_SESSION['contacts'][$id] = $contact;
        echo json_encode(['success' => true, 'id' => $id]);
        break;
        
    case 'delete_deal':
        $id = (int)$input['id'];
        if (isset($_SESSION['deals'][$id])) {
            // Удаляем связи с контактами
            if (isset($_SESSION['deals'][$id]['contacts']) && is_array($_SESSION['deals'][$id]['contacts'])) {
                foreach ($_SESSION['deals'][$id]['contacts'] as $contactId) {
                    if (isset($_SESSION['contacts'][$contactId]) && isset($_SESSION['contacts'][$contactId]['deals'])) {
                        $_SESSION['contacts'][$contactId]['deals'] = array_values(array_diff(
                            $_SESSION['contacts'][$contactId]['deals'], 
                            [$id]
                        ));
                    }
                }
            }
            unset($_SESSION['deals'][$id]);
            echo json_encode(['success' => true]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Сделка не найдена']);
        }
        break;
        
    case 'delete_contact':
        $id = (int)$input['id'];
        if (isset($_SESSION['contacts'][$id])) {
            // Удаляем связи со сделками
            if (isset($_SESSION['contacts'][$id]['deals']) && is_array($_SESSION['contacts'][$id]['deals'])) {
                foreach ($_SESSION['contacts'][$id]['deals'] as $dealId) {
                    if (isset($_SESSION['deals'][$dealId]) && isset($_SESSION['deals'][$dealId]['contacts'])) {
                        $_SESSION['deals'][$dealId]['contacts'] = array_values(array_diff(
                            $_SESSION['deals'][$dealId]['contacts'], 
                            [$id]
                        ));
                    }
                }
            }
            unset($_SESSION['contacts'][$id]);
            echo json_encode(['success' => true]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Контакт не найден']);
        }
        break;
        
    default:
        http_response_code(400);
        echo json_encode(['error' => 'Unknown action']);
        break;
}
?>
