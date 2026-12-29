import { useRef, useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { MagnifyingGlassIcon } from 'phosphor-react-native/src/icons/MagnifyingGlass';
import { Input, SafeAreaView, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { Button, BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { KeyboardAwareScreen } from '@/components/molecules';
import { useBooks, useChapters } from '@/hooks/use-bible';
import { useTranslate } from '@/i18n';
import { filterBooks } from '@/lib/book-search';
import type { TranslationId, Book } from '@/types/bible';

const RowChevron = withUnistyles(CaretRightIcon, (theme) => ({ color: theme.colors.semantic.textSecondary }));
const SearchIcon = withUnistyles(MagnifyingGlassIcon, (theme) => ({ color: theme.colors.semantic.textSecondary }));

type Props = {
  visible: boolean;
  translationId: TranslationId;
  currentBookId: number;
  currentChapter: number;
  onSelect: (bookId: number, chapter: number) => void;
  onClose: () => void;
};

export function BookChapterPicker({ visible, ...props }: Props) {
  return visible ? <BookChapterPickerModal {...props} /> : null;
}

function BookChapterPickerModal({
  translationId,
  currentBookId,
  currentChapter,
  onSelect,
  onClose,
}: Omit<Props, 'visible'>) {
  const t = useTranslate();
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [query, setQuery] = useState('');
  const bookListRef = useRef<KeyboardAwareScrollViewRef>(null);
  const { data: books, isError, refetch } = useBooks(translationId);
  const matches = filterBooks(books ?? [], query);
  const sections = [
    { title: t('reader.oldTestament'), books: matches.filter((book) => book.id <= 39) },
    { title: t('reader.newTestament'), books: matches.filter((book) => book.id > 39) },
  ];

  const updateQuery = (text: string) => {
    setQuery(text);
    bookListRef.current?.scrollTo({ y: 0, animated: false });
  };

  const openBook = (book: Book) => {
    Keyboard.dismiss();
    setSelectedBook(book);
  };

  return (
    <Modal animationType="slide" onRequestClose={selectedBook ? () => setSelectedBook(null) : onClose}>
      <GestureHandlerRootView style={styles.fill}>
        <SafeAreaView style={styles.container}>
          <View style={styles.header}>
            <Text accessibilityRole="header" variant={TEXT_VARIANTS.Title1} style={styles.heading}>
              {selectedBook?.name ?? t('reader.chooseBook')}
            </Text>
            <Button
              variant={BUTTON_VARIANTS.Ghost}
              size={BUTTON_SIZES.Small}
              accessibilityRole="button"
              label={t('reader.close')}
              onPress={onClose}
            />
          </View>

          {selectedBook ? (
            <>
              <View style={styles.chapterHeader}>
                <Button
                  variant={BUTTON_VARIANTS.Ghost}
                  size={BUTTON_SIZES.Small}
                  accessibilityRole="button"
                  label={t('reader.back')}
                  accessibilityLabel={t('reader.chooseBook')}
                  onPress={() => setSelectedBook(null)}
                />
                <Text accessibilityRole="header" variant={TEXT_VARIANTS.Label}>
                  {t('reader.chooseChapter')}
                </Text>
              </View>
              <ChapterGrid
                translationId={translationId}
                bookId={selectedBook.id}
                currentChapter={selectedBook.id === currentBookId ? currentChapter : undefined}
                onSelect={(chapter) => onSelect(selectedBook.id, chapter)}
              />
            </>
          ) : (
            <KeyboardAwareScreen
              ref={bookListRef}
              stickyHeaderIndices={[0]}
              keyboardDismissMode="on-drag"
              contentContainerStyle={styles.list}
            >
              <View style={styles.search}>
                <Input
                  testID="reader-book-query"
                  value={query}
                  onChangeText={updateQuery}
                  placeholder={t('reader.searchBooks')}
                  accessibilityLabel={t('reader.searchBooks')}
                  leftIcon={<SearchIcon size={18} />}
                  rightIcon={
                    query ? (
                      <Button
                        variant={BUTTON_VARIANTS.Ghost}
                        size={BUTTON_SIZES.Small}
                        accessibilityRole="button"
                        accessibilityLabel={t('reader.clearSearch')}
                        label={t('reader.clearBookQuery')}
                        style={styles.clearButton}
                        onPress={() => updateQuery('')}
                      />
                    ) : undefined
                  }
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  clearButtonMode="never"
                  onSubmitEditing={() => {
                    if (query.trim() && matches[0]) openBook(matches[0]);
                  }}
                />
              </View>
              {sections.map(
                (section) =>
                  section.books.length > 0 && (
                    <View key={section.title}>
                      <Text accessibilityRole="header" variant={TEXT_VARIANTS.Label} style={styles.sectionHeading}>
                        {section.title}
                      </Text>
                      {section.books.map((book) => (
                        <Pressable
                          key={book.id}
                          accessibilityRole="button"
                          accessibilityState={{ selected: book.id === currentBookId }}
                          onPress={() => openBook(book)}
                          style={({ pressed }) => [
                            styles.bookRow,
                            book.id === currentBookId && styles.currentBook,
                            pressed && styles.pressed,
                          ]}
                        >
                          <Text
                            variant={TEXT_VARIANTS.Title2}
                            color={book.id === currentBookId ? TEXT_COLORS.Accent : TEXT_COLORS.TextPrimary}
                            style={styles.bookName}
                          >
                            {book.name}
                          </Text>
                          <RowChevron size={18} />
                        </Pressable>
                      ))}
                    </View>
                  )
              )}
              {books && matches.length === 0 && (
                <View style={styles.empty}>
                  <Text accessibilityRole="header" variant={TEXT_VARIANTS.Title2} style={styles.editorial}>
                    {t('reader.noBookMatches')}
                  </Text>
                  <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
                    {t('reader.refineBookSearch')}
                  </Text>
                  <Button
                    variant={BUTTON_VARIANTS.Secondary}
                    label={t('reader.showAllBooks')}
                    onPress={() => updateQuery('')}
                  />
                </View>
              )}
              {isError && (
                <Button variant={BUTTON_VARIANTS.Secondary} label={t('common.retry')} onPress={() => void refetch()} />
              )}
            </KeyboardAwareScreen>
          )}
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

function ChapterGrid({
  translationId,
  bookId,
  currentChapter,
  onSelect,
}: {
  translationId: TranslationId;
  bookId: number;
  currentChapter?: number;
  onSelect: (chapter: number) => void;
}) {
  const t = useTranslate();
  const { data: chapters, isError, refetch } = useChapters(translationId, bookId);

  return (
    <ScrollView contentContainerStyle={styles.grid}>
      {chapters?.map(({ chapter }) => {
        const selected = chapter === currentChapter;

        return (
          <Pressable
            key={chapter}
            accessibilityRole="button"
            accessibilityLabel={t('reader.chapterNumber', { chapter })}
            accessibilityState={{ selected }}
            onPress={() => onSelect(chapter)}
            style={({ pressed }) => [styles.cell, selected && styles.activeCell, pressed && styles.pressed]}
          >
            <Text variant={TEXT_VARIANTS.Body} style={selected ? styles.activeCellLabel : undefined}>
              {chapter}
            </Text>
          </Pressable>
        );
      })}
      {isError && (
        <Button variant={BUTTON_VARIANTS.Secondary} label={t('common.retry')} onPress={() => void refetch()} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  fill: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
    paddingLeft: theme.spacing[5],
    paddingRight: theme.spacing[2],
    paddingVertical: theme.spacing[2],
  },
  heading: {
    flex: 1,
    fontFamily: theme.typography.reader.families.editorial,
  },
  editorial: { fontFamily: theme.typography.reader.families.editorial },
  chapterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
  search: { paddingVertical: theme.spacing[5], backgroundColor: theme.colors.semantic.bgPrimary },
  clearButton: { paddingHorizontal: theme.spacing[1] },
  list: {
    paddingHorizontal: theme.spacing[5],
    paddingBottom: theme.spacing[6],
  },
  sectionHeading: {
    color: theme.colors.semantic.textSecondary,
    backgroundColor: theme.colors.semantic.bgSecondary,
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing[2],
    minHeight: theme.spacing[12],
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
  bookName: {
    flexShrink: 1,
    fontFamily: theme.typography.reader.families.editorial,
  },
  currentBook: { backgroundColor: theme.colors.semantic.accentSubtle },
  pressed: { opacity: theme.opacity[60] },
  empty: {
    alignItems: 'flex-start',
    gap: theme.spacing[3],
    paddingVertical: theme.spacing[6],
  },
  grid: {
    padding: theme.spacing[5],
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing[2],
  },
  cell: {
    minWidth: theme.spacing[12],
    minHeight: theme.spacing[12],
    padding: theme.spacing[2],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.outline,
  },
  activeCell: {
    backgroundColor: theme.colors.semantic.accent,
    borderColor: theme.colors.semantic.accent,
  },
  activeCellLabel: { color: theme.colors.semantic.onAccent },
}));
