// ============================================================
//  BookApp — электронная библиотека
//  Авторы: Хасанова Джамиля, Мамашаева Анеля
//
//  Что умеет приложение:
//   1) Главная страница с названием и переходом в каталог
//   2) Каталог книг (карточки)
//   3) Поиск по названию и по автору
//   4) Добавление новой книги
//   5) Редактирование и удаление книги
//   6) Данные сохраняются в памяти телефона (AsyncStorage)
// ============================================================

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

// ---------- Константы ----------

// Ключ, под которым список книг лежит в памяти телефона
const STORAGE_KEY = 'bookapp_books_v1';

// Цвета приложения (собраны в одном месте, чтобы легко менять дизайн)
const COLORS = {
  primary: '#7B4B94', // основной фиолетовый
  primaryLight: '#EFE5F5',
  background: '#FAF7F2',
  card: '#FFFFFF',
  text: '#2B2233',
  muted: '#7C7387',
  border: '#E4DCEA',
  danger: '#C0392B',
};

// Книги, которые показываются при первом запуске
const START_BOOKS = [
  {
    id: '1',
    title: 'Слова назидания',
    author: 'Абай Кунанбаев',
    year: '1904',
    description: 'Сборник философских размышлений о человеке, знании и морали.',
  },
  {
    id: '2',
    title: 'Путь Абая',
    author: 'Мухтар Ауэзов',
    year: '1942',
    description: 'Роман-эпопея о жизни и творчестве великого казахского поэта.',
  },
  {
    id: '3',
    title: 'Мастер и Маргарита',
    author: 'Михаил Булгаков',
    year: '1967',
    description: 'Роман о добре и зле, любви и творчестве в Москве 1930-х годов.',
  },
];

// ---------- Главный компонент ----------

export default function App() {
  // Список всех книг
  const [books, setBooks] = useState([]);
  // Загрузились ли данные из памяти
  const [loaded, setLoaded] = useState(false);
  // Какая вкладка открыта: 'home' | 'catalog' | 'add'
  const [tab, setTab] = useState('home');
  // Книга, которую сейчас редактируют (null — значит добавляем новую)
  const [editingBook, setEditingBook] = useState(null);

  // При запуске приложения читаем книги из памяти
  useEffect(() => {
    async function loadBooks() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        setBooks(saved ? JSON.parse(saved) : START_BOOKS);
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
      // Редактирование: заменяем книгу с тем же id
      setBooks(books.map((b) => (b.id === editingBook.id ? { ...b, ...data } : b)));
    } else {
      // Добавление: новая книга получает уникальный id (по времени)
      setBooks([{ id: String(Date.now()), ...data }, ...books]);
    }
    setEditingBook(null);
    setTab('catalog');
  }

  function deleteBook(id) {
    setBooks(books.filter((b) => b.id !== id));
  }

  function startEdit(book) {
    setEditingBook(book);
    setTab('add');
  }

  function openTab(name) {
    // При ручном переходе между вкладками сбрасываем режим редактирования
    setEditingBook(null);
    setTab(name);
  }

  // ----- Экран -----

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <StatusBar style="dark" />

        <View style={styles.content}>
          {tab === 'home' && (
            <HomeScreen count={books.length} onOpenCatalog={() => openTab('catalog')} />
          )}
          {tab === 'catalog' && (
            <CatalogScreen books={books} onEdit={startEdit} onDelete={deleteBook} />
          )}
          {tab === 'add' && (
            <BookFormScreen
              key={editingBook ? editingBook.id : 'new'}
              book={editingBook}
              onSave={saveBook}
              onCancel={() => openTab('catalog')}
            />
          )}
        </View>

        {/* Нижняя панель навигации */}
        <View style={styles.tabBar}>
          <TabButton label="Главная" icon="🏠" active={tab === 'home'} onPress={() => openTab('home')} />
          <TabButton label="Каталог" icon="📚" active={tab === 'catalog'} onPress={() => openTab('catalog')} />
          <TabButton
            label={editingBook ? 'Изменить' : 'Добавить'}
            icon="➕"
            active={tab === 'add'}
            onPress={() => openTab('add')}
          />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

// ---------- Кнопка нижней панели ----------

function TabButton({ label, icon, active, onPress }) {
  return (
    <TouchableOpacity style={styles.tabButton} onPress={onPress}>
      <Text style={styles.tabIcon}>{icon}</Text>
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ---------- Экран 1: Главная ----------

function HomeScreen({ count, onOpenCatalog }) {
  return (
    <ScrollView contentContainerStyle={styles.homeContainer}>
      <View style={styles.logo}>
        <Text style={styles.logoEmoji}>📖</Text>
      </View>
      <Text style={styles.appName}>BookApp</Text>
      <Text style={styles.homeText}>
        Электронная библиотека: храните информацию о книгах, добавляйте новые и быстро находите нужные.
      </Text>
      <Text style={styles.counter}>Книг в библиотеке: {count}</Text>
      <TouchableOpacity style={styles.primaryButton} onPress={onOpenCatalog}>
        <Text style={styles.primaryButtonText}>Открыть каталог</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// ---------- Экран 2: Каталог + поиск ----------

function CatalogScreen({ books, onEdit, onDelete }) {
  // Текст в строке поиска
  const [query, setQuery] = useState('');

  // Фильтруем книги: ищем текст в названии ИЛИ в имени автора.
  // useMemo пересчитывает список только когда меняются books или query.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
    );
  }, [books, query]);

  return (
    <View style={styles.flex}>
      <Text style={styles.screenTitle}>Каталог</Text>
      <TextInput
        style={styles.search}
        placeholder="🔍 Поиск по названию или автору"
        placeholderTextColor={COLORS.muted}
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
        renderItem={({ item }) => <BookCard book={item} onEdit={onEdit} onDelete={onDelete} />}
      />
    </View>
  );
}

// ---------- Карточка книги ----------

function BookCard({ book, onEdit, onDelete }) {
  // Подтверждение удаления: первое нажатие просит подтвердить, второе удаляет
  const [confirming, setConfirming] = useState(false);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{book.title}</Text>
      <Text style={styles.cardAuthor}>
        {book.author}
        {book.year ? ` · ${book.year}` : ''}
      </Text>
      {!!book.description && <Text style={styles.cardDesc}>{book.description}</Text>}

      <View style={styles.cardButtons}>
        <TouchableOpacity style={styles.smallButton} onPress={() => onEdit(book)}>
          <Text style={styles.smallButtonText}>Изменить</Text>
        </TouchableOpacity>

        {confirming ? (
          <>
            <TouchableOpacity
              style={[styles.smallButton, styles.dangerButton]}
              onPress={() => onDelete(book.id)}
            >
              <Text style={[styles.smallButtonText, { color: '#fff' }]}>Да, удалить</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.smallButton} onPress={() => setConfirming(false)}>
              <Text style={styles.smallButtonText}>Отмена</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity style={styles.smallButton} onPress={() => setConfirming(true)}>
            <Text style={[styles.smallButtonText, { color: COLORS.danger }]}>Удалить</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ---------- Экран 3: Форма добавления / редактирования ----------

function BookFormScreen({ book, onSave, onCancel }) {
  // Если book передан — редактируем, иначе поля пустые
  const [title, setTitle] = useState(book ? book.title : '');
  const [author, setAuthor] = useState(book ? book.author : '');
  const [year, setYear] = useState(book ? book.year : '');
  const [description, setDescription] = useState(book ? book.description : '');
  const [error, setError] = useState('');

  function handleSave() {
    // Проверка: название и автор обязательны
    if (!title.trim() || !author.trim()) {
      setError('Заполните название и автора');
      return;
    }
    // Проверка года: если введён, должен быть числом из 3–4 цифр
    if (year.trim() && !/^\d{3,4}$/.test(year.trim())) {
      setError('Год должен состоять из 3–4 цифр');
      return;
    }
    onSave({
      title: title.trim(),
      author: author.trim(),
      year: year.trim(),
      description: description.trim(),
    });
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Text style={styles.screenTitle}>{book ? 'Изменить книгу' : 'Добавить книгу'}</Text>

        <Text style={styles.label}>Название *</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Например: Абай жолы" placeholderTextColor={COLORS.muted} />

        <Text style={styles.label}>Автор *</Text>
        <TextInput style={styles.input} value={author} onChangeText={setAuthor} placeholder="Например: Мухтар Ауэзов" placeholderTextColor={COLORS.muted} />

        <Text style={styles.label}>Год выпуска</Text>
        <TextInput
          style={styles.input}
          value={year}
          onChangeText={setYear}
          keyboardType="number-pad"
          maxLength={4}
          placeholder="1942"
          placeholderTextColor={COLORS.muted}
        />

        <Text style={styles.label}>Описание</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Коротко о книге"
          placeholderTextColor={COLORS.muted}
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

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  content: { flex: 1 },

  // Нижняя панель
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tabButton: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  tabIcon: { fontSize: 22 },
  tabLabel: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  tabLabelActive: { color: COLORS.primary, fontWeight: '700' },

  // Главная
  homeContainer: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  logo: {
    width: 110,
    height: 110,
    borderRadius: 28,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  logoEmoji: { fontSize: 56 },
  appName: { fontSize: 38, fontWeight: '800', color: COLORS.primary },
  homeText: { fontSize: 16, color: COLORS.text, textAlign: 'center', marginTop: 12, lineHeight: 23 },
  counter: { fontSize: 15, color: COLORS.muted, marginTop: 18, marginBottom: 24 },

  // Общие
  screenTitle: { fontSize: 26, fontWeight: '800', color: COLORS.text, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 14,
    alignItems: 'center',
    alignSelf: 'stretch',
    marginTop: 8,
  },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  linkButton: { alignItems: 'center', padding: 14 },
  linkButtonText: { color: COLORS.muted, fontSize: 15 },

  // Каталог
  search: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    color: COLORS.text,
  },
  list: { padding: 16, paddingBottom: 24 },
  empty: { textAlign: 'center', color: COLORS.muted, marginTop: 40, fontSize: 16 },

  // Карточка
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  cardAuthor: { fontSize: 14, color: COLORS.primary, marginTop: 4, fontWeight: '600' },
  cardDesc: { fontSize: 14, color: COLORS.muted, marginTop: 8, lineHeight: 20 },
  cardButtons: { flexDirection: 'row', marginTop: 12 },
  smallButton: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    marginRight: 8,
  },
  smallButtonText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  dangerButton: { backgroundColor: COLORS.danger },

  // Форма
  form: { paddingBottom: 30 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginTop: 14, marginBottom: 6, paddingHorizontal: 16 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    color: COLORS.text,
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  error: { color: COLORS.danger, marginHorizontal: 16, marginTop: 12, fontSize: 14 },
});
