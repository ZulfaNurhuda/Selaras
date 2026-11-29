import { parseMarkdown } from '../src/features/learn/markdown';

describe('parseMarkdown', () => {
  it('memisahkan blok berdasarkan baris kosong ganda', () => {
    const blocks = parseMarkdown('Paragraf satu.\n\nParagraf dua.');
    expect(blocks).toEqual([
      { type: 'paragraph', text: 'Paragraf satu.' },
      { type: 'paragraph', text: 'Paragraf dua.' },
    ]);
  });

  it('mengenali judul dengan #', () => {
    const blocks = parseMarkdown('# Judul Topik');
    expect(blocks).toEqual([{ type: 'heading', text: 'Judul Topik' }]);
  });

  it('mengenali butir daftar dengan - atau *', () => {
    const blocks = parseMarkdown('- Butir satu\n\n* Butir dua');
    expect(blocks).toEqual([
      { type: 'bullet', text: 'Butir satu' },
      { type: 'bullet', text: 'Butir dua' },
    ]);
  });

  it('mengenali teks miring yang dibungkus * penuh satu blok', () => {
    const blocks = parseMarkdown('*Informasi ini bersifat umum.*');
    expect(blocks).toEqual([{ type: 'italic', text: 'Informasi ini bersifat umum.' }]);
  });

  it('membuang blok kosong dari baris kosong berlebih', () => {
    const blocks = parseMarkdown('Satu.\n\n\n\nDua.');
    expect(blocks).toHaveLength(2);
  });
});
