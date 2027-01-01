import { mount } from 'svelte';
import App from './ui/App.svelte';
import './ui/app.css';
import './ui/prototype/dock'; // PROTOTYPE

export default mount(App, { target: document.getElementById('app')! });
