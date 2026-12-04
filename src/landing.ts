import { mount } from 'svelte';
import Landing from './ui/landing/Landing.svelte';
import { forwardFromLanding } from './ruleSets/shareLinkArrival';
import './ui/app.css';

// Old Share Links point here; send them on to the tool before anything is drawn.
const forwardTo = forwardFromLanding(location.href);
if (forwardTo) location.replace(forwardTo);
else mount(Landing, { target: document.getElementById('landing')! });
