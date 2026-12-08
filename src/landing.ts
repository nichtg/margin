import { mount } from 'svelte';
import Landing from './ui/landing/prototype/PrototypeSwitcher.svelte'; // PROTOTYPE: was ./ui/landing/Landing.svelte
import { forwardFromLanding } from './workspace';
import './ui/app.css';

const forwardTo = forwardFromLanding(location.href);
if (forwardTo) location.replace(forwardTo);
else mount(Landing, { target: document.getElementById('landing')! });
