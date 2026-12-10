import type { Book } from '@/types/bible';

export function normalizeBookQuery(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

export function filterBooks(books: Book[], query: string): Book[] {
  const needle = normalizeBookQuery(query);
  if (!needle) return books;
  return books.filter((book) => normalizeBookQuery(book.name).includes(needle));
}
