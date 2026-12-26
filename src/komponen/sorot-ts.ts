// Pewarnaan TypeScript sederhana, supaya tidak perlu dependency bahasa baru.
// ponytail: template string dan regex tidak dikenali bagian dalamnya; ganti dengan @codemirror/lang-javascript kalau mengganggu.
import { StreamLanguage } from '@codemirror/language';

const KUNCI = /^(?:abstract|as|async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|finally|for|from|function|if|implements|import|in|instanceof|interface|keyof|let|new|of|private|public|readonly|return|satisfies|static|switch|this|throw|try|type|typeof|while|yield)$/;
const TIPE = /^(?:any|bigint|boolean|never|number|string|undefined|unknown|void|[A-Z]\w*)$/;

export const typescript = StreamLanguage.define<{ komentar: boolean }>({
  startState: () => ({ komentar: false }),
  token(s, k) {
    if (k.komentar || s.match('/*')) {
      k.komentar = !s.match(/^.*?\*\//);
      if (k.komentar) s.skipToEnd();
      return 'comment';
    }
    if (s.match('//')) { s.skipToEnd(); return 'comment'; }
    if (s.match(/^(["'`])(?:\\.|(?!\1).)*\1?/)) return 'string';
    if (s.match(/^(?:0x[\da-f_]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)n?/i)) return 'number';
    const kata = s.match(/^[\w$]+/) as RegExpMatchArray | null;
    if (kata) {
      if (/^(?:true|false|null)$/.test(kata[0])) return 'atom';
      return KUNCI.test(kata[0]) ? 'keyword' : TIPE.test(kata[0]) ? 'typeName' : 'variableName';
    }
    s.next();
    return null;
  },
  languageData: { commentTokens: { line: '//' } },
});
