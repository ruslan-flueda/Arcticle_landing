# Arcticle · 0.7.3

Открой эту папку в VS Code и запусти [index.html](index.html) через **Open with Live Server**. Для просмотра без сервера достаточно открыть файл в браузере. Страницы, стили, шрифты и видео работают с диска. Сборка не нужна.

## Где править

| Что меняешь | Файл и селектор |
| --- | --- |
| Главная, тексты и порядок секций | [index.html](index.html) |
| Первый экран, реплики, видео, возможности | [home.css](styles/pages/home.css) · `.hero`, `.problems`, `.demo`, `.features` |
| «О проекте», размеры заголовков и фиксация логотипа | [about.html](about.html) и [about.css](styles/pages/about.css) · `.about h1, .about h2`, `.about__logo` |
| Вопросы и ответы | [faq.html](faq.html), [faq.css](styles/pages/faq.css), [faq.js](scripts/faq.js) |
| Цвета, размеры, шрифты | [tokens.css](styles/tokens.css) и [base.css](styles/base.css) |
| Закреплённая шапка | [components.css](styles/components.css) · `.header`; высота в [tokens.css](styles/tokens.css) · `--header-height` |
| Общие заголовки, описания и кнопки | [components.css](styles/components.css) · `.section-title`, `.lead`, `.button--primary` |
| Чёрный блок, форма и диалог на всех страницах | Начало [early-access.js](scripts/early-access.js) и [access.css](styles/access.css) |
| Анимации, физика и видео | [motion.js](scripts/motion.js), [stickers.js](scripts/stickers.js), [video.js](scripts/video.js) |

Редактируй файлы прямо здесь. Сохрани изменения через ⌘S и обнови страницу, если открыл её с диска. При переезде из старого проекта открой новую папку целиком. Старые автономные HTML не получают правки автоматически.

## Перед публикацией

Для статического хостинга достаточно трёх HTML в корне и каталогов `assets`, `styles`, `scripts`. Оба шрифта входят в репозиторий. Перед распространением публичных копий проверь условия лицензии Winter Sans.

Форма работает в демонстрационном режиме. Email не отправляется и не сохраняется кодом сайта. Без JavaScript основной текст и навигация доступны, вместо формы выводится подсказка. Встроенное видео с автозапуском не останавливается по клику. Системное уменьшение движения отключает автозапуск. Визуальная проверка в браузере и на телефоне остаётся открытой.

## Для разработки

Настройки [Prettier](.prettierrc.json) рассчитаны на отступ в два пробела и длину строки 96 символов. Форматирование в VS Code работает через расширение Prettier. Проект не требует установки пакетов для запуска.

- [Устройство и проверки](docs/architecture.md)
- [Фреймы Figma и уточнения](docs/design.md)
- [Как оставить комментарии](review/README.md)
- [История версий](CHANGELOG.md)
