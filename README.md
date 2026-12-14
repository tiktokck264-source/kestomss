# Tauri + Angular

This template should help get you started developing with Tauri and Angular.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer) + [Angular Language Service](https://marketplace.visualstudio.com/items?itemName=Angular.ng-template).


## Обновление интерфейса КЭСТОМС

В этой версии заменён визуальный слой приложения на оформление из отдельных HTML-страниц: тёмный фон, звёздный эффект, фиолетовое свечение, карточки, таблицы расписания и домашние задания. Логика Angular, авторизация Supabase, загрузка/сохранение данных, отметка выполненных заданий и административные операции сохранены.

Запуск:
1. `npm install`
2. `npm start`

Сборка: `npm run build`

Страницы из HTML перенесены в Angular-шаблон, поэтому отдельные `index.html`, `page2.html` и `page3.html` не нужны: переключение разделов происходит внутри приложения без потери подключения к Supabase.
