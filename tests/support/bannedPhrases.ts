export const BANNED_PHRASES = ['never leave your device', 'no upload', 'serverless', 'seconds?', 'minutes?', 'instant(ly)?', 'fast', 'quick(ly)?', 'speedy'];

export const says = (text: string, phrase: string) => new RegExp(String.raw`\b${phrase}\b`, 'i').test(text);
