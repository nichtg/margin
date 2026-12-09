import { describe, expect, it } from 'vitest';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import Landing from '../../src/ui/landing/Landing.svelte';
import EditorSection from '../../src/ui/landing/EditorSection.svelte';
import Faq from '../../src/ui/landing/Faq.svelte';
import Features from '../../src/ui/landing/Features.svelte';
import FinalCta from '../../src/ui/landing/FinalCta.svelte';
import Footer from '../../src/ui/landing/Footer.svelte';
import Hero from '../../src/ui/landing/Hero.svelte';
import HowItWorks from '../../src/ui/landing/HowItWorks.svelte';
import Nav from '../../src/ui/landing/Nav.svelte';
import ReadyToWrite from '../../src/ui/landing/ReadyToWrite.svelte';

const markup = (component: Component) =>
  render(component)
    .body.replace(/<!--.*?-->/gs, '')
    .replace(/>\s+</g, '><')
    .trim();

describe('the landing page sections', () => {
  const sections = [
    ['nav', Nav, /^<header class="nav\b/],
    ['hero', Hero, /^<section class="hero\b/],
    ['features', Features, /^<section id="features"/],
    ['editor', EditorSection, /^<section id="editor"/],
    ['how it works', HowItWorks, /^<section id="how"/],
    ['ready to write on', ReadyToWrite, /^<section id="ready"/],
    ['FAQ', Faq, /^<section id="faq"/],
    ['final call to action', FinalCta, /^<section class="final\b/],
    ['footer', Footer, /^<footer\b/],
  ] as const;

  it.each(sections)('renders the %s on its own', (_, component, opening) => {
    expect(markup(component)).toMatch(opening);
  });

  it('makes up the whole page, in order', () => {
    const page = markup(Landing);
    expect(page).toMatch(/^<div class="landing\b[^>]*>.*<\/div>$/s);

    const inside = page.replace(/^<div[^>]*>|<\/div>$/g, '').replace(/<main\b[^>]*>/, '<main>');
    const main = sections.slice(1, -1).map(([, component]) => markup(component));
    expect(inside).toBe(`${markup(Nav)}<main>${main.join('')}</main>${markup(Footer)}`);
  });
});
