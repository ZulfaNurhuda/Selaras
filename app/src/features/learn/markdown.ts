// Pengurai markdown minimal: hanya paragraf, judul (#), dan daftar butir (-).
// Materi literasi kesehatan ditulis sederhana, jadi parser penuh (tabel,
// tautan, kode) tidak diperlukan dan hanya menambah berat bundel.
export type MarkdownBlock = { type: 'heading' | 'paragraph' | 'bullet' | 'italic'; text: string };

export function parseMarkdown(md: string): MarkdownBlock[] {
  return md
    .split(/\n\s*\n/)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((block): MarkdownBlock => {
      if (block.startsWith('#')) {
        return { type: 'heading', text: block.replace(/^#+\s*/, '') };
      }
      if (block.startsWith('- ') || block.startsWith('* ')) {
        return { type: 'bullet', text: block.replace(/^[-*]\s*/, '') };
      }
      if (block.startsWith('*') && block.endsWith('*')) {
        return { type: 'italic', text: block.slice(1, -1) };
      }
      return { type: 'paragraph', text: block };
    });
}
