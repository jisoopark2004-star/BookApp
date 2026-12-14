// ============================================================
//  BookApp — электронная библиотека
//  Авторы: Хасанова Джамиля, Мамашаева Анеля
//
//  Что умеет приложение:
//   1) Главная страница с названием и переходом в каталог
//   2) Каталог книг с обложками (карточки)
//   3) Поиск по названию и по автору
//   4) Чтение книги: размер шрифта, редактирование и вставка текста
//   5) Озвучка текста (синтез речи) с паузой и выбором скорости
//   6) Комментарии под текстом книги
//   7) Три темы оформления для всего приложения: светлая, бумага, тёмная
//   8) Добавление книги с обложкой из галереи, редактирование, удаление
//   9) Данные сохраняются в памяти телефона (AsyncStorage)
// ============================================================

import React, { useState, useEffect, useMemo, useRef, useContext, createContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

// ---------- Константы ----------

// Ключи, под которыми данные лежат в памяти телефона
const STORAGE_KEY = 'bookapp_books_v2';
const OLD_STORAGE_KEY = 'bookapp_books_v1'; // старая версия (для переноса данных)
const THEME_KEY = 'bookapp_theme';

// Три темы оформления. Цвета собраны в одном месте, чтобы легко менять дизайн.
const THEMES = {
  light: {
    name: 'Светлая',
    bg: '#FAF7F2',
    card: '#FFFFFF',
    text: '#2B2233',
    muted: '#7C7387',
    border: '#E4DCEA',
    primary: '#7B4B94',
    primaryLight: '#EFE5F5',
    onPrimary: '#FFFFFF',
    danger: '#C0392B',
    statusBar: 'dark',
  },
  paper: {
    name: 'Бумага',
    bg: '#F1E7D0',
    card: '#F8F1E0',
    text: '#4B3B2A',
    muted: '#8A7A63',
    border: '#DCCFB3',
    primary: '#8B5A2B',
    primaryLight: '#EADBBD',
    onPrimary: '#FFFFFF',
    danger: '#B03A2E',
    statusBar: 'dark',
  },
  dark: {
    name: 'Тёмная',
    bg: '#15141A',
    card: '#1F1E26',
    text: '#E6E3EC',
    muted: '#9A95A6',
    border: '#34323E',
    primary: '#B48BD0',
    primaryLight: '#2D2538',
    onPrimary: '#1A1320',
    danger: '#E26D5C',
    statusBar: 'light',
  },
};

// Цвета автоматических обложек (если пользователь не выбрал картинку)
const COVER_COLORS = ['#7B4B94', '#2E7D6B', '#C0603A', '#3A6EA5', '#B8860B', '#A23B5C'];

// Скорости озвучки
const SPEEDS = [0.8, 1.0, 1.25, 1.5];

// Стихи Пушкина (общественное достояние) — пример текста для чтения
const PUSHKIN_TEXT = `Я помню чудное мгновенье

Я помню чудное мгновенье:
Передо мной явилась ты,
Как мимолетное виденье,
Как гений чистой красоты.

В томленьях грусти безнадежной,
В тревогах шумной суеты,
Звучал мне долго голос нежный
И снились милые черты.

Шли годы. Бурь порыв мятежный
Рассеял прежние мечты,
И я забыл твой голос нежный,
Твои небесные черты.

В глуши, во мраке заточенья
Тянулись тихо дни мои
Без божества, без вдохновенья,
Без слез, без жизни, без любви.

Душе настало пробужденье:
И вот опять явилась ты,
Как мимолетное виденье,
Как гений чистой красоты.

И сердце бьется в упоенье,
И для него воскресли вновь
И божество, и вдохновенье,
И жизнь, и слезы, и любовь.


Я вас любил

Я вас любил: любовь еще, быть может,
В душе моей угасла не совсем;
Но пусть она вас больше не тревожит;
Я не хочу печалить вас ничем.
Я вас любил безмолвно, безнадежно,
То робостью, то ревностью томим;
Я вас любил так искренно, так нежно,
Как дай вам Бог любимой быть другим.


На холмах Грузии лежит ночная мгла

На холмах Грузии лежит ночная мгла;
Передо мною шумит Арагва.
Мне грустно и легко; печаль моя светла;
Печаль моя полна тобою,
Тобой, одной тобой... Унынья моего
Ничто не мучит, не тревожит,
И сердце вновь горит и любит — оттого,
Что не любить оно не может.`;

// Книги, которые показываются при первом запуске
const START_BOOKS = [
  {
    id: 'pushkin1',
    title: 'Стихотворения',
    author: 'Александр Пушкин',
    year: '1829',
    description: 'Три известных стихотворения о любви. Нажмите «Читать», чтобы открыть текст.',
    cover: '',
    text: PUSHKIN_TEXT,
    comments: [],
  },
  {
    id: '1',
    title: 'Слова назидания',
    author: 'Абай Кунанбаев',
    year: '1904',
    description: 'Сборник философских размышлений о человеке, знании и морали.',
    cover: '',
    text: '',
    comments: [],
  },
  {
    id: '2',
    title: 'Путь Абая',
    author: 'Мухтар Ауэзов',
    year: '1942',
    description: 'Роман-эпопея о жизни и творчестве великого казахского поэта.',
    cover: '',
    text: '',
    comments: [],
  },
];

// ---------- Тема приложения (контекст) ----------
// Контекст позволяет любому экрану получить текущие цвета и стили.

const ThemeContext = createContext(null);

function useTheme() {
  return useContext(ThemeContext);
}

// ---------- Вспомогательные функции ----------

// Делит текст на небольшие куски для озвучки (длинный текст читается по частям)
function splitIntoChunks(text, maxLen = 800) {
  const pieces = text.match(/[^.!?…\n]+[.!?…]*/g) || [text];
  const chunks = [];
  let current = '';
  for (const piece of pieces) {
    const p = piece.trim();
    if (!p) continue;
    if ((current + ' ' + p).length > maxLen && current) {
      chunks.push(current);
      current = p;
    } else {
      current = current ? current + ' ' + p : p;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

// Определяем язык озвучки по буквам текста
function detectLanguage(text) {
  return /[а-яёәіңғүұқөһ]/i.test(text) ? 'ru-RU' : 'en-US';
}

// Дата и время для комментария
function nowString() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---------- Корневой компонент: подключает тему ----------

export default function App() {
  const [themeName, setThemeName] = useState('light');

  // Читаем сохранённую тему
  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then((saved) => {
        if (saved && THEMES[saved]) setThemeName(saved);
      })
      .catch(() => {});
  }, []);

  function changeTheme(name) {
    setThemeName(name);
    AsyncStorage.setItem(THEME_KEY, name).catch(() => {});
  }

  const C = THEMES[themeName];
  // Стили пересоздаются только при смене темы
  const styles = useMemo(() => makeStyles(C), [themeName]);
  const value = useMemo(() => ({ C, styles, themeName, changeTheme }), [themeName]);

  return (
    <ThemeContext.Provider value={value}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <StatusBar style={C.statusBar} />
          <Library />
        </SafeAreaView>
      </SafeAreaProvider>
    </ThemeContext.Provider>
  );
}

// ---------- Библиотека: хранит книги и переключает экраны ----------

function Library() {
  const { styles } = useTheme();
  const [books, setBooks] = useState([]); // все книги
  const [loaded, setLoaded] = useState(false); // загрузились ли данные
  const [tab, setTab] = useState('home'); // 'home' | 'catalog' | 'add'
  const [editingBook, setEditingBook] = useState(null); // книга в режиме редактирования
  const [readingId, setReadingId] = useState(null); // id книги, которую читают

  // При запуске читаем книги из памяти
  useEffect(() => {
    async function loadBooks() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          setBooks(JSON.parse(saved));
        } else {
          // Если есть данные старой версии — переносим их и добавляем книгу для чтения
          const old = await AsyncStorage.getItem(OLD_STORAGE_KEY);
          if (old) {
            const oldBooks = JSON.parse(old).map((b) => ({ cover: '', text: '', comments: [], ...b }));
            setBooks([START_BOOKS[0], ...oldBooks]);
          } else {
            setBooks(START_BOOKS);
          }
        }
      } catch (e) {
        setBooks(START_BOOKS);
      }
      setLoaded(true);
    }
    loadBooks();
  }, []);

  // Каждый раз, когда список меняется, сохраняем его в память
  useEffect(() => {
    if (loaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(books)).catch(() => {});
    }
  }, [books, loaded]);

  // ----- Действия с книгами -----

  function saveBook(data) {
    if (editingBook) {
      setBooks(books.map((b) => (b.id === editingBook.id ? { ...b, ...data } : b)));
    } else {
      setBooks([{ id: String(Date.now()), comments: [], ...data }, ...books]);
    }
    setEditingBook(null);
    setTab('catalog');
  }

  // Изменить часть данных книги (например, текст или комментарии)
  function updateBook(id, patch) {
    setBooks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function deleteBook(id) {
    setBooks(books.filter((b) => b.id !== id));
  }

  function startEdit(book) {
    setReadingId(null);
    setEditingBook(book);
    setTab('add');
  }

  function openTab(name) {
    setEditingBook(null);
    setReadingId(null);
    setTab(name);
  }

  const readingBook = readingId ? books.find((b) => b.id === readingId) : null;

  return (
    <>
      <View style={styles.content}>
        {readingBook ? (
          <ReaderScreen
            key={readingBook.id}
            book={readingBook}
            onUpdate={(patch) => updateBook(readingBook.id, patch)}
            onClose={() => setReadingId(null)}
          />
        ) : (
          <>
            {tab === 'home' && <HomeScreen count={books.length} onOpenCatalog={() => openTab('catalog')} />}
            {tab === 'catalog' && (
              <CatalogScreen
                books={books}
                onRead={(b) => setReadingId(b.id)}
                onEdit={startEdit}
                onDelete={deleteBook}
              />
            )}
            {tab === 'add' && (
              <BookFormScreen
                key={editingBook ? editingBook.id : 'new'}
                book={editingBook}
                onSave={saveBook}
                onCancel={() => openTab('catalog')}
              />
            )}
          </>
        )}
      </View>

      {/* Нижняя панель навигации */}
      <View style={styles.tabBar}>
        <TabButton label="Главная" icon="🏠" active={!readingBook && tab === 'home'} onPress={() => openTab('home')} />
        <TabButton label="Каталог" icon="📚" active={readingBook ? true : tab === 'catalog'} onPress={() => openTab('catalog')} />
        <TabButton
          label={editingBook ? 'Изменить' : 'Добавить'}
          icon="➕"
          active={!readingBook && tab === 'add'}
          onPress={() => openTab('add')}
        />
      </View>
    </>
  );
}

// ---------- Кнопка нижней панели ----------

function TabButton({ label, icon, active, onPress }) {
  const { styles } = useTheme();
  return (
    <TouchableOpacity style={styles.tabButton} onPress={onPress}>
      <Text style={styles.tabIcon}>{icon}</Text>
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ---------- Переключатель темы ----------

function ThemePicker() {
  const { C, styles, themeName, changeTheme } = useTheme();
  return (
    <View style={styles.themeRow}>
      {Object.keys(THEMES).map((key) => {
        const t = THEMES[key];
        const active = key === themeName;
        return (
          <TouchableOpacity
            key={key}
            onPress={() => changeTheme(key)}
            style={[styles.themeChip, { backgroundColor: t.bg, borderColor: active ? C.primary : C.border }, active && styles.themeChipActive]}
          >
            <Text style={{ color: t.text, fontWeight: '600', fontSize: 13 }}>{t.name}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ---------- Обложка книги ----------
// Если у книги есть картинка — показываем её, иначе рисуем цветную обложку.

function Cover({ book, width, height }) {
  const { styles } = useTheme();
  if (book.cover) {
    return <Image source={{ uri: book.cover }} style={[styles.coverImage, { width, height }]} resizeMode="cover" />;
  }
  // Цвет выбираем по сумме кодов букв названия, чтобы у книги он всегда был один и тот же
  let sum = 0;
  for (let i = 0; i < book.title.length; i++) sum += book.title.charCodeAt(i);
  const color = COVER_COLORS[sum % COVER_COLORS.length];

  return (
    <View style={[styles.coverImage, styles.coverGenerated, { width, height, backgroundColor: color }]}>
      <Text style={[styles.coverLetter, { fontSize: width * 0.45 }]}>{book.title.trim().charAt(0).toUpperCase()}</Text>
      <Text style={[styles.coverTitle, { fontSize: Math.max(9, width * 0.13) }]} numberOfLines={3}>
        {book.title}
      </Text>
    </View>
  );
}

// ---------- Экран 1: Главная ----------

function HomeScreen({ count, onOpenCatalog }) {
  const { styles } = useTheme();
  return (
    <ScrollView contentContainerStyle={styles.homeContainer}>
      <View style={styles.logo}>
        <Text style={styles.logoEmoji}>📖</Text>
      </View>
      <Text style={styles.appName}>BookApp</Text>
      <Text style={styles.homeText}>
        Электронная библиотека: читайте и слушайте книги, добавляйте свои, оставляйте комментарии.
      </Text>
      <Text style={styles.counter}>Книг в библиотеке: {count}</Text>
      <TouchableOpacity style={styles.primaryButton} onPress={onOpenCatalog}>
        <Text style={styles.primaryButtonText}>Открыть каталог</Text>
      </TouchableOpacity>

      <Text style={styles.themeTitle}>Оформление</Text>
      <ThemePicker />
    </ScrollView>
  );
}

// ---------- Экран 2: Каталог + поиск ----------

function CatalogScreen({ books, onRead, onEdit, onDelete }) {
  const { C, styles } = useTheme();
  const [query, setQuery] = useState('');

  // Ищем текст в названии ИЛИ в имени автора
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
  }, [books, query]);

  return (
    <View style={styles.flex}>
      <Text style={styles.screenTitle}>Каталог</Text>
      <TextInput
        style={styles.search}
        placeholder="🔍 Поиск по названию или автору"
        placeholderTextColor={C.muted}
        value={query}
        onChangeText={setQuery}
      />
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {books.length === 0 ? 'Библиотека пуста. Добавьте первую книгу!' : 'Ничего не найдено'}
          </Text>
        }
        renderItem={({ item }) => <BookCard book={item} onRead={onRead} onEdit={onEdit} onDelete={onDelete} />}
      />
    </View>
  );
}

// ---------- Карточка книги ----------

function BookCard({ book, onRead, onEdit, onDelete }) {
  const { C, styles } = useTheme();
  // Подтверждение удаления: первое нажатие просит подтвердить, второе удаляет
  const [confirming, setConfirming] = useState(false);
  const commentsCount = (book.comments || []).length;

  return (
    <View style={styles.card}>
      <View style={styles.cardRow}>
        <TouchableOpacity onPress={() => onRead(book)}>
          <Cover book={book} width={84} height={120} />
        </TouchableOpacity>

        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{book.title}</Text>
          <Text style={styles.cardAuthor}>
            {book.author}
            {book.year ? ` · ${book.year}` : ''}
          </Text>
          {!!book.description && (
            <Text style={styles.cardDesc} numberOfLines={3}>
              {book.description}
            </Text>
          )}
          {commentsCount > 0 && <Text style={styles.cardMeta}>💬 Комментариев: {commentsCount}</Text>}
        </View>
      </View>

      <View style={styles.cardButtons}>
        <TouchableOpacity style={[styles.smallButton, styles.readButton]} onPress={() => onRead(book)}>
          <Text style={[styles.smallButtonText, { color: C.onPrimary }]}>📖 Читать</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.smallButton} onPress={() => onEdit(book)}>
          <Text style={styles.smallButtonText}>Изменить</Text>
        </TouchableOpacity>

        {confirming ? (
          <>
            <TouchableOpacity style={[styles.smallButton, styles.dangerButton]} onPress={() => onDelete(book.id)}>
              <Text style={[styles.smallButtonText, { color: '#fff' }]}>Да, удалить</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.smallButton} onPress={() => setConfirming(false)}>
              <Text style={styles.smallButtonText}>Отмена</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity style={styles.smallButton} onPress={() => setConfirming(true)}>
            <Text style={[styles.smallButtonText, { color: C.danger }]}>Удалить</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ---------- Экран 3: Чтение книги ----------
// Здесь: чтение, редактирование текста, озвучка, комментарии.

function ReaderScreen({ book, onUpdate, onClose }) {
  const { C, styles, themeName, changeTheme } = useTheme();

  const [fontSize, setFontSize] = useState(18); // размер шрифта
  const [editing, setEditing] = useState(false); // режим редактирования текста
  const [draft, setDraft] = useState(''); // черновик текста при редактировании
  const [commentText, setCommentText] = useState(''); // новый комментарий

  // ----- Озвучка -----
  const [speech, setSpeech] = useState('idle'); // 'idle' | 'playing' | 'paused'
  const [speedIndex, setSpeedIndex] = useState(1); // выбранная скорость
  const speechRef = useRef('idle'); // то же состояние, но доступное внутри колбэков
  const chunkIndexRef = useRef(0); // номер куска, который читается
  const sessionRef = useRef(0); // номер сеанса озвучки (чтобы старые колбэки не мешали)
  const speedRef = useRef(1.0);
  speedRef.current = SPEEDS[speedIndex];

  function setSpeechState(value) {
    speechRef.current = value;
    setSpeech(value);
  }

  // Читаем куски текста по очереди, начиная с номера i
  function speakFrom(chunks, i, session) {
    if (session !== sessionRef.current) return;
    if (i >= chunks.length) {
      chunkIndexRef.current = 0;
      setSpeechState('idle');
      return;
    }
    chunkIndexRef.current = i;
    Speech.speak(chunks[i], {
      language: detectLanguage(chunks[i]),
      rate: speedRef.current,
      onDone: () => {
        if (speechRef.current === 'playing') speakFrom(chunks, i + 1, session);
      },
      onError: () => {
        if (session === sessionRef.current) setSpeechState('idle');
      },
    });
  }

  function playSpeech() {
    const chunks = splitIntoChunks(book.text || '');
    if (chunks.length === 0) return;
    sessionRef.current += 1;
    setSpeechState('playing');
    speakFrom(chunks, speech === 'paused' ? chunkIndexRef.current : 0, sessionRef.current);
  }

  function pauseSpeech() {
    sessionRef.current += 1; // старый колбэк больше ничего не запустит
    setSpeechState('paused');
    Speech.stop();
  }

  function stopSpeech() {
    sessionRef.current += 1;
    chunkIndexRef.current = 0;
    setSpeechState('idle');
    Speech.stop();
  }

  // Когда выходим с экрана чтения — останавливаем озвучку
  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      Speech.stop();
    };
  }, []);

  // ----- Редактирование текста -----

  function startEditing() {
    stopSpeech();
    setDraft(book.text || '');
    setEditing(true);
  }

  function saveText() {
    onUpdate({ text: draft.trim() });
    setEditing(false);
  }

  // ----- Комментарии -----

  const comments = book.comments || [];

  function addComment() {
    const t = commentText.trim();
    if (!t) return;
    onUpdate({ comments: [...comments, { id: String(Date.now()), text: t, date: nowString() }] });
    setCommentText('');
  }

  function deleteComment(id) {
    onUpdate({ comments: comments.filter((c) => c.id !== id) });
  }

  // Переключатель темы: светлая → бумага → тёмная → светлая
  function nextTheme() {
    const keys = Object.keys(THEMES);
    changeTheme(keys[(keys.indexOf(themeName) + 1) % keys.length]);
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Верхняя панель: назад, шрифт, тема, редактирование */}
      <View style={styles.readerBar}>
        <TouchableOpacity onPress={onClose} style={styles.readerBack}>
          <Text style={styles.readerBackText}>‹ Назад</Text>
        </TouchableOpacity>

        <View style={styles.readerTools}>
          <TouchableOpacity style={styles.toolButton} onPress={() => setFontSize(Math.max(12, fontSize - 2))}>
            <Text style={[styles.toolText, { fontSize: 14 }]}>A−</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolButton} onPress={() => setFontSize(Math.min(34, fontSize + 2))}>
            <Text style={[styles.toolText, { fontSize: 20 }]}>A+</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolButton} onPress={nextTheme}>
            <Text style={styles.toolText}>🎨</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolButton} onPress={editing ? () => setEditing(false) : startEditing}>
            <Text style={styles.toolText}>{editing ? '✖' : '✏️'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Панель озвучки */}
      {!editing && !!book.text && (
        <View style={styles.audioBar}>
          {speech === 'playing' ? (
            <TouchableOpacity style={[styles.smallButton, styles.readButton]} onPress={pauseSpeech}>
              <Text style={[styles.smallButtonText, { color: C.onPrimary }]}>⏸ Пауза</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[styles.smallButton, styles.readButton]} onPress={playSpeech}>
              <Text style={[styles.smallButtonText, { color: C.onPrimary }]}>
                {speech === 'paused' ? '▶ Продолжить' : '🔊 Слушать'}
              </Text>
            </TouchableOpacity>
          )}
          {speech !== 'idle' && (
            <TouchableOpacity style={styles.smallButton} onPress={stopSpeech}>
              <Text style={styles.smallButtonText}>⏹ Стоп</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.smallButton} onPress={() => setSpeedIndex((speedIndex + 1) % SPEEDS.length)}>
            <Text style={styles.smallButtonText}>Скорость ×{SPEEDS[speedIndex]}</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.readerContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.readerTitle}>{book.title}</Text>
        <Text style={styles.readerAuthor}>
          {book.author}
          {book.year ? ` · ${book.year}` : ''}
        </Text>

        {editing ? (
          // Режим редактирования: можно вставить или поправить текст
          <View>
            <TextInput
              style={[styles.editArea, { fontSize, lineHeight: fontSize * 1.5 }]}
              value={draft}
              onChangeText={setDraft}
              multiline
              autoFocus
              placeholder="Вставьте сюда текст книги или напишите свой"
              placeholderTextColor={C.muted}
            />
            <View style={styles.editButtons}>
              <TouchableOpacity style={[styles.smallButton, styles.readButton]} onPress={saveText}>
                <Text style={[styles.smallButtonText, { color: C.onPrimary }]}>Сохранить текст</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.smallButton} onPress={() => setEditing(false)}>
                <Text style={styles.smallButtonText}>Отмена</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : book.text ? (
          <Text style={[styles.readerText, { fontSize, lineHeight: fontSize * 1.55 }]} selectable>
            {book.text}
          </Text>
        ) : (
          // Если текста ещё нет — предлагаем вставить
          <View style={styles.noText}>
            <Text style={styles.noTextLabel}>Текст этой книги пока не добавлен.</Text>
            <TouchableOpacity style={[styles.primaryButton, { marginTop: 12 }]} onPress={startEditing}>
              <Text style={styles.primaryButtonText}>✏️ Вставить текст</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Комментарии под текстом */}
        {!editing && (
          <View style={styles.commentsBlock}>
            <Text style={styles.commentsTitle}>💬 Комментарии ({comments.length})</Text>

            {comments.length === 0 && <Text style={styles.noComments}>Пока нет комментариев. Напишите первый!</Text>}

            {comments.map((c) => (
              <View key={c.id} style={styles.comment}>
                <View style={styles.commentHead}>
                  <Text style={styles.commentDate}>{c.date}</Text>
                  <TouchableOpacity onPress={() => deleteComment(c.id)}>
                    <Text style={styles.commentDelete}>Удалить</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.commentText}>{c.text}</Text>
              </View>
            ))}

            <TextInput
              style={[styles.input, styles.commentInput]}
              value={commentText}
              onChangeText={setCommentText}
              multiline
              placeholder="Написать комментарий..."
              placeholderTextColor={C.muted}
            />
            <TouchableOpacity style={[styles.primaryButton, { marginTop: 10 }]} onPress={addComment}>
              <Text style={styles.primaryButtonText}>Отправить комментарий</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---------- Экран 4: Форма добавления / редактирования ----------

function BookFormScreen({ book, onSave, onCancel }) {
  const { C, styles } = useTheme();
  const [title, setTitle] = useState(book ? book.title : '');
  const [author, setAuthor] = useState(book ? book.author : '');
  const [year, setYear] = useState(book ? book.year : '');
  const [description, setDescription] = useState(book ? book.description : '');
  const [text, setText] = useState(book ? book.text || '' : '');
  const [cover, setCover] = useState(book ? book.cover || '' : '');
  const [error, setError] = useState('');

  // Выбор обложки из галереи телефона
  async function pickCover() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.7,
      });
      if (result.canceled) return;
      // Уменьшаем картинку, чтобы она занимала мало места в памяти
      const small = await manipulateAsync(result.assets[0].uri, [{ resize: { width: 360 } }], {
        compress: 0.6,
        format: SaveFormat.JPEG,
        base64: true,
      });
      setCover('data:image/jpeg;base64,' + small.base64);
    } catch (e) {
      setError('Не удалось выбрать картинку');
    }
  }

  function handleSave() {
    if (!title.trim() || !author.trim()) {
      setError('Заполните название и автора');
      return;
    }
    if (year.trim() && !/^\d{3,4}$/.test(year.trim())) {
      setError('Год должен состоять из 3–4 цифр');
      return;
    }
    onSave({
      title: title.trim(),
      author: author.trim(),
      year: year.trim(),
      description: description.trim(),
      text: text.trim(),
      cover: cover,
    });
  }

  const previewBook = { title: title.trim() || 'Новая книга', cover };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Text style={styles.screenTitle}>{book ? 'Изменить книгу' : 'Добавить книгу'}</Text>

        {/* Обложка */}
        <View style={styles.coverPicker}>
          <Cover book={previewBook} width={90} height={128} />
          <View style={styles.coverPickerButtons}>
            <TouchableOpacity style={styles.smallButton} onPress={pickCover}>
              <Text style={styles.smallButtonText}>🖼 Выбрать обложку</Text>
            </TouchableOpacity>
            {!!cover && (
              <TouchableOpacity style={[styles.smallButton, { marginTop: 8 }]} onPress={() => setCover('')}>
                <Text style={[styles.smallButtonText, { color: C.danger }]}>Убрать обложку</Text>
              </TouchableOpacity>
            )}
            <Text style={styles.hint}>Если не выбрать, обложка создастся автоматически</Text>
          </View>
        </View>

        <Text style={styles.label}>Название *</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Например: Абай жолы" placeholderTextColor={C.muted} />

        <Text style={styles.label}>Автор *</Text>
        <TextInput style={styles.input} value={author} onChangeText={setAuthor} placeholder="Например: Мухтар Ауэзов" placeholderTextColor={C.muted} />

        <Text style={styles.label}>Год выпуска</Text>
        <TextInput
          style={styles.input}
          value={year}
          onChangeText={setYear}
          keyboardType="number-pad"
          maxLength={4}
          placeholder="1942"
          placeholderTextColor={C.muted}
        />

        <Text style={styles.label}>Описание</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Коротко о книге"
          placeholderTextColor={C.muted}
        />

        <Text style={styles.label}>Текст книги (для чтения и озвучки)</Text>
        <TextInput
          style={[styles.input, styles.multilineBig]}
          value={text}
          onChangeText={setText}
          multiline
          placeholder="Вставьте сюда текст книги или главы"
          placeholderTextColor={C.muted}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity style={[styles.primaryButton, { marginHorizontal: 16, marginTop: 20 }]} onPress={handleSave}>
          <Text style={styles.primaryButtonText}>{book ? 'Сохранить' : 'Добавить книгу'}</Text>
        </TouchableOpacity>

        {!!book && (
          <TouchableOpacity style={styles.linkButton} onPress={onCancel}>
            <Text style={styles.linkButtonText}>Отмена</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---------- Стили ----------
// Функция принимает цвета текущей темы и возвращает набор стилей.

function makeStyles(C) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: C.bg },
    flex: { flex: 1, backgroundColor: C.bg },
    content: { flex: 1, backgroundColor: C.bg },

    // Нижняя панель
    tabBar: {
      flexDirection: 'row',
      backgroundColor: C.card,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    tabButton: { flex: 1, alignItems: 'center', paddingVertical: 8 },
    tabIcon: { fontSize: 22 },
    tabLabel: { fontSize: 12, color: C.muted, marginTop: 2 },
    tabLabelActive: { color: C.primary, fontWeight: '700' },

    // Главная
    homeContainer: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
    logo: {
      width: 110,
      height: 110,
      borderRadius: 28,
      backgroundColor: C.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 18,
    },
    logoEmoji: { fontSize: 56 },
    appName: { fontSize: 38, fontWeight: '800', color: C.primary },
    homeText: { fontSize: 16, color: C.text, textAlign: 'center', marginTop: 12, lineHeight: 23 },
    counter: { fontSize: 15, color: C.muted, marginTop: 18, marginBottom: 24 },
    themeTitle: { fontSize: 14, color: C.muted, marginTop: 30, marginBottom: 10, fontWeight: '600' },
    themeRow: { flexDirection: 'row' },
    themeChip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, marginHorizontal: 4 },
    themeChipActive: { borderWidth: 3 },

    // Общие
    screenTitle: { fontSize: 26, fontWeight: '800', color: C.text, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
    primaryButton: {
      backgroundColor: C.primary,
      paddingVertical: 14,
      paddingHorizontal: 28,
      borderRadius: 14,
      alignItems: 'center',
      alignSelf: 'stretch',
      marginTop: 8,
    },
    primaryButtonText: { color: C.onPrimary, fontSize: 16, fontWeight: '700' },
    linkButton: { alignItems: 'center', padding: 14 },
    linkButtonText: { color: C.muted, fontSize: 15 },

    // Обложки
    coverImage: { borderRadius: 8, backgroundColor: C.primaryLight },
    coverGenerated: { alignItems: 'center', justifyContent: 'center', padding: 6, overflow: 'hidden' },
    coverLetter: { color: 'rgba(255,255,255,0.35)', fontWeight: '800', position: 'absolute', top: 4 },
    coverTitle: { color: '#fff', fontWeight: '700', textAlign: 'center', marginTop: 40 },

    // Каталог
    search: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 12,
      marginHorizontal: 16,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 16,
      color: C.text,
    },
    list: { padding: 16, paddingBottom: 24 },
    empty: { textAlign: 'center', color: C.muted, marginTop: 40, fontSize: 16 },

    // Карточка
    card: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 14,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: C.border,
    },
    cardRow: { flexDirection: 'row' },
    cardInfo: { flex: 1, marginLeft: 14 },
    cardTitle: { fontSize: 18, fontWeight: '700', color: C.text },
    cardAuthor: { fontSize: 14, color: C.primary, marginTop: 4, fontWeight: '600' },
    cardDesc: { fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 20 },
    cardMeta: { fontSize: 12, color: C.muted, marginTop: 8 },
    cardButtons: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
    smallButton: {
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 10,
      backgroundColor: C.primaryLight,
      marginRight: 8,
      marginBottom: 4,
    },
    smallButtonText: { fontSize: 13, fontWeight: '600', color: C.primary },
    readButton: { backgroundColor: C.primary },
    dangerButton: { backgroundColor: C.danger },

    // Чтение
    readerBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      backgroundColor: C.bg,
    },
    readerBack: { paddingVertical: 6, paddingRight: 10 },
    readerBackText: { fontSize: 17, fontWeight: '600', color: C.primary },
    readerTools: { flexDirection: 'row', alignItems: 'center' },
    toolButton: { paddingHorizontal: 9, paddingVertical: 4 },
    toolText: { fontWeight: '700', fontSize: 18, color: C.text },
    audioBar: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: 12,
      paddingTop: 10,
      paddingBottom: 4,
      backgroundColor: C.bg,
    },
    readerContent: { padding: 22, paddingBottom: 60 },
    readerTitle: { fontSize: 26, fontWeight: '800', color: C.text, marginBottom: 4 },
    readerAuthor: { fontSize: 15, color: C.muted, marginBottom: 22 },
    readerText: { color: C.text },
    editArea: {
      color: C.text,
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 12,
      padding: 12,
      minHeight: 300,
      textAlignVertical: 'top',
    },
    editButtons: { flexDirection: 'row', marginTop: 12 },
    noText: { alignItems: 'center', paddingVertical: 20 },
    noTextLabel: { color: C.muted, fontSize: 16, textAlign: 'center' },

    // Комментарии
    commentsBlock: { marginTop: 36, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 18 },
    commentsTitle: { fontSize: 18, fontWeight: '700', color: C.text, marginBottom: 12 },
    noComments: { color: C.muted, fontSize: 14, marginBottom: 12 },
    comment: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 12,
      padding: 12,
      marginBottom: 10,
    },
    commentHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    commentDate: { fontSize: 12, color: C.muted },
    commentDelete: { fontSize: 12, color: C.danger, fontWeight: '600' },
    commentText: { fontSize: 15, color: C.text, lineHeight: 21 },
    commentInput: { marginHorizontal: 0, minHeight: 70, textAlignVertical: 'top', marginTop: 6 },

    // Форма
    form: { paddingBottom: 30 },
    coverPicker: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 8 },
    coverPickerButtons: { flex: 1, marginLeft: 14, justifyContent: 'center', alignItems: 'flex-start' },
    hint: { fontSize: 12, color: C.muted, marginTop: 8 },
    label: { fontSize: 14, fontWeight: '600', color: C.text, marginTop: 14, marginBottom: 6, paddingHorizontal: 16 },
    input: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 12,
      marginHorizontal: 16,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 16,
      color: C.text,
    },
    multiline: { minHeight: 90, textAlignVertical: 'top' },
    multilineBig: { minHeight: 200, textAlignVertical: 'top' },
    error: { color: C.danger, marginHorizontal: 16, marginTop: 12, fontSize: 14 },
  });
}
