const alphabet = [
  "Alfa", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel", "India",
  "Juliett", "Kilo", "Lima", "Mike", "November", "Oscar", "Papa", "Quebec", "Romeo",
  "Sierra", "Tango", "Uniform", "Victor", "Whiskey", "X-ray", "Yankee", "Zulu",
];
const digits = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const symbols: Record<string, string> = {
  "!": "exclamation mark", "@": "at sign", "#": "hash", "$": "dollar sign",
  "%": "percent sign", "^": "caret", "&": "ampersand", "*": "asterisk",
  "(": "opening round bracket", ")": "closing round bracket", "-": "hyphen",
  "_": "underscore", "+": "plus sign", "=": "equals sign", "[": "opening square bracket",
  "]": "closing square bracket", "{": "opening curly bracket", "}": "closing curly bracket",
  ":": "colon", ";": "semicolon", "'": "single quote", '"': "double quote",
  ",": "comma", ".": "full stop", "/": "forward slash", "\\": "backslash",
  "?": "question mark", "<": "less-than sign", ">": "greater-than sign", "|": "vertical bar",
  "~": "tilde", "`": "backtick", " ": "space", "\t": "tab", "\n": "new line",
  "\r": "carriage return", "£": "pound sign", "€": "euro sign",
};

/** Presentation only: never changes, trims or stores the actual app password. */
export function passwordPhonetic(password: string): string {
  return Array.from(password, (character) => {
    if (/^[A-Za-z]$/.test(character)) {
      const word = alphabet[character.toUpperCase().charCodeAt(0) - 65];
      return `${character === character.toUpperCase() ? "Capital" : "Lowercase"} ${word}`;
    }
    if (/^[0-9]$/.test(character)) return `Number ${digits[Number(character)]}`;
    return symbols[character] ?? `Character ${character} (U+${character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")})`;
  }).join(" · ");
}