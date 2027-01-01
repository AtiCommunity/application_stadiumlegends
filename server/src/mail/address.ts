// One address and nothing else: no list, no name, no line break.
const ADDRESS = /^[^\s@,;:<>()[\]\\"]+@[^\s@,;:<>()[\]\\"]+\.[^\s@,;:<>()[\]\\"]+$/;

export const isAddress = (text: string) => text.length <= 254 && ADDRESS.test(text);
