import { writable } from 'svelte/store';

export const PHONE_HERO_VARIANTS = {
  A: 'Written in',
  B: 'Tab and wash',
  C: 'Measured gap',
};

export type PhoneHeroVariant = keyof typeof PHONE_HERO_VARIANTS;

export const phoneHeroVariant = writable<PhoneHeroVariant>('A');
