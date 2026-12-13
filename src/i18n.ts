const d = {
  ru: { home: 'Главная', search: 'Поиск', settings: 'Настройки', apps: 'Ваши приложения', cont: 'Продолжить просмотр', lib: 'Локальная медиатека', favs: 'Избранное',
    movies: 'Фильмы и сериалы', yt: 'YouTube и видео', feat: 'Рекомендуемое', addApp: 'Добавить программу', addUrl: 'Добавить сайт', addVideo: 'Добавить видео', addFolder: 'Добавить папку',
    emptyApps: 'Добавьте программу или сайт', emptyLib: 'Добавьте видеофайлы или папку с видео', emptyCont: 'Здесь появятся видео, которые вы начали смотреть', emptyFav: 'Отметьте карточки как избранное через меню (Пробел или правый клик)',
    emptyMovies: 'Каталог не подключён. Онлайн-источники — в разработке', emptyYt: 'Добавьте YouTube-каналы и ссылки как сайты — они появятся в «Ваши приложения»', emptyFeat: 'Рекомендации появятся после подключения источника — в разработке',
    nothing: 'Ничего не найдено', q: 'Искать приложения, видео, избранное…', open: 'Открыть', openExt: 'Открыть во внешнем плеере', fav: 'В избранное', unfav: 'Убрать из избранного', rename: 'Изменить', remove: 'Убрать из списка', left: 'Сдвинуть влево', right: 'Сдвинуть вправо', cancel: 'Отмена', save: 'Сохранить', yes: 'Да, подтверждаю', missing: 'не найдено' },
  en: { home: 'Home', search: 'Search', settings: 'Settings', apps: 'Your apps', cont: 'Continue watching', lib: 'Local library', favs: 'Favorites',
    movies: 'Movies & series', yt: 'YouTube & video', feat: 'Featured', addApp: 'Add program', addUrl: 'Add website', addVideo: 'Add videos', addFolder: 'Add folder',
    emptyApps: 'Add a program or a website', emptyLib: 'Add video files or a folder', emptyCont: 'Videos you start watching will appear here', emptyFav: 'Mark cards as favorite from the menu (Space or right click)',
    emptyMovies: 'No catalog connected. Online sources are in development', emptyYt: 'Add YouTube channels and links as websites — they appear in Your apps', emptyFeat: 'Recommendations appear once a source is connected — in development',
    nothing: 'Nothing found', q: 'Search apps, videos, favorites…', open: 'Open', openExt: 'Open in external player', fav: 'Add to favorites', unfav: 'Remove from favorites', rename: 'Edit', remove: 'Remove from list', left: 'Move left', right: 'Move right', cancel: 'Cancel', save: 'Save', yes: 'Yes, confirm', missing: 'not found' }
}
export type Dict = typeof d.ru
export const T = (lang: 'ru' | 'en'): Dict => d[lang]
